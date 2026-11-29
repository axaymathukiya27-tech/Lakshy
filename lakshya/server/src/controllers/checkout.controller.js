/**
 * Lakshya 2026 – Checkout Controller
 * ---------------------------------------------------------------
 * Endpoints:
 *   POST /api/checkout/validate-cart   → validate items + return backend-computed totals
 *   POST /api/checkout/prepare-payment → validate, create Order, create Razorpay order
 *                                        (for free orders: creates registrations immediately)
 */

import Registration from '../models/Registration.js';
import Team from '../models/Team.js';
import TeamMember from '../models/TeamMember.js';
import Transaction from '../models/Transaction.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import ReferralMapping from '../models/ReferralMapping.js';
import mongoose from 'mongoose';

import { getEventById } from '../services/eventConfig.service.js';
import { calculateCartTotal, calculateLineItem } from '../services/pricing/pricingEngine.service.js';
import { validateRegistrationInput } from '../services/pricing/registrationValidator.service.js';
import { createPendingOrder, linkRegistrationsToOrder } from '../services/order/orderService.js';
import { getRegistrationStatus, isTesterEmail } from '../services/portalSettings.js';
import * as paymentGateway from '../services/payment/paymentGateway.service.js';
import { issueTicket } from '../services/ticketService.js';

import { success, error } from '../utils/response.js';
import logger from '../config/logger.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Resolve and validate all cart items.
 * Returns { validated, errors } where validated is an array of
 * { event, input, teamName, members } objects.
 */
async function resolveAndValidateCart(cartItems, userId, referralCode = null, now = new Date()) {
  const validated = [];
  const allErrors = [];

  for (let i = 0; i < cartItems.length; i++) {
    const item = cartItems[i];
    const { eventId, registrationMode, memberCount, members = [], teamName, extraFields = {} } = item;

    const event = getEventById(eventId);
    if (!event) {
      allErrors.push({ index: i, eventId, error: 'Event not found' });
      continue;
    }

    const isHackathon =
      event.slug?.toLowerCase().includes("hackathon") ||
      event.title?.toLowerCase().includes("hackathon") ||
      event.category?.toLowerCase().includes("flagship");

    const existingReg = await Registration.findOne({
      userId,
      eventId,
      status: { $ne: 'cancelled' },
    });

    const isHackathonBypass = isHackathon && (['selected', 'pending'].includes(existingReg?.status));

    if (isHackathonBypass) {
      let finalMembers = members;
      let finalMemberCount = Number(memberCount);

      // [FIX] Sync members from DB if they aren't provided by the frontend.
      // This prevents discrepancies when an admin adds members but the leader's cart is stale.
      if (existingReg.teamId) {
        const teamMems = await TeamMember.find({ teamId: existingReg.teamId }).lean();
        const dbMemberIds = teamMems
          .filter(m => String(m.userId) !== String(userId))
          .map(m => String(m.userId));

        // Use DB members if cart is empty or has fewer members than DB
        if (!finalMembers || finalMembers.length < dbMemberIds.length) {
          finalMembers = dbMemberIds;
          finalMemberCount = dbMemberIds.length + 1;
        }
      }

      const input = {
        registrationMode: 'team',
        memberCount: finalMemberCount || 1,
        members: finalMembers || [],
        extraFields,
        referralCode,
      };

      const lineItem = calculateLineItem(event, input, now);

      // Must use input.members (DB-synced), not cart `members` — otherwise paid fulfillment
      // snapshots omit teammates and only the leader receives a ticket.
      validated.push({
        event,
        input,
        teamName,
        members: input.members,
        ...lineItem
      });
      continue;
    }

    if (isHackathon && existingReg?.status === 'waitlisted') {
      allErrors.push({
        index: i,
        eventId,
        title: event.title,
        errors: ['Your team is currently on the waitlist. You can only pay once you are selected by the organizers.']
      });
      continue;
    }

    // Capacity check (for normal events)
    const capacityCount = await Registration.countDocuments({
      eventId,
      status: { $ne: 'cancelled' },
    });

    const teamCount = await Team.countDocuments({
      eventId,
      status: { $ne: 'cancelled' },
    });

    const input = {
      registrationMode: registrationMode || (event.participationConfig?.mode === 'team' ? 'team' : 'individual'),
      memberCount: Number(memberCount) || 1,
      members,
      extraFields,
      referralCode,
    };

    const { valid, errors: validErrors } = validateRegistrationInput(event, input, {
      currentCapacityCount: capacityCount,
      currentTeamCount: teamCount,
      now,
    });

    let filteredErrors = [...validErrors];

    // Extra defensive validation for team carts
    if (input.registrationMode === 'team') {
      const teamSpecificErrors = [];
      const memberIds = Array.isArray(members) ? members : [];

      if (!Array.isArray(members)) {
        teamSpecificErrors.push('Team registration members must be an array');
      }

      const expectedMembers = Math.max(0, Number(input.memberCount) - 1);
      if (Array.isArray(members) && memberIds.length !== expectedMembers) {
        teamSpecificErrors.push(`Team members mismatch: expected ${expectedMembers} members, got ${memberIds.length}`);
      }

      const uniqueCount = new Set(memberIds.map((x) => String(x))).size;
      if (Array.isArray(members) && uniqueCount !== memberIds.length) {
        teamSpecificErrors.push('Team member list contains duplicates');
      }

      if (Array.isArray(members) && memberIds.some((id) => String(id) === String(userId))) {
        teamSpecificErrors.push('Leader cannot be included in members list');
      }

      // [AUDIT FIX] Member Collision Check
      if (Array.isArray(members)) {
        for (const mId of memberIds) {
          if (!mongoose.Types.ObjectId.isValid(mId)) {
            teamSpecificErrors.push(`Invalid member ID: ${mId}`);
            continue;
          }
          const alreadyReg = await Registration.findOne({
            userId: mId,
            eventId,
            status: { $ne: 'cancelled' }
          }).lean();
          if (alreadyReg) {
            const memUser = await User.findById(mId).select('name').lean();
            teamSpecificErrors.push(`Member ${memUser?.name || mId} is already registered for this event`);
          }
        }
      }

      filteredErrors.push(...teamSpecificErrors);
    }

    if (filteredErrors.length > 0) {
      allErrors.push({ index: i, eventId, title: event.title, errors: filteredErrors });
      continue;
    }

    if (existingReg) {
      allErrors.push({
        index: i,
        eventId,
        title: event.title,
        errors: ['You are already registered for this event']
      });
      continue;
    }

    validated.push({ event, input, teamName, members });
  }

  return { validated, allErrors };
}

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * POST /api/checkout/validate-cart
 * Body: { items: [{ eventId, registrationMode?, memberCount?, members?, teamName?, extraFields? }] }
 *
 * Returns backend-computed per-item and grand total.
 * Does NOT create any records — pure validation + pricing.
 */
export const validateCart = async (req, res, next) => {
  try {
    const { items, referralCode } = req.body;
    const userId = req.user._id;

    const portalStatus = getRegistrationStatus();
    const isTester = isTesterEmail(req.user.email);
    if (portalStatus === 'registration_closed') {
      return error(res, 'Registrations are currently closed.', 403);
    }
    if (portalStatus === 'registration_starting_soon' && !isTester) {
      return error(res, 'Registrations are starting soon. Please wait.', 403);
    }

    if (!Array.isArray(items) || items.length === 0) {
      return error(res, 'items array is required', 400);
    }
    if (items.length > 20) {
      return error(res, 'Maximum 20 events per cart', 400);
    }

    const now = new Date();

    let appliedReferral = null;
    if (referralCode && typeof referralCode === 'string') {
      const codeStr = referralCode.trim().toUpperCase();
      if (codeStr !== '') {
        // Search in the Campus Ambassador mapping system
        appliedReferral = await ReferralMapping.findOne({ normalizedReferralCode: codeStr });
        if (!appliedReferral || !appliedReferral.isActive) {
          return error(res, 'Invalid or expired Referral Code', 400);
        }
      }
    }

    const { validated, allErrors } = await resolveAndValidateCart(items, userId, referralCode, now);

    if (allErrors.length > 0) {
      return error(res, 'Cart validation failed', 400, allErrors);
    }

    // Compute pricing for all validated items
    const lineItems = validated.map(({ event, input }) => ({ event, input }));
    const { 
      items: pricedItems, 
      baseTotal, 
      discountAmount, 
      grandTotal, 
      currency, 
      isFreeOrder 
    } = calculateCartTotal(lineItems, now, appliedReferral);

    return success(res, {
      items: pricedItems,
      baseTotal,
      discountAmount,
      grandTotal,
      currency,
      isFreeOrder,
      itemCount: pricedItems.length,
      referralApplied: !!appliedReferral,
      referralCode: appliedReferral?.code || null,
    }, 'Cart validated');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/checkout/prepare-payment
 * Body: { items: [{ eventId, registrationMode?, memberCount?, members?, teamName?, extraFields? }] }
 *
 * - Validates all items
 * - Creates an internal Order (pending)
 * - For FREE orders: creates registrations + tickets + emails immediately, marks order success
 * - For PAID orders (Razorpay): creates a Razorpay order, returns credentials for frontend modal
 *
 * Returns different shapes based on isFreeOrder.
 */
export const preparePayment = async (req, res, next) => {
  try {
    const { items, referralCode } = req.body;
    const userId = req.user._id;

    const portalStatus = getRegistrationStatus();
    const isTester = isTesterEmail(req.user.email);
    if (portalStatus === 'registration_closed') {
      return error(res, 'Registrations are currently closed.', 403);
    }
    if (portalStatus === 'registration_starting_soon' && !isTester) {
      return error(res, 'Registrations are starting soon. Please wait.', 403);
    }

    if (!Array.isArray(items) || items.length === 0) {
      return error(res, 'items array is required', 400);
    }
    if (items.length > 20) {
      return error(res, 'Maximum 20 events per cart', 400);
    }

    const now = new Date();

    let appliedReferral = null;
    if (referralCode && typeof referralCode === 'string') {
      const codeStr = referralCode.trim().toUpperCase();
      if (codeStr !== '') {
        // Search in the Campus Ambassador mapping system
        appliedReferral = await ReferralMapping.findOne({ normalizedReferralCode: codeStr });
        if (!appliedReferral || !appliedReferral.isActive) {
          return error(res, 'Invalid or expired Referral Code', 400);
        }
      }
    }

    const { validated, allErrors } = await resolveAndValidateCart(items, userId, referralCode, now);

    if (allErrors.length > 0) {
      return error(res, 'Checkout validation failed', 400, allErrors);
    }

    // Compute authoritative pricing (never trust frontend amount)
    const lineItems = validated.map(({ event, input }) => ({ event, input }));
    const { 
      items: pricedItems, 
      baseTotal, 
      discountAmount, 
      grandTotal, 
      isFreeOrder 
    } = calculateCartTotal(lineItems, now, appliedReferral);


    // Merge priced items with member/team info from validated
    const itemsSnapshot = pricedItems.map((priced, i) => {
      const { members, teamName, input } = validated[i];
      const snapshotMembers = Array.isArray(input?.members) ? input.members : (members || []);
      return {
        ...priced,
        members: snapshotMembers,
        teamName: teamName || null,
        extraFields: validated[i].input.extraFields || {},
      };
    });

    // Create internal Order
    logger.info(`[HDFC-AUDIT] ORDER_CREATE_START userId=${userId} itemCount=${itemsSnapshot.length}`);
    const order = await createPendingOrder(userId, itemsSnapshot, {
      gatewayName: isFreeOrder ? 'none' : paymentGateway.providerName,
      referralCode: referralCode?.trim()?.toUpperCase() || null,
    });
    logger.info(`[HDFC-AUDIT] ORDER_CREATE_SUCCESS internalOrderId=${order.orderId} amount=${grandTotal}`);

    // ── Free order: create registrations immediately ────────────────────────
    if (isFreeOrder) {
      const reqUser = await User.findById(userId).select('name email').lean();
      const results = await fulfillOrder(order, validated, reqUser);
      await Order.findByIdAndUpdate(order._id, { status: 'success' });
      await linkRegistrationsToOrder(order._id, results.registrationIds);

      logger.info(`Free order ${order.orderId} fulfilled: ${results.registrationIds.length} registrations`);

      return success(res, {
        isFreeOrder: true,
        orderId: order.orderId,
        registrations: results.registrations,
        tickets: results.tickets,
        teams: results.teams,
        baseTotal,
        discountAmount,
        grandTotal: 0,
      }, 'Registration complete', 201);
    }

    // ── Paid order: create Razorpay order ──────────────────────────────────
    if (!paymentGateway.createRazorpayOrder) {
      // Fallback safety: PAYMENT_PROVIDER isn't razorpay
      return error(res, 'Payment gateway is not configured for paid events. Contact support.', 503);
    }

    const rzpResult = await paymentGateway.createRazorpayOrder(order);
    logger.info(`[HDFC-AUDIT] RAZORPAY_ORDER_CREATED razorpayOrderId=${rzpResult.razorpayOrderId} amount=${grandTotal}`);

    // Persist the Razorpay order ID on our Order document
    await Order.findByIdAndUpdate(order._id, {
      razorpayOrderId: rzpResult.razorpayOrderId,
      status: 'payment_initiated',
    });

    const eventIds = itemsSnapshot.map(item => item.eventId);
    await Transaction.create({
      transaction_id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      razorpay_order_id: rzpResult.razorpayOrderId,
      amount: grandTotal,
      currency: rzpResult.currency || 'INR',
      status: 'PENDING',
      user_id: userId,
      event_ids: eventIds,
    });

    let callbackUrl = process.env.RAZORPAY_CALLBACK_URL;
    if (!callbackUrl) {
      logger.error('RAZORPAY_CALLBACK_URL is not defined in .env');
      return error(res, 'Payment system configuration error (missing callback URL). Please contact admin.', 500);
    }

    // Defensive fix: If production env mapped to http://, the server will force a 301 to https://. 
    // A 301 drops the POST body payload, destroying the payment signature payload.
    if (process.env.NODE_ENV === 'production' && callbackUrl.startsWith('http://')) {
      callbackUrl = callbackUrl.replace('http://', 'https://');
    }

    logger.info(`[HDFC-AUDIT] PAYMENT_PREPARED_SUMMARY internalOrderId=${order.orderId} razorpayOrderId=${rzpResult.razorpayOrderId} amount=${grandTotal} currency=${rzpResult.currency || 'INR'}`);

    return success(res, {
      isFreeOrder: false,
      orderId: order.orderId,
      orderMongoId: String(order._id),
      grandTotal,
      currency: rzpResult.currency || 'INR',
      razorpayOrderId: rzpResult.razorpayOrderId,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
      razorpayCallbackUrl: callbackUrl,
    }, 'Razorpay order created — open checkout to complete payment');
  } catch (err) {
    next(err);
  }
};

// ─── Internal helper: fulfill an order (free or paid) ───────────────────────
// Called by: preparePayment (free) and payment.controller (paid).
// Exported so payment.controller can re-use it.

export async function fulfillOrder(order, validated, reqUser) {
  const results = { registrations: [], tickets: [], teams: [], registrationIds: [] };

  for (const v of validated) {
    const { event, input, members, teamName } = v;
    const userId = order.userId;
    const eventId = event._id;

    if (input.registrationMode === 'team') {
      // Create team
      const team = await Team.create({
        eventId,
        leaderId: userId,
        teamName: (teamName || 'My Team').trim(),
      });

      // Register leader
      const leaderReg = await Registration.create({
        userId,
        eventId,
        teamId: team._id,
        registrationMode: 'team',
        memberCount: input.memberCount,
        pricingSnapshot: order.itemsSnapshot.find(s => s.eventId === String(eventId)),
        orderId: order._id,
        registrationData: input.extraFields || {},
        status: 'confirmed',
        referralCodeUsed: order.referralCodeUsed || null,
      });
      logger.info(`[HDFC-AUDIT] REGISTRATION_CREATED internalOrderId=${order.orderId} registrationId=${leaderReg._id} event=${event.title} mode=team_leader userId=${userId}`);
      await TeamMember.create({ teamId: team._id, userId, status: 'confirmed' });

      const leaderTicket = await issueTicket({
        userId,
        eventId,
        registrationId: leaderReg._id,
        teamId: team._id,
        userEmail: reqUser.email,
        userName: reqUser.name,
        eventName: event.title,
      });

      results.teams.push({ teamId: String(team._id), teamName: team.teamName, eventTitle: event.title });
      results.registrations.push({ _id: String(leaderReg._id), eventTitle: event.title });
      results.registrationIds.push(leaderReg._id);
      results.tickets.push({ ticketId: leaderTicket.ticketId, qrData: leaderTicket.qrData, eventTitle: event.title });

      // Register members
      for (const memberId of (members || [])) {
        const memberUser = await User.findById(memberId).select('name email').lean();
        if (!memberUser) continue;

        const memReg = await Registration.create({
          userId: memberId,
          eventId,
          teamId: team._id,
          registrationMode: 'team',
          memberCount: input.memberCount,
          orderId: order._id,
          status: 'confirmed',
          referralCodeUsed: order.referralCodeUsed || null,
        });
        logger.info(`[HDFC-AUDIT] REGISTRATION_CREATED internalOrderId=${order.orderId} registrationId=${memReg._id} event=${event.title} mode=team_member userId=${memberId}`);
        await TeamMember.create({ teamId: team._id, userId: memberId, status: 'confirmed' });

        const memTicket = await issueTicket({
          userId: memberId,
          eventId,
          registrationId: memReg._id,
          teamId: team._id,
          userEmail: memberUser.email,
          userName: memberUser.name,
          eventName: event.title,
        });

        results.registrations.push({ _id: String(memReg._id), eventTitle: event.title });
        results.registrationIds.push(memReg._id);
        results.tickets.push({ ticketId: memTicket.ticketId, qrData: memTicket.qrData, eventTitle: event.title });
      }
    } else {
      // Individual registration
      const reg = await Registration.create({
        userId,
        eventId,
        registrationMode: 'individual',
        memberCount: 1,
        pricingSnapshot: order.itemsSnapshot.find(s => s.eventId === String(eventId)),
        orderId: order._id,
        registrationData: input.extraFields || {},
        status: 'confirmed',
        referralCodeUsed: order.referralCodeUsed || null,
      });
      logger.info(`[HDFC-AUDIT] REGISTRATION_CREATED internalOrderId=${order.orderId} registrationId=${reg._id} event=${event.title} mode=solo userId=${userId}`);

      const ticket = await issueTicket({
        userId,
        eventId,
        registrationId: reg._id,
        teamId: null,
        userEmail: reqUser.email,
        userName: reqUser.name,
        eventName: event.title,
      });

      results.registrations.push({ _id: String(reg._id), eventTitle: event.title });
      results.registrationIds.push(reg._id);
      results.tickets.push({ ticketId: ticket.ticketId, qrData: ticket.qrData, eventTitle: event.title });
    }
  }

  if (order.referralCodeUsed) {
    try {
      await ReferralCode.updateOne(
        { code: order.referralCodeUsed },
        { $inc: { currentUses: 1 } }
      );
    } catch (err) {
      logger.error(`Failed to increment referral code usage for ${order.referralCodeUsed}`, err);
    }
  }

  return results;
}
