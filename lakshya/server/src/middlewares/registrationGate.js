/**
 * Registration Gate Middleware
 * ─────────────────────────────────────────────────────────
 * Express middleware that enforces the global portal registration status.
 * Reads from process.env via portalSettings service.
 */

import { getRegistrationStatus, isTesterEmail } from '../services/portalSettings.js';
import { error } from '../utils/response.js';

const STATUS_MESSAGES = {
  registration_starting_soon: 'Registrations start soon. Please check back later.',
  registration_closed: 'Registrations are closed.',
};

/**
 * Blocks the request unless registration status is 'registration_open'.
 * Use on: signup, all registration endpoints, checkout, team invites.
 */
export const requireRegistrationOpen = (req, res, next) => {
  const status = getRegistrationStatus();

  // Whitelist bypass for production testing
  if (req.user && isTesterEmail(req.user.email)) {
    return next();
  }

  if (status === 'registration_open') {
    return next();
  }

  const message = STATUS_MESSAGES[status] || 'Registrations are currently unavailable.';
  return error(res, message, 403);
};

/**
 * Blocks the request only when status is 'registration_starting_soon'.
 * Allows 'registration_open' and 'registration_closed'.
 * Use on: login (existing users should be able to log in even when closed).
 */
export const requireRegistrationNotStartingSoon = (req, res, next) => {
  const status = getRegistrationStatus();

  // Whitelist bypass for production testing
  if (req.user && isTesterEmail(req.user.email)) {
    return next();
  }

  if (status === 'registration_starting_soon') {
    return error(res, STATUS_MESSAGES.registration_starting_soon, 403);
  }

  return next();
};
