import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Registration from '../models/Registration.js';
import Team from '../models/Team.js';
import TeamMember from '../models/TeamMember.js';
import Ticket from '../models/Ticket.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import ReferralMapping from '../models/ReferralMapping.js';
import { issueTicket } from './ticketService.js';
import { getEventById } from './eventConfig.service.js';
import logger from '../config/logger.js';

// ─── Feature Flags ────────────────────────────────────────────────────────────
// Set to false to disable auto-recovery of captured-but-unfulfilled orders.
const ENABLE_SAFE_RECOVERY = true;

// If an order has been in 'fulfilling' for longer than this, assume the previous
// worker crashed and allow a retry of the full idempotent fulfillment.
const FULFILLING_LOCK_TIMEOUT_MS = 60_000;

/**
 * Ensures an order is fully fulfilled (registrations created, tickets issued).
 * This function is idempotent — safe to call multiple times for the same order.
 *
 * Recovery behaviour (requires ENABLE_SAFE_RECOVERY = true):
 *  - 'success' with ticketGenerated=false  → re-issues missing tickets only
 *  - 'fulfilling' with stale lock (>60s)   → retries full idempotent fulfillment
 *  - 'payment_initiated' / 'failed'        → retries when caller has confirmed capture
 *
 * IMPORTANT: callers (webhook, reconciler) must have verified with Razorpay
 * that the payment is captured BEFORE calling this for non-'fulfilling' orders.
 *
 * @param {string|ObjectId} orderIdOrMongoId - Order.orderId string OR Mongo _id
 */
export async function ensureOrderFulfilled(orderIdOrMongoId) {
  const isObjectId =
    mongoose.Types.ObjectId.isValid(orderIdOrMongoId) &&
    String(orderIdOrMongoId).length === 24;

  const query = isObjectId
    ? { _id: orderIdOrMongoId }
    : { orderId: orderIdOrMongoId };

  const order = await Order.findOne(query);
  if (!order) {
    throw new Error(
      `Order not found: ${orderIdOrMongoId} (LookupMode: ${isObjectId ? 'ObjectID' : 'OrderID'})`
    );
  }

  // ── 1. Already fully fulfilled — VERIFIED by actual ticket count ─────────
  //    Do NOT trust ticketGenerated flag blindly. Past bugs could have set it
  //    to true even when some team members were missing tickets. Instead, count
  //    actual Ticket documents. This is a cheap indexed query.
  if (order.status === 'success' && order.registrationCreated) {
    const regIds = order.registrationIds || [];
    if (regIds.length > 0) {
      const actualTickets = await Ticket.countDocuments({
        registrationId: { $in: regIds },
        status: { $ne: 'cancelled' },
      });
      if (actualTickets >= regIds.length) {
        // All tickets verified present — truly fulfilled.
        if (!order.ticketGenerated) {
          // Fix the stale flag while we're here.
          await Order.findByIdAndUpdate(order._id, { $set: { ticketGenerated: true } });
        }
        logger.info(
          `[Fulfillment] Order ${order.orderId} verified fully fulfilled ` +
          `(${actualTickets}/${regIds.length} tickets present).`
        );
        // Also backfill any team tickets that may have been omitted from the snapshot.
        await backfillMissingTeamTicketsForOrder(order);
        return order;
      }

      // Tickets are MISSING — fall through to gap-fill even though status=success.
      logger.warn(
        `[Fulfillment:DeepVerify] Order ${order.orderId} status=success BUT ` +
        `only ${actualTickets}/${regIds.length} tickets found. ` +
        `Initiating idempotent gap-fill for missing member tickets.`
      );
    } else if (order.ticketGenerated) {
      // No registrationIds stored but ticketGenerated=true — legacy order, trust it.
      logger.info(`[Fulfillment] Order ${order.orderId} is already fully fulfilled (legacy).`);
      return order;
    }
  }

  // ── 2. Partial success: status='success' but tickets missing ──────────────
  //    Re-run processOrderItems idempotently to issue any missing tickets only.
  if (order.status === 'success') {
    if (ENABLE_SAFE_RECOVERY) {
      logger.warn(
        `[Fulfillment:Recovery] Order ${order.orderId} status=success — ` +
        `running idempotent fulfillment to plug gaps.`
      );
      try {
        const reqUser = await User.findById(order.userId).select('name email').lean();
        if (reqUser) {
          const gapRegIds = await processOrderItems(order, reqUser);

          // Re-count after gap-fill to set flag accurately.
          const postFixCount = await Ticket.countDocuments({
            registrationId: { $in: gapRegIds },
            status: { $ne: 'cancelled' },
          });
          const allFixed = postFixCount >= gapRegIds.length;

          await Order.findByIdAndUpdate(order._id, {
            $set: {
              registrationCreated: true,
              ticketGenerated: allFixed,
              registrationIds: gapRegIds,
            },
          });
          logger.info(
            `[Fulfillment:Recovery] Gap-fill complete for order ${order.orderId}. ` +
            `tickets=${postFixCount}/${gapRegIds.length} ticketGenerated=${allFixed}`
          );
        }
      } catch (err) {
        logger.error(
          `[Fulfillment:Recovery] Gap-fill failed for order ${order.orderId}: ${err.message}`
        );
      }
    }
    return await Order.findById(order._id).lean();
  }

  // ── 3. Active lock check — skip only if lock is fresh ────────────────────
  if (order.status === 'fulfilling') {
    const lockAgeMs = order.fulfillmentStartedAt
      ? Date.now() - new Date(order.fulfillmentStartedAt).getTime()
      : Infinity;

    if (lockAgeMs < FULFILLING_LOCK_TIMEOUT_MS) {
      logger.info(
        `[Fulfillment] Order ${order.orderId} is currently held by another worker ` +
        `(lockAge=${Math.round(lockAgeMs / 1000)}s < ${FULFILLING_LOCK_TIMEOUT_MS / 1000}s). Skipping.`
      );
      return order;
    }

    // Stale lock — previous worker likely crashed mid-fulfillment.
    if (!ENABLE_SAFE_RECOVERY) {
      logger.info(
        `[Fulfillment] Order ${order.orderId} has a stale lock but ENABLE_SAFE_RECOVERY=false. Skipping.`
      );
      return order;
    }

    logger.warn(
      `[Fulfillment:Recovery] Stale 'fulfilling' lock detected for order ${order.orderId} ` +
      `(lockAge=${Math.round(lockAgeMs / 1000)}s). Forcing idempotent retry. ` +
      `prevStatus=fulfilling orderId=${order.orderId}`
    );
  }

  // ── 4. Log recovery for stuck non-fulfilling orders ───────────────────────
  if (ENABLE_SAFE_RECOVERY && ['payment_initiated', 'failed'].includes(order.status)) {
    logger.warn(
      `[Fulfillment:Recovery] Recovering order from status='${order.status}'. ` +
      `Caller must have verified payment is captured. ` +
      `orderId=${order.orderId} razorpayOrderId=${order.razorpayOrderId}`
    );
  }

  // ── 5. Acquire fulfillment lock atomically via findOneAndUpdate ───────────
  //    This is a single atomic operation — no race between read and write.
  const lockResult = await Order.findOneAndUpdate(
    {
      _id: order._id,
      // Re-verify status at lock time to guard against concurrent processes.
      status: { $in: ['pending', 'payment_initiated', 'fulfilling', 'failed', 'cancelled'] },
    },
    { $set: { status: 'fulfilling', fulfillmentStartedAt: new Date() } },
    { new: true }
  );

  if (!lockResult) {
    // Another worker won the race, or order moved to a terminal state.
    const current = await Order.findById(order._id).lean();
    if (current?.status === 'success') {
      logger.info(
        `[Fulfillment] Order ${order.orderId} was fulfilled by a concurrent worker.`
      );
      return current;
    }
    logger.warn(
      `[Fulfillment] Could not acquire lock for order ${order.orderId} ` +
      `(current status: ${current?.status}). Skipping.`
    );
    return current;
  }

  // ── 6. Execute fulfillment ────────────────────────────────────────────────
  try {
    const reqUser = await User.findById(order.userId).select('name email').lean();
    if (!reqUser) throw new Error(`User not found for order ${order.orderId}`);

    const registrationIds = await processOrderItems(order, reqUser);

    // ── Post-fulfillment ticket count validation ──────────────────────────
    // Count active tickets that exist for the produced registrations.
    // If any are missing (QR fail, crash mid-loop, etc.) run one more
    // idempotent pass to fill the gaps before marking the order success.
    const expectedCount = registrationIds.length;
    const actualCount = await Ticket.countDocuments({
      registrationId: { $in: registrationIds },
      status: { $ne: 'cancelled' },
    });

    if (actualCount < expectedCount) {
      logger.warn(
        `[Fulfillment:Validation] Ticket count mismatch for order ${order.orderId}: ` +
        `expected=${expectedCount} actual=${actualCount}. ` +
        `Running idempotent retry pass to fill gaps.`
      );
      // processOrderItems is fully idempotent — re-running will only create
      // tickets that don't yet exist and skip every step that is already done.
      await processOrderItems(order, reqUser);

      const retryCount = await Ticket.countDocuments({
        registrationId: { $in: registrationIds },
        status: { $ne: 'cancelled' },
      });
      logger.info(
        `[Fulfillment:Validation] After retry: expected=${expectedCount} actual=${retryCount} ` +
        `orderId=${order.orderId}`
      );
      if (retryCount < expectedCount) {
        logger.error(
          `[Fulfillment:Validation] STILL missing tickets after retry for order ${order.orderId}. ` +
          `missing=${expectedCount - retryCount}. Order marked success but ticketGenerated=false.`
        );
      }
    } else {
      logger.info(
        `[Fulfillment:Validation] Ticket count OK: ` +
        `expected=${expectedCount} actual=${actualCount} orderId=${order.orderId}`
      );
    }

    // Mark success
    const finalOrder = await Order.findByIdAndUpdate(
      order._id,
      {
        $set: {
          status: 'success',
          fulfillmentCompletedAt: new Date(),
          registrationCreated: true,
          ticketGenerated: actualCount >= expectedCount,
          emailTriggered: true,
          registrationIds,
        },
      },
      { new: true }
    );

    // Update associated Transaction
    await Transaction.findOneAndUpdate(
      { razorpay_order_id: order.razorpayOrderId },
      { $set: { status: 'SUCCESS', razorpay_payment_id: order.razorpayPaymentId } }
    );

    // Referral code increment (best-effort)
    if (order.referralCodeUsed) {
      const normalizedCode = order.referralCodeUsed.trim().toUpperCase();
      await ReferralMapping.updateOne(
        { normalizedReferralCode: normalizedCode },
        { $inc: { useCount: 1 } }
      ).catch((err) =>
        logger.error(`Referral tracking update failed for ${order.orderId}: ${err.message}`)
      );
    }

    logger.info(
      `[Fulfillment] SUCCESS for order ${order.orderId}. ` +
      `Produced ${registrationIds.length} registration(s).`
    );
    return finalOrder;
  } catch (error) {
    logger.error(`[Fulfillment] FAILED for order ${order.orderId}: ${error.message}`);

    // Reset status to 'payment_initiated' so the reconciler can pick it up
    // after 10+ minutes (the stale-lock window). Do NOT set 'failed' here —
    // that would block the reconciler from retrying.
    await Order.findByIdAndUpdate(order._id, {
      $set: {
        status: 'payment_initiated',
        fulfillmentError: error.message,
        fulfillmentFailedAt: new Date(),
      },
    });
    throw error;
  }
}

/**
 * Idempotent: for paid team orders, issue tickets for confirmed registrations that have none.
 * Repairs legacy rows where order.itemsSnapshot.members was empty but Team/Registration were correct.
 */
async function backfillMissingTeamTicketsForOrder(order) {
  for (const item of order.itemsSnapshot || []) {
    if (item.registrationMode !== 'team') continue;
    const eventId = item.eventId;
    const event = getEventById(eventId);
    const eventTitle = item.eventTitle || event?.title || eventId;
    const team = await Team.findOne({ eventId, leaderId: order.userId });
    if (!team) continue;

    const allTeamRegs = await Registration.find({
      teamId: team._id,
      eventId,
      status: 'confirmed',
    }).lean();

    for (const r of allTeamRegs) {
      const existing = await Ticket.findOne({
        registrationId: r._id,
        status: { $ne: 'cancelled' },
      }).lean();
      if (existing) continue;
      const regUser = await User.findById(r.userId).select('name email').lean();
      if (!regUser) continue;
      logger.info(
        `[TicketBackfill] order=${order.orderId} reg=${r._id} user=${r.userId} team=${team._id}`
      );
      await issueTicket({
        userId: r.userId,
        eventId,
        registrationId: r._id,
        teamId: team._id,
        userEmail: regUser.email,
        userName: regUser.name,
        eventName: eventTitle,
      }).catch((err) =>
        logger.warn(`Ticket backfill failed reg ${r._id}: ${err.message}`)
      );
    }
  }
}

/**
 * Idempotent, resumable fulfillment of all items in an order.
 *
 * For each item, the execution is step-guarded:
 *   Step 1 — Ensure Team exists (team mode only)
 *   Step 2 — Ensure Registration exists and is 'confirmed'
 *             If 'waitlisted'/'cancelled' and payment is captured → auto-confirm
 *   Step 3 — Ensure TeamMember entry exists
 *   Step 4 — Ensure Ticket exists (skip if already issued)
 *
 * Safe to call multiple times — each step checks before acting.
 *
 * @param {Object} order    - Mongoose Order document (or lean equivalent)
 * @param {Object} reqUser  - { name, email } of the order's owner (leader)
 * @returns {Array<ObjectId>} All registration IDs produced or re-used
 */
async function processOrderItems(order, reqUser) {
  const regIds = [];
  const userId = order.userId;

  for (const item of order.itemsSnapshot) {
    const eventId = item.eventId;
    const event = getEventById(eventId);
    const eventTitle = item.eventTitle || event?.title || eventId;
    const registrationData = item.extraFields || {};

    if (item.registrationMode === 'team') {
      // ── Step 1: Ensure Team ─────────────────────────────────────────────
      let team = await Team.findOne({ eventId, leaderId: userId });
      if (!team) {
        team = await Team.create({
          eventId,
          leaderId: userId,
          teamName: (item.teamName || 'My Team').trim(),
        });
        logger.info(
          `[Fulfillment] Created team "${team.teamName}" ` +
          `event="${eventTitle}" orderId=${order.orderId} userId=${userId}`
        );
      }

      // ── Step 2: Ensure Leader Registration ─────────────────────────────
      let leaderReg = await Registration.findOne({ userId, eventId });
      if (!leaderReg) {
        leaderReg = await Registration.create({
          userId,
          eventId,
          teamId: team._id,
          registrationMode: 'team',
          memberCount: item.memberCount,
          pricingSnapshot: item,
          registrationData,
          orderId: order._id,
          status: 'confirmed',
          referralCodeUsed: order.referralCodeUsed || null,
        });
        logger.info(
          `[Fulfillment] Created leader registration ${leaderReg._id} ` +
          `event="${eventTitle}" orderId=${order.orderId} userId=${userId}`
        );
      } else {
        const prevStatus = leaderReg.status;
        if (prevStatus !== 'confirmed') {
          // Payment is captured — auto-confirm regardless of previous status.
          logger.warn(
            `[Fulfillment:Recovery] Auto-confirming leader registration ${leaderReg._id} ` +
            `previousStatus=${prevStatus} → confirmed. ` +
            `event="${eventTitle}" orderId=${order.orderId} userId=${userId}`
          );
        }
        await Registration.findByIdAndUpdate(leaderReg._id, {
          $set: {
            status: 'confirmed',
            orderId: order._id,
            teamId: team._id,
            pricingSnapshot: item,
            memberCount: item.memberCount,
            referralCodeUsed: order.referralCodeUsed || null,
          },
        });
      }
      regIds.push(leaderReg._id);

      // ── Step 3: Ensure Leader TeamMember entry ──────────────────────────
      const existingLeaderMem = await TeamMember.findOne({ teamId: team._id, userId });
      if (!existingLeaderMem) {
        await TeamMember.create({ teamId: team._id, userId, status: 'confirmed' });
      }

      // ── Step 4: Ensure Leader Ticket ────────────────────────────────────
      const existingLeaderTicket = await Ticket.findOne({
        registrationId: leaderReg._id,
        status: { $ne: 'cancelled' },
      }).lean();
      if (!existingLeaderTicket) {
        await issueTicket({
          userId,
          eventId,
          registrationId: leaderReg._id,
          teamId: team._id,
          userEmail: reqUser.email,
          userName: reqUser.name,
          eventName: eventTitle,
        }).catch((err) =>
          logger.warn(
            `[Fulfillment] Leader ticket issue failed reg=${leaderReg._id}: ${err.message}`
          )
        );
      }

      // ── Member Loop ─────────────────────────────────────────────────────
      for (const memberId of item.members || []) {
        // Step 2: Member Registration
        let memReg = await Registration.findOne({ userId: memberId, eventId });
        if (!memReg) {
          memReg = await Registration.create({
            userId: memberId,
            eventId,
            teamId: team._id,
            registrationMode: 'team',
            memberCount: item.memberCount,
            orderId: order._id,
            status: 'confirmed',
            referralCodeUsed: order.referralCodeUsed || null,
          });
          logger.info(
            `[Fulfillment] Created member registration ${memReg._id} ` +
            `event="${eventTitle}" orderId=${order.orderId} memberId=${memberId}`
          );
        } else {
          const prevStatus = memReg.status;
          if (prevStatus !== 'confirmed') {
            logger.warn(
              `[Fulfillment:Recovery] Auto-confirming member registration ${memReg._id} ` +
              `previousStatus=${prevStatus} → confirmed. ` +
              `event="${eventTitle}" orderId=${order.orderId} memberId=${memberId}`
            );
          }
          await Registration.findByIdAndUpdate(memReg._id, {
            $set: {
              status: 'confirmed',
              orderId: order._id,
              teamId: team._id,
              memberCount: item.memberCount,
              referralCodeUsed: order.referralCodeUsed || null,
            },
          });
        }
        regIds.push(memReg._id);

        // Step 3: Member TeamMember entry
        // FIXED: was incorrectly referencing undefined `existingMemberEntry` (typo bug)
        const existingMemEntry = await TeamMember.findOne({ teamId: team._id, userId: memberId });
        if (!existingMemEntry) {
          await TeamMember.create({ teamId: team._id, userId: memberId, status: 'confirmed' });
        }

        // Step 4: Member Ticket
        const existingMemTicket = await Ticket.findOne({
          registrationId: memReg._id,
          status: { $ne: 'cancelled' },
        }).lean();
        if (!existingMemTicket) {
          const memberUser = await User.findById(memberId).select('name email').lean();
          if (memberUser) {
            await issueTicket({
              userId: memberId,
              eventId,
              registrationId: memReg._id,
              teamId: team._id,
              userEmail: memberUser.email,
              userName: memberUser.name,
              eventName: eventTitle,
            }).catch((err) =>
              logger.warn(
                `[Fulfillment] Member ticket issue failed ` +
                `memberId=${memberId} reg=${memReg._id}: ${err.message}`
              )
            );
          }
        }
      }

      // ── Step 5: Database Drift Synchronization (Lingering DB Members) ─────
      // The frontend cart snapshot (`item.members`) sometimes omits members who
      // successfully joined the team in the database. When the leader pays,
      // these database members must still get their tickets since the Admin Dashboard
      // shows them as part of the team.
      const dbMembers = await TeamMember.find({
        teamId: team._id,
        status: { $ne: 'cancelled' },
      }).lean();
      for (const dbMem of dbMembers) {
        const driftUserId = dbMem.userId.toString();
        // Skip Leader (processed in Step 2/3/4)
        if (driftUserId === userId.toString()) continue;
        // Skip Members already processed in cart snapshot loop
        if ((item.members || []).map(String).includes(driftUserId)) continue;

        logger.info(
          `[Fulfillment:Drift] Identified lingering DB member ${driftUserId} ` +
          `for Team ${team._id}. Enforcing fulfillment.`
        );

        let driftReg = await Registration.findOne({ userId: driftUserId, eventId });
        if (!driftReg) {
          driftReg = await Registration.create({
            userId: driftUserId,
            eventId,
            teamId: team._id,
            registrationMode: 'team',
            memberCount: item.memberCount,
            orderId: order._id,
            status: 'confirmed',
            referralCodeUsed: order.referralCodeUsed || undefined,
          });
          logger.info(
            `[Fulfillment:Drift] Created registration ${driftReg._id} for ${driftUserId}`
          );
        } else {
          if (driftReg.status !== 'confirmed') {
            logger.warn(
              `[Fulfillment:Drift] Auto-confirming registration ${driftReg._id}`
            );
          }
          await Registration.findByIdAndUpdate(driftReg._id, {
            $set: {
              status: 'confirmed',
              orderId: order._id,
              teamId: team._id,
              memberCount: item.memberCount,
              referralCodeUsed: order.referralCodeUsed || undefined,
            },
          });
        }
        regIds.push(driftReg._id);

        const driftTicket = await Ticket.findOne({
          registrationId: driftReg._id,
          status: { $ne: 'cancelled' },
        }).lean();

        if (!driftTicket) {
          const driftUser = await User.findById(driftUserId).select('name email').lean();
          if (driftUser) {
            await issueTicket({
              userId: driftUserId,
              eventId,
              registrationId: driftReg._id,
              teamId: team._id,
              userEmail: driftUser.email,
              userName: driftUser.name,
              eventName: eventTitle,
            }).catch((err) =>
              logger.warn(
                `[Fulfillment:Drift] Ticket issue failed for ${driftUserId}: ${err.message}`
              )
            );
          }
        }
      }

      // Ensure every confirmed team registration has a ticket (order snapshot may omit members).
      const allTeamRegs = await Registration.find({
        teamId: team._id,
        eventId,
        status: 'confirmed',
      }).lean();
      for (const r of allTeamRegs) {
        if (!regIds.some((id) => String(id) === String(r._id))) {
          regIds.push(r._id);
        }
        const existingTeamRegTicket = await Ticket.findOne({
          registrationId: r._id,
          status: { $ne: 'cancelled' },
        }).lean();
        if (!existingTeamRegTicket) {
          const regUser = await User.findById(r.userId).select('name email').lean();
          if (regUser) {
            logger.info(
              `[Fulfillment-FIX] Issuing missing team ticket reg=${r._id} user=${r.userId} ` +
              `team=${team._id} order=${order.orderId}`
            );
            await issueTicket({
              userId: r.userId,
              eventId,
              registrationId: r._id,
              teamId: team._id,
              userEmail: regUser.email,
              userName: regUser.name,
              eventName: eventTitle,
            }).catch((err) =>
              logger.warn(`Ticket issue failed (team reg ${r._id}): ${err.message}`)
            );
          }
        }
      }
    } else {
      // ── Individual Registration ──────────────────────────────────────────

      // Step 1: Ensure Registration
      let reg = await Registration.findOne({ userId, eventId });
      if (!reg) {
        reg = await Registration.create({
          userId,
          eventId,
          teamId: null,
          registrationMode: 'individual',
          memberCount: 1,
          pricingSnapshot: item,
          registrationData,
          orderId: order._id,
          status: 'confirmed',
          referralCodeUsed: order.referralCodeUsed || null,
        });
        logger.info(
          `[Fulfillment] Created individual registration ${reg._id} ` +
          `event="${eventTitle}" orderId=${order.orderId} userId=${userId}`
        );
      } else {
        const prevStatus = reg.status;
        if (prevStatus !== 'confirmed') {
          logger.warn(
            `[Fulfillment:Recovery] Auto-confirming individual registration ${reg._id} ` +
            `previousStatus=${prevStatus} → confirmed. ` +
            `event="${eventTitle}" orderId=${order.orderId} userId=${userId}`
          );
        }
        await Registration.findByIdAndUpdate(reg._id, {
          $set: {
            status: 'confirmed',
            orderId: order._id,
            pricingSnapshot: item,
            memberCount: 1,
            referralCodeUsed: order.referralCodeUsed || null,
          },
        });
      }
      regIds.push(reg._id);

      // Step 2: Ensure Ticket
      const existingTicket = await Ticket.findOne({
        registrationId: reg._id,
        status: { $ne: 'cancelled' },
      }).lean();
      if (!existingTicket) {
        await issueTicket({
          userId,
          eventId,
          registrationId: reg._id,
          teamId: null,
          userEmail: reqUser.email,
          userName: reqUser.name,
          eventName: eventTitle,
        }).catch((err) =>
          logger.warn(
            `[Fulfillment] Solo ticket issue failed reg=${reg._id}: ${err.message}`
          )
        );
      }
    }
  }

  return regIds;
}