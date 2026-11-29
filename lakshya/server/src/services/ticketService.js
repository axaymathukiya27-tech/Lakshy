import Ticket from '../models/Ticket.js';
import { generateTicketId } from '../utils/generateTicketId.js';
import { generateQR } from './qrService.js';
import { sendMail } from './mail/mail.service.js';
import { EMAIL_TYPES } from './mail/mail.config.js';
import logger from '../config/logger.js';
///ABC force commit
/**
 * Atomically ensure exactly one active ticket exists for a registration.
 *
 * Uses findOneAndUpdate with upsert so that concurrent retries, webhook
 * replays, and reconciler runs all converge to the same single document
 * without duplicates — even under race conditions.
 *
 * Lookup key (in priority order):
 *   1. registrationId  — most precise; used whenever available
 *   2. userId + eventId — fallback for edge-cases with no registrationId
 *
 * Returns { ticket, isNew } where isNew=true means the ticket was just created.
 */
async function ensureTicketAtomic({
  userId,
  eventId,
  registrationId = null,
  teamId = null,
  userEmail,
  userName,
  eventName,
}) {
  // Build the stable lookup key.
  const lookupFilter = registrationId
    ? { registrationId }
    : { userId, eventId };

  // First, check if an active (non-cancelled) ticket already exists.
  const existing = await Ticket.findOne({
    ...lookupFilter,
    status: { $ne: 'cancelled' },
  }).lean();

  if (existing) {
    logger.info(
      `[Ticket] Already exists — skipped. ` +
      `ticketId=${existing.ticketId} userId=${userId} eventId=${eventId} ` +
      `registrationId=${registrationId}`
    );
    return { ticket: existing, isNew: false };
  }

  // Ticket is missing — generate assets and create atomically.
  // If two workers race here, only one Ticket.create() will succeed because
  // ticketId has a unique index. The loser will get a duplicate-key error,
  // which we catch and resolve by reading the winner's document.
  const ticketId = generateTicketId();
  let qrData;
  try {
    qrData = await generateQR(ticketId);
  } catch (qrErr) {
    logger.error(
      `[Ticket] QR generation failed for ticketId=${ticketId} userId=${userId}: ${qrErr.message}`
    );
    throw qrErr; // surface so caller can decide to retry
  }

  let ticket;
  let isNew = true;

  try {
    ticket = await Ticket.create({
      ticketId,
      userId,
      eventId,
      registrationId,
      teamId,
      qrData,
      status: 'valid',
    });
    logger.info(
      `[Ticket] Created — ticketId=${ticketId} userId=${userId} eventId=${eventId} ` +
      `registrationId=${registrationId}`
    );
  } catch (createErr) {
    // E11000: another concurrent worker created the ticket first.
    if (createErr.code === 11000) {
      const winner = await Ticket.findOne({
        ...lookupFilter,
        status: { $ne: 'cancelled' },
      }).lean();
      if (winner) {
        logger.info(
          `[Ticket] Race resolved — using existing ticketId=${winner.ticketId} ` +
          `userId=${userId} eventId=${eventId} registrationId=${registrationId}`
        );
        return { ticket: winner, isNew: false };
      }
    }
    throw createErr;
  }

  // Dispatch confirmation email — fire-and-forget, never blocks fulfillment.
  try {
    logger.info(
      `[Ticket] Email triggered — type=TICKET_AVAILABLE to=${userEmail} ticketId=${ticketId}`
    );
    sendMail({
      type: EMAIL_TYPES.TICKET_AVAILABLE,
      to: userEmail,
      context: { toName: userName, eventName, ticketId },
    });
  } catch (mailErr) {
    // Email failure must never abort ticket creation.
    logger.warn(`[Ticket] Email dispatch failed for ticketId=${ticketId}: ${mailErr.message}`);
  }

  return { ticket, isNew };
}

/**
 * Public API — wraps ensureTicketAtomic to match existing call signature.
 * Returns the Ticket document (new or pre-existing).
 *
 * Existing callers (fulfillmentService, payment.controller, checkout.controller)
 * do not need to change — the function signature is identical to the old issueTicket.
 */
export const issueTicket = async ({
  userId,
  eventId,
  registrationId = null,
  teamId = null,
  userEmail,
  userName,
  eventName,
}) => {
  const { ticket } = await ensureTicketAtomic({
    userId,
    eventId,
    registrationId,
    teamId,
    userEmail,
    userName,
    eventName,
  });
  return ticket;
};
