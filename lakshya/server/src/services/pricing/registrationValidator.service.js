/**
 * Lakshya 2026 – Generic Registration Validator
 * ---------------------------------------------------------------
 * Validates all business rules for a single event registration input.
 * Used by checkout and batch-register controllers.
 *
 * Rules enforced:
 *  - Event exists, registration is open, deadline not passed
 *  - Capacity not exceeded (caller provides count)
 *  - Registration mode is allowed by participationConfig
 *  - Team size satisfies min / max / exact constraints
 *  - Required extraFields are present and valid
 *  - Hybrid mode: chosen submode is enabled
 */

import {
  getNormalizedParticipationConfig,
  validateEventExtraFields,
} from '../eventConfig.service.js';

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Validate one registration request against an event's rules.
 *
 * @param {Object}  event           - Normalized event from eventConfig.service
 * @param {Object}  input
 * @param {string}  input.registrationMode   - 'individual' | 'team'
 * @param {number}  input.memberCount        - Total members incl. leader
 * @param {Array}   [input.members]          - Member IDs array (for team events)
 * @param {Object}  [input.extraFields]      - Dynamic field values
 * @param {number}  [currentCapacityCount]   - How many registrations already exist for event
 * @param {Date}    [now]                    - Overrideable for testing
 *
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateRegistrationInput(
  event,
  input,
  { currentCapacityCount = 0, currentTeamCount = 0, now = new Date() } = {}
) {
  const errors = [];

  // ── 1. Event-level guards ─────────────────────────────────────────────────
  if (!event) {
    errors.push('Event not found');
    return { valid: false, errors };
  }

  if (!event.isRegistrationOpen) {
    errors.push('Registration for this event is currently closed');
  }

  if (event.registrationDeadline && new Date(event.registrationDeadline) < now) {
    errors.push('Registration deadline has passed for this event');
  }

  if (event.capacity > 0 && currentCapacityCount >= event.capacity) {
    errors.push('This event is full — registration capacity reached');
  }

  if (event.teamCapacity > 0 && currentTeamCount >= event.teamCapacity) {
    errors.push('This event is full — team capacity reached');
  }

  // ── 2. Participation mode & team size ─────────────────────────────────────
  const partConfig = getNormalizedParticipationConfig(event);
  const chosenMode = input.registrationMode || 'individual';
  const memberCount = Number(input.memberCount) || 1;

  // Validate chosen mode is allowed
  if (partConfig.mode === 'individual' && chosenMode !== 'individual') {
    errors.push('This is an individual event. Team registration is not allowed');
  }
  if (partConfig.mode === 'team' && chosenMode !== 'team') {
    errors.push('This is a team event. Individual registration is not allowed');
  }

  // For hybrid events, check if the chosen sub-mode is enabled
  const pricingConfig = event.pricingConfig;
  if (partConfig.mode === 'both' && pricingConfig?.mode === 'hybrid') {
    const opts = pricingConfig.hybridOptions || {};
    if (chosenMode === 'individual' && !opts.allowIndividual) {
      errors.push('Individual registration is not allowed for this event');
    }
    if (chosenMode === 'team' && !opts.allowTeam) {
      errors.push('Team registration is not allowed for this event');
    }
  }

  // Team size validation (only for team mode)
  if (chosenMode === 'team') {
    const { minMembers, maxMembers, exactMembers } = partConfig;

    if (exactMembers != null) {
      if (memberCount !== exactMembers) {
        errors.push(
          `Exactly ${exactMembers} member${exactMembers !== 1 ? 's' : ''} required for this event (you have ${memberCount})`
        );
      }
    } else {
      if (minMembers != null && memberCount < minMembers) {
        errors.push(
          `Minimum ${minMembers} member${minMembers !== 1 ? 's' : ''} required (you have ${memberCount})`
        );
      }
      if (maxMembers != null && memberCount > maxMembers) {
        errors.push(
          `Maximum ${maxMembers} member${maxMembers !== 1 ? 's' : ''} allowed (you have ${memberCount})`
        );
      }
    }
  }

  // ── 3. Extra field validation ─────────────────────────────────────────────
  const extraFieldErrors = validateEventExtraFields(event._id, input.extraFields || {});
  errors.push(...extraFieldErrors);

  return { valid: errors.length === 0, errors };
}

/**
 * Quick check whether an event is currently open for registration.
 * Returns { open: boolean, reason?: string }
 */
export function isEventOpenForRegistration(event, now = new Date()) {
  if (!event) return { open: false, reason: 'Event not found' };
  if (!event.isRegistrationOpen) return { open: false, reason: 'Registration is closed' };
  if (event.registrationDeadline && new Date(event.registrationDeadline) < now) {
    return { open: false, reason: 'Registration deadline has passed' };
  }
  return { open: true };
}

/**
 * Derive the default registrationMode from participationConfig.
 * Used when the user hasn't explicitly chosen (e.g. individual-only events).
 */
export function getDefaultRegistrationMode(event) {
  const pc = getNormalizedParticipationConfig(event);
  if (pc.mode === 'team') return 'team';
  return 'individual';
}
