/**
 * Lakshya 2026 – Generic Pricing Engine
 * ---------------------------------------------------------------
 * Calculates the authoritative subtotal for a single event line item.
 * This is the ONLY place that converts event config + user input → money.
 * Never trust totals from the frontend.
 *
 * Supported modes:
 *   free       → subtotal = 0
 *   per_person → subtotal = perPersonAmount × memberCount
 *   per_team   → subtotal = perTeamAmount (fixed, regardless of memberCount)
 *   slab       → subtotal = amount from matching slab
 *   hybrid     → depends on chosen registrationMode (individual | team)
 *
 * Early-bird override: if pricingConfig.earlyBird.enabled && now < deadline,
 * the earlyBird sub-config replaces the normal mode/amounts before calculation.
 */

import { getNormalizedPricingConfig, getNormalizedParticipationConfig } from '../eventConfig.service.js';

// ─── Internal helpers ─────────────────────────────────────────────────────────

/**
 * Find the matching slab for a given member count.
 * Slabs are sorted by minMembers ascending; first match wins.
 * A slab matches when minMembers <= count <= maxMembers.
 * If no exact match, we fall back to the last valid slab where minMembers <= count.
 */
function matchSlab(slabs, memberCount) {
  if (!Array.isArray(slabs) || slabs.length === 0) return null;

  const sorted = [...slabs].sort((a, b) => a.minMembers - b.minMembers);
  let bestMatch = null;

  for (const slab of sorted) {
    if (memberCount >= slab.minMembers) {
      if (slab.maxMembers == null || memberCount <= slab.maxMembers) {
        bestMatch = slab; // exact range match (most specific)
        break;
      }
      bestMatch = slab; // partial match (count exceeded max, keep looking)
    }
  }

  return bestMatch;
}

/**
 * Resolve the effective pricing config, applying early-bird override if active.
 * Returns { effectiveConfig, isEarlyBirdApplied }.
 */
function resolveEffectiveConfig(pricingConfig, now = new Date()) {
  const eb = pricingConfig?.earlyBird;

  if (eb?.enabled) {
    // If deadline is null/undefined, early bird is always active (admin hasn't set expiry yet).
    // If deadline exists, check if current time is before it.
    const isActive = !eb.deadline || now <= new Date(eb.deadline);
    if (isActive) {
      const earlyConfig = {
        ...pricingConfig,
        mode: eb.overrideMode || pricingConfig.mode,
        perPersonAmount: eb.perPersonAmount ?? pricingConfig.perPersonAmount,
        perTeamAmount: eb.perTeamAmount ?? pricingConfig.perTeamAmount,
        slabs: eb.slabs ?? pricingConfig.slabs,
      };
      return { effectiveConfig: earlyConfig, isEarlyBirdApplied: true };
    }
  }

  return { effectiveConfig: pricingConfig, isEarlyBirdApplied: false };
}

/**
 * Core calculation given a resolved (early-bird-applied) config.
 */
function computeSubtotal(effectiveConfig, registrationMode, memberCount) {
  const mode = effectiveConfig?.mode ?? 'free';

  switch (mode) {
    case 'free':
      return { subtotal: 0, unitAmount: 0, unitType: 'free' };

    case 'per_person': {
      const unit = Number(effectiveConfig.perPersonAmount) || 0;
      return {
        subtotal: unit * memberCount,
        unitAmount: unit,
        unitType: 'per_person',
      };
    }

    case 'per_team': {
      const unit = Number(effectiveConfig.perTeamAmount) || 0;
      return {
        subtotal: unit,
        unitAmount: unit,
        unitType: 'per_team',
      };
    }

    case 'slab': {
      const slab = matchSlab(effectiveConfig.slabs, memberCount);
      if (!slab) {
        // No slab found → treat as free (defensive)
        return { subtotal: 0, unitAmount: 0, unitType: 'slab', slabLabel: null };
      }
      return {
        subtotal: Number(slab.amount) || 0,
        unitAmount: Number(slab.amount) || 0,
        unitType: 'slab',
        slabLabel: slab.label || null,
      };
    }

    case 'hybrid': {
      const opts = effectiveConfig.hybridOptions || {};
      if (registrationMode === 'individual') {
        const unit = Number(opts.individualAmount) || 0;
        return { subtotal: unit, unitAmount: unit, unitType: 'individual' };
      } else {
        const unit = Number(opts.teamAmount) || 0;
        return { subtotal: unit, unitAmount: unit, unitType: 'team' };
      }
    }

    default:
      return { subtotal: 0, unitAmount: 0, unitType: 'unknown' };
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Calculate the authoritative pricing breakdown for one event registration.
 *
 * @param {Object} event           - Normalized event object from eventConfig.service
 * @param {Object} input
 * @param {string} input.registrationMode - 'individual' | 'team'
 * @param {number} input.memberCount      - Total members including leader
 * @param {Date}   [now]                  - Current date (injectable for tests)
 *
 * @returns {{
 *   eventId: string,
 *   eventTitle: string,
 *   registrationMode: string,
 *   memberCount: number,
 *   pricingMode: string,
 *   unitAmount: number,
 *   unitType: string,
 *   subtotal: number,
 *   isEarlyBirdApplied: boolean,
 *   currency: string,
 *   slabLabel: string|null
 * }}
 */
export function calculateLineItem(event, input, now = new Date()) {
  const pricingConfig = getNormalizedPricingConfig(event);
  const { effectiveConfig, isEarlyBirdApplied } = resolveEffectiveConfig(pricingConfig, now);

  const registrationMode = input.registrationMode || 'individual';
  const memberCount = Number(input.memberCount) || 1;

  const { subtotal, unitAmount, unitType, slabLabel = null } = computeSubtotal(
    effectiveConfig,
    registrationMode,
    memberCount
  );

  // Build human-readable breakdown string
  let breakdown = buildBreakdown(effectiveConfig, registrationMode, memberCount, subtotal, unitAmount, slabLabel, isEarlyBirdApplied, pricingConfig);

  return {
    eventId: String(event._id),
    eventTitle: event.title,
    slug: event.slug,
    registrationMode,
    memberCount,
    pricingMode: effectiveConfig?.mode ?? 'free',
    unitAmount,
    unitType,
    subtotal,
    breakdown,
    isEarlyBirdApplied,
    currency: pricingConfig?.currency || 'INR',
    slabLabel,
    referralCode: input.referralCode || null,
  };
}

/**
 * Build a human-readable breakdown string for display.
 */
function buildBreakdown(effectiveConfig, registrationMode, memberCount, subtotal, unitAmount, slabLabel, isEarlyBirdApplied, basePricingConfig) {
  const mode = effectiveConfig?.mode ?? 'free';
  let line = '';

  switch (mode) {
    case 'free':
      return 'Free Event';
    case 'per_person':
      line = `₹${unitAmount} × ${memberCount} member${memberCount !== 1 ? 's' : ''} = ₹${subtotal}`;
      break;
    case 'per_team':
      line = `₹${unitAmount} flat for team of ${memberCount}`;
      break;
    case 'slab':
      line = slabLabel ? `${slabLabel} — ₹${subtotal}` : `₹${subtotal}`;
      break;
    case 'hybrid':
      line = registrationMode === 'individual'
        ? `Individual registration — ₹${subtotal}`
        : `Team registration — ₹${subtotal}`;
      break;
    default:
      line = subtotal > 0 ? `₹${subtotal}` : 'Free Event';
  }

  if (isEarlyBirdApplied) {
    // Compute what the standard price would have been
    const baseMode = basePricingConfig?.mode ?? mode;
    let standardAmt = 0;
    if (baseMode === 'per_person') standardAmt = (Number(basePricingConfig.perPersonAmount) || 0) * memberCount;
    else if (baseMode === 'per_team') standardAmt = Number(basePricingConfig.perTeamAmount) || 0;
    else standardAmt = subtotal; // fallback
    return `₹${subtotal} (Early Bird) — Regular ₹${standardAmt}`;
  }

  return line;
}

/**
 * Calculate totals for a batch of line items and apply optional referral discount.
 *
 * @param {Array<{ event, input }>} lineItems
 * @param {Date} [now]
 * @param {Object} [appliedReferral]   - Matching ReferralCode document
 * @returns {{ items: Array, grandTotal: number, currency: string, isFreeOrder: boolean, discountAmount: number, referralApplied: boolean }}
 */
export function calculateCartTotal(lineItems, now = new Date(), appliedReferral = null) {
  const items = lineItems.map((item) => {
    // If the item already has pre-computed pricing (hackathon bypass), reuse it.
    if (item.subtotal !== undefined) {
      return item;
    }
    return calculateLineItem(item.event, item.input, now);
  });

  const baseTotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  
  // Referral discount logic removed at user request: only tracking (points) is needed.
  // Grand total always matches base total.
  const discountAmount = 0;
  const grandTotal = baseTotal;

  return {
    items,
    baseTotal,
    discountAmount,
    grandTotal,
    currency: 'INR',
    isFreeOrder: grandTotal === 0,
    referralApplied: appliedReferral ? true : false,
    referralCode: appliedReferral?.code || null,
  };
}

/**
 * Build a human-readable pricing summary string for an event.
 * Used by frontend and API responses.
 */
export function getPricingSummaryText(event) {
  const pc = getNormalizedPricingConfig(event);
  if (!pc || pc.mode === 'free') return 'Free';

  switch (pc.mode) {
    case 'per_person':
      return `₹${pc.perPersonAmount} per person`;
    case 'per_team':
      return `₹${pc.perTeamAmount} per team`;
    case 'slab':
      if (Array.isArray(pc.slabs) && pc.slabs.length > 0) {
        const lines = pc.slabs.map(s => {
          const range = s.maxMembers
            ? `${s.minMembers}–${s.maxMembers} members`
            : `${s.minMembers}+ members`;
          return `₹${s.amount} for ${range}`;
        });
        return lines.join(', ');
      }
      return 'Slab pricing';
    case 'hybrid': {
      const opts = pc.hybridOptions || {};
      const parts = [];
      if (opts.allowIndividual) parts.push(`₹${opts.individualAmount} individual`);
      if (opts.allowTeam) parts.push(`₹${opts.teamAmount} per team`);
      return parts.join(' / ') || 'Hybrid pricing';
    }
    default:
      return 'See event details';
  }
}
