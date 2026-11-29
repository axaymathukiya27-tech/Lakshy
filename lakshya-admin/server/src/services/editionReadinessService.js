const Event = require('../models/Event');
const User = require('../models/User');
const editionConfig = require('../config/editionConfig');

function isValidTimeZone(tz) {
  if (!tz || typeof tz !== 'string') return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

async function evaluateEditionReadiness(edition) {
  const evaluatedAt = new Date();
  const checks = [];
  const editionIdStr = String(edition._id);

  // 1. Identity
  const hasIdentity = Boolean(edition.name && edition.slug);
  checks.push({
    id: 'identity.metadata',
    category: 'Festival Identity',
    status: hasIdentity ? 'passed' : 'failed',
    severity: 'blocker',
    message: hasIdentity
      ? `Edition "${edition.name}" (${edition.slug}) is properly identified.`
      : 'Edition name and unique slug are required.',
    entityRef: editionIdStr,
    resolutionPath: `/festival-editions`,
    evaluatedAt,
  });

  // 2. Festival dates
  const hasStart = Boolean(edition.festivalStartDate);
  const hasEnd = Boolean(edition.festivalEndDate);
  const validRange =
    hasStart &&
    hasEnd &&
    new Date(edition.festivalStartDate).getTime() <=
      new Date(edition.festivalEndDate).getTime();
  checks.push({
    id: 'dates.festival_window',
    category: 'Date Configuration',
    status: validRange ? 'passed' : 'failed',
    severity: 'blocker',
    message: validRange
      ? 'Festival start and end dates are valid.'
      : 'Valid festival start and end dates (start <= end) are required.',
    entityRef: editionIdStr,
    resolutionPath: `/festival-editions`,
    evaluatedAt,
  });

  // 3. Registration dates (if configured)
  if (edition.registrationStartDate || edition.registrationEndDate) {
    const validRegDates =
      edition.registrationStartDate &&
      edition.registrationEndDate &&
      new Date(edition.registrationStartDate).getTime() <=
        new Date(edition.registrationEndDate).getTime();
    checks.push({
      id: 'dates.registration_window',
      category: 'Date Configuration',
      status: validRegDates ? 'passed' : 'failed',
      severity: 'blocker',
      message: validRegDates
        ? 'Global registration window is valid.'
        : 'Registration start and end dates must both be set with start <= end.',
      entityRef: editionIdStr,
      resolutionPath: `/festival-editions`,
      evaluatedAt,
    });
  } else {
    checks.push({
      id: 'dates.registration_window',
      category: 'Date Configuration',
      status: 'not_applicable',
      severity: 'info',
      message: 'No global registration window override configured (event-level deadlines apply).',
      entityRef: editionIdStr,
      resolutionPath: null,
      evaluatedAt,
    });
  }

  // 4. Timezone
  const tzOk = isValidTimeZone(edition.timezone || 'Asia/Kolkata');
  checks.push({
    id: 'timezone.valid',
    category: 'Date Configuration',
    status: tzOk ? 'passed' : 'failed',
    severity: 'blocker',
    message: tzOk
      ? `Timezone "${edition.timezone || 'Asia/Kolkata'}" is valid.`
      : `Invalid IANA timezone "${edition.timezone}".`,
    entityRef: editionIdStr,
    resolutionPath: `/festival-editions`,
    evaluatedAt,
  });

  // 5. Venue
  const hasVenue = Boolean(edition.venue?.name && edition.venue.name.trim());
  checks.push({
    id: 'venue.configured',
    category: 'Venue Configuration',
    status: hasVenue ? 'passed' : 'warning',
    severity: 'warning',
    message: hasVenue
      ? `Venue configured: ${edition.venue.name}.`
      : 'Primary venue name is not configured.',
    entityRef: editionIdStr,
    resolutionPath: `/festival-editions`,
    evaluatedAt,
  });

  // 6. Events & ownership
  const operationalEvents = await Event.find({ editionId: edition._id })
    .select('_id title isPaid registrationFee isRegistrationOpen coordinators')
    .lean();
  const stagedEvents = Array.isArray(edition.stagedEvents) ? edition.stagedEvents : [];
  const totalConfiguredEvents = operationalEvents.length + stagedEvents.length;

  checks.push({
    id: 'events.configured',
    category: 'Event Ownership',
    status: totalConfiguredEvents > 0 ? 'passed' : 'failed',
    severity: 'blocker',
    message:
      totalConfiguredEvents > 0
        ? `${operationalEvents.length} operational and ${stagedEvents.length} staged events configured.`
        : 'At least one operational or staged event is required before marking Ready or Activating.',
    entityRef: editionIdStr,
    resolutionPath: `/events`,
    evaluatedAt,
  });

  // 7. Pricing configuration
  const unreviewedStaged = stagedEvents.filter((e) => e.isPaid && !e.pricingReviewed);
  const invalidPaidOps = operationalEvents.filter(
    (e) => e.isPaid && Number(e.registrationFee || 0) <= 0
  );
  const pricingOk = unreviewedStaged.length === 0 && invalidPaidOps.length === 0;
  checks.push({
    id: 'events.pricing_reviewed',
    category: 'Pricing Configuration',
    status: pricingOk ? 'passed' : 'warning',
    severity: 'warning',
    message: pricingOk
      ? 'All paid event fee configurations are valid/reviewed.'
      : `${invalidPaidOps.length} operational paid events have zero fee; ${unreviewedStaged.length} staged paid events await pricing review.`,
    entityRef: editionIdStr,
    resolutionPath: `/events`,
    evaluatedAt,
  });

  // 8. Coordinator readiness (for operational open events)
  const openEvents = operationalEvents.filter((e) => e.isRegistrationOpen);
  let missingCoordCount = 0;
  if (openEvents.length > 0) {
    const coordIds = openEvents.flatMap((e) => e.coordinators || []);
    const activeCoords =
      coordIds.length > 0
        ? await User.find({ _id: { $in: coordIds }, isActive: true }).select('_id').lean()
        : [];
    const activeSet = new Set(activeCoords.map((u) => String(u._id)));
    missingCoordCount = openEvents.filter(
      (e) => !(e.coordinators || []).some((cid) => activeSet.has(String(cid)))
    ).length;
  }
  checks.push({
    id: 'coordinators.assigned',
    category: 'Coordinator Readiness',
    status:
      openEvents.length === 0
        ? 'not_applicable'
        : missingCoordCount === 0
        ? 'passed'
        : 'warning',
    severity: 'warning',
    message:
      openEvents.length === 0
        ? 'No open operational events to verify coordinator assignments.'
        : missingCoordCount === 0
        ? 'All open events have at least one active coordinator.'
        : `${missingCoordCount} open event(s) have no active coordinator assigned.`,
    entityRef: editionIdStr,
    resolutionPath: `/coordinators`,
    evaluatedAt,
  });

  // 9. Public application compatibility (explicitly unsupported / deferred)
  checks.push({
    id: 'public.compatibility',
    category: 'Public Application Compatibility',
    status: editionConfig.publicSyncSupported ? 'passed' : 'unsupported',
    severity: 'info',
    message: editionConfig.publicSyncSupported
      ? 'Public application active-edition synchronization is enabled.'
      : 'Public website integration is deferred (read-only). Administrative activation does not switch live public traffic.',
    entityRef: editionIdStr,
    resolutionPath: null,
    evaluatedAt,
  });

  const blockersCount = checks.filter(
    (c) => c.severity === 'blocker' && c.status === 'failed'
  ).length;
  const warningsCount = checks.filter((c) => c.status === 'warning').length;

  return {
    evaluatedAt,
    configVersion: edition.configVersion || 1,
    canActivate: blockersCount === 0,
    blockersCount,
    warningsCount,
    checks,
  };
}

module.exports = {
  evaluateEditionReadiness,
  isValidTimeZone,
};

