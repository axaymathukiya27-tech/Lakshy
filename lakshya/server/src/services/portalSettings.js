/**
 * Portal Settings Service
 * ─────────────────────────────────────────────────────────
 * Reads the global registration status from the .env file.
 * Simple, no DB, no cache. Change the env var and restart the server.
 *
 * Valid values: registration_starting_soon | registration_open | registration_closed
 */

const VALID_STATUSES = ['registration_starting_soon', 'registration_open', 'registration_closed'];

export function getRegistrationStatus() {
  const status = process.env.REGISTRATION_STATUS || 'registration_open';
  return VALID_STATUSES.includes(status) ? status : 'registration_open';
}

export function isTesterEmail(email) {
  if (!email) return false;
  const whitelist = (process.env.TESTER_EMAILS || '').split(',').map(e => e.trim().toLowerCase());
  return whitelist.includes(email.toLowerCase());
}
