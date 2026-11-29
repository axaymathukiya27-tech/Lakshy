/**
 * Client-side Pricing Calculator
 * Mirrors backend pricingEngine logic for instant price display.
 * This is purely for UI — backend remains authoritative at checkout.
 */

/**
 * Check if early bird pricing is currently active.
 */
function isEarlyBirdActive(pricingConfig) {
  const eb = pricingConfig?.earlyBird;
  if (!eb?.enabled) return false;
  // If deadline is null, early bird is always active
  if (!eb.deadline) return true;
  return new Date() <= new Date(eb.deadline);
}

/**
 * Resolve effective pricing config (applying early bird if active).
 */
function resolveEffective(pc) {
  if (!pc) return { config: { mode: 'free' }, isEarlyBird: false };
  
  const eb = pc.earlyBird;
  if (eb?.enabled) {
    const active = !eb.deadline || new Date() <= new Date(eb.deadline);
    if (active) {
      return {
        config: {
          ...pc,
          mode: eb.overrideMode || pc.mode,
          perPersonAmount: eb.perPersonAmount ?? pc.perPersonAmount,
          perTeamAmount: eb.perTeamAmount ?? pc.perTeamAmount,
          slabs: eb.slabs ?? pc.slabs,
        },
        isEarlyBird: true,
      };
    }
  }
  return { config: pc, isEarlyBird: false };
}

/**
 * Calculate price for a given event and member count.
 * @param {Object} pricingConfig - The event's pricingConfig object
 * @param {number} memberCount - Total members including leader
 * @param {string} registrationMode - 'individual' or 'team'
 * @returns {{ amount: number, breakdown: string, isEarlyBird: boolean }}
 */
export function calculatePrice(pricingConfig, memberCount = 1, registrationMode = 'team') {
  const { config, isEarlyBird } = resolveEffective(pricingConfig);
  const mode = config?.mode ?? 'free';

  let amount = 0;
  let breakdown = 'Free Event';

  switch (mode) {
    case 'free':
      amount = 0;
      breakdown = 'Free Event';
      break;

    case 'per_person': {
      const unit = Number(config.perPersonAmount) || 0;
      amount = unit * memberCount;
      breakdown = `₹${unit} × ${memberCount} member${memberCount !== 1 ? 's' : ''} = ₹${amount}`;
      break;
    }

    case 'per_team': {
      amount = Number(config.perTeamAmount) || 0;
      breakdown = `₹${amount} flat for team of ${memberCount}`;
      break;
    }

    case 'slab': {
      const slabs = config.slabs || [];
      const sorted = [...slabs].sort((a, b) => a.minMembers - b.minMembers);
      let match = null;
      for (const slab of sorted) {
        if (memberCount >= slab.minMembers && (slab.maxMembers == null || memberCount <= slab.maxMembers)) {
          match = slab;
          break;
        }
        if (memberCount >= slab.minMembers) match = slab;
      }
      if (match) {
        amount = Number(match.amount) || 0;
        breakdown = match.label ? `${match.label} — ₹${amount}` : `₹${amount}`;
      } else {
        amount = 0;
        breakdown = 'No matching price tier';
      }
      break;
    }

    case 'hybrid': {
      const opts = config.hybridOptions || {};
      if (memberCount <= 1 && registrationMode === 'individual') {
        amount = Number(opts.individualAmount) || 0;
        breakdown = `Individual registration — ₹${amount}`;
      } else {
        amount = Number(opts.teamAmount) || 0;
        breakdown = `Team registration — ₹${amount}`;
      }
      break;
    }

    default:
      amount = 0;
      breakdown = 'Free Event';
  }

  if (isEarlyBird && amount > 0) {
    // Compute standard price for display
    const baseMode = pricingConfig?.mode ?? mode;
    let standardAmt = 0;
    if (baseMode === 'per_person') standardAmt = (Number(pricingConfig.perPersonAmount) || 0) * memberCount;
    else if (baseMode === 'per_team') standardAmt = Number(pricingConfig.perTeamAmount) || 0;
    else standardAmt = amount;
    breakdown = `₹${amount} (Early Bird) — Regular ₹${standardAmt}`;
  }

  return { amount, breakdown, isEarlyBird };
}

export { isEarlyBirdActive };
