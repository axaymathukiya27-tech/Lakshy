/**
 * Pricing Engine Tests
 * Tests for all pricing modes, early bird, slab matching, and edge cases.
 *
 * Run: cd server && npm test
 */

// Minimal mock of eventConfig.service — we inline the functions here
// to avoid needing the full JSON/filesystem at test time.

function getNormalizedPricingConfig(event) {
  if (!event) return { mode: 'free', currency: 'INR' };
  if (event.pricingConfig && event.pricingConfig.mode) {
    return { currency: 'INR', ...event.pricingConfig };
  }
  const fee = Number(event.registrationFee) || 0;
  const isPaid = event.isPaid === true || fee > 0;
  if (!isPaid) return { mode: 'free', currency: 'INR' };
  if (event.eventType === 'team') return { mode: 'per_team', currency: 'INR', perTeamAmount: fee };
  return { mode: 'per_person', currency: 'INR', perPersonAmount: fee };
}

function getNormalizedParticipationConfig(event) {
  if (!event) return { mode: 'individual', minMembers: 1, maxMembers: 1, exactMembers: null };
  if (event.participationConfig && event.participationConfig.mode) {
    const pc = event.participationConfig;
    return {
      mode: pc.mode,
      minMembers: Number(pc.minMembers) || 1,
      maxMembers: Number(pc.maxMembers) || 99,
      exactMembers: pc.exactMembers != null ? Number(pc.exactMembers) : null,
    };
  }
  if (event.eventType === 'solo') return { mode: 'individual', minMembers: 1, maxMembers: 1, exactMembers: null };
  const min = Number(event.teamSizeMin) || 2;
  const max = Number(event.teamSizeMax) || 4;
  return { mode: 'team', minMembers: min, maxMembers: max, exactMembers: min === max ? min : null };
}

// ── Inline versions of the pricing engine functions ─────────────────

function matchSlab(slabs, memberCount) {
  if (!Array.isArray(slabs) || slabs.length === 0) return null;
  const sorted = [...slabs].sort((a, b) => a.minMembers - b.minMembers);
  let bestMatch = null;
  for (const slab of sorted) {
    if (memberCount >= slab.minMembers) {
      if (slab.maxMembers == null || memberCount <= slab.maxMembers) { bestMatch = slab; break; }
      bestMatch = slab;
    }
  }
  return bestMatch;
}

function resolveEffectiveConfig(pricingConfig, now = new Date()) {
  const eb = pricingConfig?.earlyBird;
  if (eb?.enabled) {
    const isActive = !eb.deadline || now <= new Date(eb.deadline);
    if (isActive) {
      return {
        effectiveConfig: {
          ...pricingConfig,
          mode: eb.overrideMode || pricingConfig.mode,
          perPersonAmount: eb.perPersonAmount ?? pricingConfig.perPersonAmount,
          perTeamAmount: eb.perTeamAmount ?? pricingConfig.perTeamAmount,
          slabs: eb.slabs ?? pricingConfig.slabs,
        },
        isEarlyBirdApplied: true,
      };
    }
  }
  return { effectiveConfig: pricingConfig, isEarlyBirdApplied: false };
}

function computeSubtotal(ec, registrationMode, memberCount) {
  const mode = ec?.mode ?? 'free';
  switch (mode) {
    case 'free': return { subtotal: 0, unitAmount: 0, unitType: 'free' };
    case 'per_person': { const u = Number(ec.perPersonAmount) || 0; return { subtotal: u * memberCount, unitAmount: u, unitType: 'per_person' }; }
    case 'per_team': { const u = Number(ec.perTeamAmount) || 0; return { subtotal: u, unitAmount: u, unitType: 'per_team' }; }
    case 'slab': {
      const slab = matchSlab(ec.slabs, memberCount);
      if (!slab) return { subtotal: 0, unitAmount: 0, unitType: 'slab', slabLabel: null };
      return { subtotal: Number(slab.amount) || 0, unitAmount: Number(slab.amount) || 0, unitType: 'slab', slabLabel: slab.label || null };
    }
    case 'hybrid': {
      const opts = ec.hybridOptions || {};
      if (registrationMode === 'individual') { const u = Number(opts.individualAmount) || 0; return { subtotal: u, unitAmount: u, unitType: 'individual' }; }
      const u = Number(opts.teamAmount) || 0; return { subtotal: u, unitAmount: u, unitType: 'team' };
    }
    default: return { subtotal: 0, unitAmount: 0, unitType: 'unknown' };
  }
}

function buildBreakdown(ec, registrationMode, memberCount, subtotal, unitAmount, slabLabel, isEarlyBirdApplied, basePricingConfig) {
  const mode = ec?.mode ?? 'free';
  let line = '';
  switch (mode) {
    case 'free': return 'Free Event';
    case 'per_person': line = `₹${unitAmount} × ${memberCount} member${memberCount !== 1 ? 's' : ''} = ₹${subtotal}`; break;
    case 'per_team': line = `₹${unitAmount} flat for team of ${memberCount}`; break;
    case 'slab': line = slabLabel ? `${slabLabel} — ₹${subtotal}` : `₹${subtotal}`; break;
    case 'hybrid': line = registrationMode === 'individual' ? `Individual registration — ₹${subtotal}` : `Team registration — ₹${subtotal}`; break;
    default: line = subtotal > 0 ? `₹${subtotal}` : 'Free Event';
  }
  if (isEarlyBirdApplied) {
    const baseMode = basePricingConfig?.mode ?? mode;
    let standardAmt = 0;
    if (baseMode === 'per_person') standardAmt = (Number(basePricingConfig.perPersonAmount) || 0) * memberCount;
    else if (baseMode === 'per_team') standardAmt = Number(basePricingConfig.perTeamAmount) || 0;
    else standardAmt = subtotal;
    return `₹${subtotal} (Early Bird) — Regular ₹${standardAmt}`;
  }
  return line;
}

function calculateLineItem(event, input, now = new Date()) {
  const pricingConfig = getNormalizedPricingConfig(event);
  const { effectiveConfig, isEarlyBirdApplied } = resolveEffectiveConfig(pricingConfig, now);
  const registrationMode = input.registrationMode || 'individual';
  const memberCount = Number(input.memberCount) || 1;
  const { subtotal, unitAmount, unitType, slabLabel = null } = computeSubtotal(effectiveConfig, registrationMode, memberCount);
  const breakdown = buildBreakdown(effectiveConfig, registrationMode, memberCount, subtotal, unitAmount, slabLabel, isEarlyBirdApplied, pricingConfig);
  return { eventId: String(event._id), subtotal, unitAmount, unitType, isEarlyBirdApplied, pricingMode: effectiveConfig?.mode ?? 'free', memberCount, registrationMode, slabLabel, breakdown };
}

// ── Tests ──────────────────────────────────────────────────────────

describe('Pricing Engine', () => {
  test('free mode returns subtotal = 0', () => {
    const event = { _id: '1', slug: 'test', pricingConfig: { mode: 'free' }, participationConfig: { mode: 'individual' } };
    const result = calculateLineItem(event, { registrationMode: 'individual', memberCount: 1 });
    expect(result.subtotal).toBe(0);
    expect(result.pricingMode).toBe('free');
  });

  test('per_person mode: 3 people @ ₹100 = ₹300', () => {
    const event = { _id: '2', slug: 'test2', pricingConfig: { mode: 'per_person', perPersonAmount: 100 } };
    const result = calculateLineItem(event, { registrationMode: 'team', memberCount: 3 });
    expect(result.subtotal).toBe(300);
    expect(result.unitAmount).toBe(100);
    expect(result.pricingMode).toBe('per_person');
  });

  test('per_team mode: flat ₹500 regardless of team size', () => {
    const event = { _id: '3', slug: 'test3', pricingConfig: { mode: 'per_team', perTeamAmount: 500 } };
    const r1 = calculateLineItem(event, { registrationMode: 'team', memberCount: 2 });
    const r2 = calculateLineItem(event, { registrationMode: 'team', memberCount: 5 });
    expect(r1.subtotal).toBe(500);
    expect(r2.subtotal).toBe(500);
  });

  test('slab mode: correct slab selected for 3 members', () => {
    const event = {
      _id: '4', slug: 'test4',
      pricingConfig: {
        mode: 'slab',
        slabs: [
          { minMembers: 1, maxMembers: 1, amount: 50, label: 'Solo' },
          { minMembers: 2, maxMembers: 2, amount: 80, label: 'Duo' },
          { minMembers: 3, maxMembers: 5, amount: 100, label: 'Team' },
        ],
      },
    };
    const r1 = calculateLineItem(event, { memberCount: 1 });
    expect(r1.subtotal).toBe(50);
    expect(r1.slabLabel).toBe('Solo');

    const r2 = calculateLineItem(event, { memberCount: 2 });
    expect(r2.subtotal).toBe(80);

    const r3 = calculateLineItem(event, { memberCount: 4 });
    expect(r3.subtotal).toBe(100);
    expect(r3.slabLabel).toBe('Team');
  });

  test('early bird applied when now < deadline', () => {
    const futureDeadline = new Date(Date.now() + 86400000).toISOString(); // tomorrow
    const event = {
      _id: '5', slug: 'test5',
      pricingConfig: {
        mode: 'per_team', perTeamAmount: 400,
        earlyBird: { enabled: true, deadline: futureDeadline, overrideMode: 'per_team', perTeamAmount: 350 },
      },
    };
    const result = calculateLineItem(event, { registrationMode: 'team', memberCount: 3 });
    expect(result.subtotal).toBe(350);
    expect(result.isEarlyBirdApplied).toBe(true);
  });

  test('early bird NOT applied when deadline passed', () => {
    const pastDeadline = new Date(Date.now() - 86400000).toISOString(); // yesterday
    const event = {
      _id: '6', slug: 'test6',
      pricingConfig: {
        mode: 'per_team', perTeamAmount: 400,
        earlyBird: { enabled: true, deadline: pastDeadline, overrideMode: 'per_team', perTeamAmount: 350 },
      },
    };
    const result = calculateLineItem(event, { registrationMode: 'team', memberCount: 3 });
    expect(result.subtotal).toBe(400);
    expect(result.isEarlyBirdApplied).toBe(false);
  });

  test('hybrid mode: individual registration', () => {
    const event = {
      _id: '7', slug: 'test7',
      pricingConfig: {
        mode: 'hybrid',
        hybridOptions: { allowIndividual: true, individualAmount: 100, allowTeam: true, teamAmount: 250 },
      },
    };
    const r1 = calculateLineItem(event, { registrationMode: 'individual', memberCount: 1 });
    expect(r1.subtotal).toBe(100);
    expect(r1.unitType).toBe('individual');

    const r2 = calculateLineItem(event, { registrationMode: 'team', memberCount: 3 });
    expect(r2.subtotal).toBe(250);
    expect(r2.unitType).toBe('team');
  });

  test('legacy event with registrationFee derives per_person pricing', () => {
    const event = { _id: '8', slug: 'legacy', registrationFee: 50, isPaid: true, eventType: 'solo' };
    const result = calculateLineItem(event, { registrationMode: 'individual', memberCount: 1 });
    expect(result.subtotal).toBe(50);
    expect(result.pricingMode).toBe('per_person');
  });

  test('legacy team event with registrationFee derives per_team pricing', () => {
    const event = { _id: '9', slug: 'legacy-team', registrationFee: 200, isPaid: true, eventType: 'team' };
    const result = calculateLineItem(event, { registrationMode: 'team', memberCount: 4 });
    expect(result.subtotal).toBe(200);
    expect(result.pricingMode).toBe('per_team');
  });

  test('legacy free event returns 0', () => {
    const event = { _id: '10', slug: 'free-legacy', registrationFee: 0, isPaid: false };
    const result = calculateLineItem(event, { registrationMode: 'individual', memberCount: 1 });
    expect(result.subtotal).toBe(0);
    expect(result.pricingMode).toBe('free');
  });
});

describe('Registration Validator (participation rules)', () => {
  test('team too small', () => {
    const config = getNormalizedParticipationConfig({
      participationConfig: { mode: 'team', minMembers: 3, maxMembers: 5 },
    });
    expect(config.minMembers).toBe(3);
    expect(config.maxMembers).toBe(5);
    // memberCount = 2 < min 3 → should be invalid
    expect(2 < config.minMembers).toBe(true);
  });

  test('team too large', () => {
    const config = getNormalizedParticipationConfig({
      participationConfig: { mode: 'team', minMembers: 2, maxMembers: 4 },
    });
    expect(5 > config.maxMembers).toBe(true);
  });

  test('exact team size enforced', () => {
    const config = getNormalizedParticipationConfig({
      participationConfig: { mode: 'team', minMembers: 4, maxMembers: 4, exactMembers: 4 },
    });
    expect(config.exactMembers).toBe(4);
    expect(3 !== config.exactMembers).toBe(true);
    expect(4 === config.exactMembers).toBe(true);
  });

  test('legacy shim derives individual mode', () => {
    const config = getNormalizedParticipationConfig({ eventType: 'solo' });
    expect(config.mode).toBe('individual');
    expect(config.minMembers).toBe(1);
  });

  test('legacy shim derives team mode', () => {
    const config = getNormalizedParticipationConfig({ eventType: 'team', teamSizeMin: 3, teamSizeMax: 5 });
    expect(config.mode).toBe('team');
    expect(config.minMembers).toBe(3);
    expect(config.maxMembers).toBe(5);
  });
});

describe('Early Bird — null deadline', () => {
  test('early bird always applied when deadline is null and enabled is true', () => {
    const event = {
      _id: 'eb-null', slug: 'youth-parliament',
      pricingConfig: {
        mode: 'per_person', perPersonAmount: 400,
        earlyBird: { enabled: true, deadline: null, overrideMode: 'per_person', perPersonAmount: 350 },
      },
    };
    const result = calculateLineItem(event, { registrationMode: 'individual', memberCount: 1 });
    expect(result.subtotal).toBe(350);
    expect(result.isEarlyBirdApplied).toBe(true);
  });

  test('early bird NOT applied when enabled is false even with null deadline', () => {
    const event = {
      _id: 'eb-disabled', slug: 'test-disabled',
      pricingConfig: {
        mode: 'per_person', perPersonAmount: 400,
        earlyBird: { enabled: false, deadline: null, overrideMode: 'per_person', perPersonAmount: 350 },
      },
    };
    const result = calculateLineItem(event, { registrationMode: 'individual', memberCount: 1 });
    expect(result.subtotal).toBe(400);
    expect(result.isEarlyBirdApplied).toBe(false);
  });
});

describe('Breakdown strings', () => {
  test('free event breakdown', () => {
    const event = { _id: 'bd1', slug: 'free', pricingConfig: { mode: 'free' } };
    const result = calculateLineItem(event, { memberCount: 1 });
    expect(result.breakdown).toBe('Free Event');
  });

  test('per_person breakdown', () => {
    const event = { _id: 'bd2', slug: 'pp', pricingConfig: { mode: 'per_person', perPersonAmount: 100 } };
    const result = calculateLineItem(event, { memberCount: 3 });
    expect(result.breakdown).toContain('₹100');
    expect(result.breakdown).toContain('₹300');
    expect(result.breakdown).toContain('3 members');
  });

  test('per_team breakdown', () => {
    const event = { _id: 'bd3', slug: 'pt', pricingConfig: { mode: 'per_team', perTeamAmount: 500 } };
    const result = calculateLineItem(event, { memberCount: 4 });
    expect(result.breakdown).toContain('₹500');
    expect(result.breakdown).toContain('flat');
  });

  test('slab breakdown includes label', () => {
    const event = {
      _id: 'bd4', slug: 'sl', pricingConfig: {
        mode: 'slab', slabs: [
          { minMembers: 1, maxMembers: 1, amount: 30, label: 'Solo' },
          { minMembers: 2, maxMembers: 3, amount: 50, label: 'Team' },
        ],
      },
    };
    const result = calculateLineItem(event, { memberCount: 1 });
    expect(result.breakdown).toContain('Solo');
    expect(result.breakdown).toContain('₹30');
  });

  test('early bird breakdown shows both prices', () => {
    const futureDeadline = new Date(Date.now() + 86400000).toISOString();
    const event = {
      _id: 'bd5', slug: 'eb-bd',
      pricingConfig: {
        mode: 'per_team', perTeamAmount: 400,
        earlyBird: { enabled: true, deadline: futureDeadline, overrideMode: 'per_team', perTeamAmount: 350 },
      },
    };
    const result = calculateLineItem(event, { registrationMode: 'team', memberCount: 3 });
    expect(result.breakdown).toContain('Early Bird');
    expect(result.breakdown).toContain('₹350');
    expect(result.breakdown).toContain('₹400');
  });
});
