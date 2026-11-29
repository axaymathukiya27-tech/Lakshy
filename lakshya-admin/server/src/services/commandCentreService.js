const mongoose = require('mongoose');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Team = require('../models/Team');
const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const AppError = require('../middleware/AppError');
const actionCentreConfig = require('../config/actionCentreConfig');
const { getEventRegistrationMetrics } = require('./analytics/eventRegistrationMetricsService');

const IST_OFFSET_MS = actionCentreConfig.timezoneOffsetMinutes * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const VALID_RANGES = new Set(['7d', '30d', '90d', 'custom']);
const RANGE_DAYS = { '7d': 7, '30d': 30, '90d': 90 };

const responseCache = new Map();

function clearCommandCentreCache() {
  responseCache.clear();
}

function toIstDayString(date) {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIstDayString(dayStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dayStr || '').trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (
    probe.getUTCFullYear() !== y ||
    probe.getUTCMonth() !== m - 1 ||
    probe.getUTCDate() !== d
  ) {
    return null;
  }
  return { y, m, d, dayStr: `${match[1]}-${match[2]}-${match[3]}` };
}

function istDayStartUtc(y, m, d) {
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0) - IST_OFFSET_MS);
}

function istDayEndUtc(y, m, d) {
  return new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999) - IST_OFFSET_MS);
}

function parseDateInputToIstDay(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  const simple = parseIstDayString(trimmed);
  if (simple) return simple;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parseIstDayString(toIstDayString(parsed));
}

function buildIstDaySequence(startDayStr, endDayStr) {
  const start = parseIstDayString(startDayStr);
  const end = parseIstDayString(endDayStr);
  if (!start || !end) return [];
  const days = [];
  let cursor = Date.UTC(start.y, start.m - 1, start.d);
  const endMs = Date.UTC(end.y, end.m - 1, end.d);
  while (cursor <= endMs) {
    const dt = new Date(cursor);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    days.push(`${y}-${m}-${d}`);
    cursor += DAY_MS;
  }
  return days;
}

function resolveDateWindow({ range = '30d', from, to } = {}, now = new Date()) {
  const normalizedRange = String(range || '30d').trim().toLowerCase();
  if (!VALID_RANGES.has(normalizedRange)) {
    throw new AppError('Invalid range parameter. Expected 7d, 30d, 90d, or custom.', 400);
  }

  const hasFrom = from !== undefined && from !== null && String(from).trim() !== '';
  const hasTo = to !== undefined && to !== null && String(to).trim() !== '';

  if (normalizedRange !== 'custom' && (hasFrom || hasTo)) {
    throw new AppError('from and to parameters are only allowed when range is custom.', 400);
  }

  let startDay;
  let endDay;

  if (normalizedRange === 'custom') {
    if (!hasFrom || !hasTo) {
      throw new AppError('Both from and to dates are required for custom range.', 400);
    }
    startDay = parseDateInputToIstDay(String(from));
    endDay = parseDateInputToIstDay(String(to));
    if (!startDay || !endDay) {
      throw new AppError('Invalid from or to date format.', 400);
    }
    const startUtc = istDayStartUtc(startDay.y, startDay.m, startDay.d);
    const endUtc = istDayEndUtc(endDay.y, endDay.m, endDay.d);
    if (startUtc > endUtc) {
      throw new AppError('from date must be on or before to date.', 400);
    }
    const daySpan = Math.round((endUtc.getTime() - startUtc.getTime() + 1) / DAY_MS);
    if (daySpan > actionCentreConfig.maxCustomRangeDays) {
      throw new AppError(
        `Custom date range cannot exceed ${actionCentreConfig.maxCustomRangeDays} days.`,
        400
      );
    }
  } else {
    const daysCount = RANGE_DAYS[normalizedRange];
    const todayIst = parseIstDayString(toIstDayString(now));
    const endMs = Date.UTC(todayIst.y, todayIst.m - 1, todayIst.d);
    const startMs = endMs - (daysCount - 1) * DAY_MS;
    const startDt = new Date(startMs);
    startDay = {
      y: startDt.getUTCFullYear(),
      m: startDt.getUTCMonth() + 1,
      d: startDt.getUTCDate(),
    };
    startDay.dayStr = `${startDay.y}-${String(startDay.m).padStart(2, '0')}-${String(startDay.d).padStart(2, '0')}`;
    endDay = todayIst;
  }

  const startUtc = istDayStartUtc(startDay.y, startDay.m, startDay.d);
  const endUtc = istDayEndUtc(endDay.y, endDay.m, endDay.d);
  const durationMs = endUtc.getTime() - startUtc.getTime() + 1;
  const prevEndUtc = new Date(startUtc.getTime() - 1);
  const prevStartUtc = new Date(startUtc.getTime() - durationMs);

  return {
    range: normalizedRange,
    fromDay: startDay.dayStr,
    toDay: endDay.dayStr,
    startUtc,
    endUtc,
    prevStartUtc,
    prevEndUtc,
    dayKeys: buildIstDaySequence(startDay.dayStr, endDay.dayStr),
  };
}

function computeDelta(current, previous) {
  const cur = Number(current || 0);
  const prev = Number(previous || 0);
  if (prev === 0) {
    return {
      deltaPct: null,
      deltaStatus: cur > 0 ? 'new' : 'flat',
    };
  }
  const pct = Number((((cur - prev) / prev) * 100).toFixed(1));
  return {
    deltaPct: pct,
    deltaStatus: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat',
  };
}

function buildCacheKey(editionId, viewerRole, window, eventId) {
  return `v2-05c:${editionId || 'legacy'}:${viewerRole}:${window.range}:${window.fromDay}:${window.toDay}:${eventId || 'all'}`;
}

function getCached(key) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (responseCache.size >= actionCentreConfig.cache.maxEntries) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) responseCache.delete(oldestKey);
  }
  responseCache.set(key, {
    value,
    expiresAt: Date.now() + actionCentreConfig.cache.ttlMs,
  });
}

async function computePeriodRegistrationsSummary({
  scopedEventIds,
  teamEventIds,
  soloEventIds,
  startUtc,
  endUtc,
}) {
  if (scopedEventIds.length === 0) {
    return {
      totalRegistrations: 0,
      totalParticipants: 0,
      distinctParticipants: 0,
      confirmedRegistrations: 0,
      pendingRegistrations: 0,
    };
  }

  const dateMatch = { $gte: startUtc, $lte: endUtc };
  const [regStats, teamCount] = await Promise.all([
    Registration.aggregate([
      {
        $match: {
          eventId: { $in: scopedEventIds },
          createdAt: dateMatch,
          status: { $ne: 'cancelled' },
        },
      },
      {
        $group: {
          _id: null,
          totalParticipants: { $sum: 1 },
          distinctUsers: { $addToSet: '$userId' },
          confirmedRegistrations: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
          },
          pendingRegistrations: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
          },
          soloUnits: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $in: ['$eventId', soloEventIds] },
                    { $eq: ['$teamId', null] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    teamEventIds.length > 0
      ? Team.countDocuments({
          eventId: { $in: teamEventIds },
          createdAt: dateMatch,
          status: { $ne: 'withdrawn' },
        })
      : Promise.resolve(0),
  ]);

  const row = regStats[0] || {};
  return {
    totalRegistrations: (row.soloUnits || 0) + (teamCount || 0),
    totalParticipants: row.totalParticipants || 0,
    distinctParticipants: Array.isArray(row.distinctUsers) ? row.distinctUsers.length : 0,
    confirmedRegistrations: row.confirmedRegistrations || 0,
    pendingRegistrations: row.pendingRegistrations || 0,
  };
}

async function computeFinancialSummary({
  editionObjectId,
  eventObjectId,
  startUtc,
  endUtc,
  viewerIsSuperadmin,
}) {
  const txDateMatch = { $gte: startUtc, $lte: endUtc };
  const orderDateMatch = { $gte: startUtc, $lte: endUtc };
  const editionScope = editionObjectId ? { editionId: editionObjectId } : {};
  const txEventScope = eventObjectId ? { event_ids: { $in: [eventObjectId] } } : {};
  const orderEventScope = eventObjectId
    ? { 'itemsSnapshot.eventId': eventObjectId }
    : {};

  const [txBuckets, orderBuckets] = await Promise.all([
    Transaction.aggregate([
      {
        $match: {
          created_at: txDateMatch,
          ...editionScope,
          ...txEventScope,
        },
      },
      {
        $group: {
          _id: '$status',
          totalAmount: { $sum: { $ifNull: ['$amount', 0] } },
          count: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          createdAt: orderDateMatch,
          ...editionScope,
          ...orderEventScope,
        },
      },
      {
        $group: {
          _id: '$status',
          totalAmount: { $sum: { $ifNull: ['$totalAmount', 0] } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const txMap = new Map(txBuckets.map((b) => [b._id, b]));
  const orderMap = new Map(orderBuckets.map((b) => [b._id, b]));

  const successTx = txMap.get('SUCCESS') || { totalAmount: 0, count: 0 };
  const failedTx = txMap.get('FAILED') || { totalAmount: 0, count: 0 };

  const pendingStatuses = ['pending', 'payment_initiated', 'fulfilling'];
  let pendingAmount = 0;
  let pendingCount = 0;
  for (const st of pendingStatuses) {
    const bucket = orderMap.get(st);
    if (bucket) {
      pendingAmount += bucket.totalAmount || 0;
      pendingCount += bucket.count || 0;
    }
  }

  const refundedBucket = orderMap.get('refunded') || { totalAmount: 0, count: 0 };
  const grossCapturedRevenue = Number(successTx.totalAmount || 0);
  const refundedAmount = Number(refundedBucket.totalAmount || 0);
  const netRevenue = Math.max(0, grossCapturedRevenue - refundedAmount);

  return {
    currency: 'INR',
    grossCapturedRevenue,
    capturedTransactionCount: successTx.count || 0,
    netRevenue,
    refundedAmount,
    refundedOrdersCount: refundedBucket.count || 0,
    pendingPaymentAmount: pendingAmount,
    pendingPaymentCount: pendingCount,
    failedPaymentCount: viewerIsSuperadmin ? failedTx.count || 0 : null,
    failedPaymentAmount: viewerIsSuperadmin ? Number(failedTx.totalAmount || 0) : null,
    refundTrackingNote:
      'Net revenue subtracts database orders marked refunded; live gateway refund API sync is not connected.',
    revenueScopeNote: eventObjectId
      ? 'Transactions covering multiple events are included when the filtered event is part of the transaction.'
      : null,
  };
}

async function computeDailySeries({
  dayKeys,
  editionObjectId,
  scopedEventIds,
  teamEventIds,
  soloEventIds,
  eventObjectId,
  startUtc,
  endUtc,
}) {
  const istTz = '+05:30';
  const dateMatch = { $gte: startUtc, $lte: endUtc };
  const editionScope = editionObjectId ? { editionId: editionObjectId } : {};
  const txEventScope = eventObjectId ? { event_ids: { $in: [eventObjectId] } } : {};

  const [soloAndParticipantDaily, teamDaily, txDaily] = await Promise.all([
    scopedEventIds.length > 0
      ? Registration.aggregate([
          {
            $match: {
              eventId: { $in: scopedEventIds },
              createdAt: dateMatch,
              status: { $ne: 'cancelled' },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: istTz },
              },
              participants: { $sum: 1 },
              soloRegistrations: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $in: ['$eventId', soloEventIds] },
                        { $eq: ['$teamId', null] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ])
      : Promise.resolve([]),
    teamEventIds.length > 0
      ? Team.aggregate([
          {
            $match: {
              eventId: { $in: teamEventIds },
              createdAt: dateMatch,
              status: { $ne: 'withdrawn' },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: istTz },
              },
              teamRegistrations: { $sum: 1 },
            },
          },
        ])
      : Promise.resolve([]),
    Transaction.aggregate([
      {
        $match: {
          status: 'SUCCESS',
          created_at: dateMatch,
          ...editionScope,
          ...txEventScope,
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$created_at', timezone: istTz },
          },
          revenue: { $sum: { $ifNull: ['$amount', 0] } },
        },
      },
    ]),
  ]);

  const regMap = new Map(soloAndParticipantDaily.map((d) => [d._id, d]));
  const teamMap = new Map(teamDaily.map((d) => [d._id, d.teamRegistrations || 0]));
  const revMap = new Map(txDaily.map((d) => [d._id, Number(d.revenue || 0)]));

  return dayKeys.map((date) => {
    const regBucket = regMap.get(date);
    const soloCount = regBucket?.soloRegistrations || 0;
    const teamCount = teamMap.get(date) || 0;
    return {
      date,
      registrations: soloCount + teamCount,
      participants: regBucket?.participants || 0,
      revenue: revMap.get(date) || 0,
    };
  });
}

async function computeActionCentreAlerts({
  events,
  allTimeMetricMap,
  viewerIsSuperadmin,
  editionObjectId = null,
  editionStatus = null,
  now = new Date(),
}) {
  const alerts = [];
  const { capacity, deadlines } = actionCentreConfig;
  const nowMs = now.getTime();
  const closingSoonMs = deadlines.closingSoonHours * 60 * 60 * 1000;
  const upcomingMs = deadlines.upcomingEventHours * 60 * 60 * 1000;
  const skipLiveOperational = editionStatus === 'DRAFT' || editionStatus === 'ARCHIVED';

  // Collect all coordinator IDs referenced on open events to verify active coordinators in 1 query.
  const openEvents = events.filter((ev) => ev.isRegistrationOpen);
  const coordIds = [];
  for (const ev of openEvents) {
    if (Array.isArray(ev.coordinators)) {
      for (const cid of ev.coordinators) coordIds.push(cid);
    }
  }
  const activeCoordIds = new Set();
  if (coordIds.length > 0) {
    const activeCoords = await User.find({
      _id: { $in: coordIds },
      isActive: true,
    })
      .select('_id')
      .lean();
    for (const u of activeCoords) activeCoordIds.add(String(u._id));
  }

  for (const ev of events) {
    const eventIdStr = String(ev._id);
    const title = ev.title || 'Unnamed Event';
    const metric = allTimeMetricMap.get(eventIdStr);
    const filled = metric ? metric.totalRegistrations : 0;
    const cap = Number(ev.capacity || 0);

    if (cap > 0) {
      const pct = Number(((filled / cap) * 100).toFixed(1));
      if (pct > capacity.overPct) {
        alerts.push({
          id: `cap-over-${eventIdStr}`,
          severity: 'critical',
          category: 'capacity',
          title: `${title} is over capacity (${pct}%)`,
          detail: `${filled} of ${cap} ${ev.eventType === 'team' ? 'teams' : 'spots'} filled.`,
          eventId: eventIdStr,
          eventTitle: title,
          actionLabel: 'Manage Event',
          actionPath: `/events/${eventIdStr}/edit`,
        });
      } else if (pct >= capacity.criticalPct) {
        alerts.push({
          id: `cap-critical-${eventIdStr}`,
          severity: 'high',
          category: 'capacity',
          title: `${title} at critical capacity (${pct}%)`,
          detail: `${filled} of ${cap} ${ev.eventType === 'team' ? 'teams' : 'spots'} filled.`,
          eventId: eventIdStr,
          eventTitle: title,
          actionLabel: 'Review Capacity',
          actionPath: `/events/${eventIdStr}/edit`,
        });
      } else if (pct >= capacity.nearPct) {
        alerts.push({
          id: `cap-near-${eventIdStr}`,
          severity: 'warning',
          category: 'capacity',
          title: `${title} nearing capacity (${pct}%)`,
          detail: `${filled} of ${cap} ${ev.eventType === 'team' ? 'teams' : 'spots'} filled.`,
          eventId: eventIdStr,
          eventTitle: title,
          actionLabel: 'Inspect Event',
          actionPath: `/events/${eventIdStr}/edit`,
        });
      }
    }

    if (!skipLiveOperational && ev.isRegistrationOpen && ev.registrationDeadline) {
      const deadlineMs = new Date(ev.registrationDeadline).getTime();
      const diffMs = deadlineMs - nowMs;
      if (diffMs > 0 && diffMs <= closingSoonMs) {
        const hoursLeft = Math.max(1, Math.round(diffMs / (60 * 60 * 1000)));
        alerts.push({
          id: `deadline-${eventIdStr}`,
          severity: 'high',
          category: 'deadline',
          title: `${title} registration closes in ~${hoursLeft}h`,
          detail: `Deadline: ${new Date(deadlineMs).toISOString()}`,
          eventId: eventIdStr,
          eventTitle: title,
          actionLabel: 'Check Registrations',
          actionPath: `/registrations`,
        });
      }
    }

    if (!skipLiveOperational && ev.eventDate) {
      const eventMs = new Date(ev.eventDate).getTime();
      const diffMs = eventMs - nowMs;
      if (diffMs > 0 && diffMs <= upcomingMs) {
        const hoursLeft = Math.max(1, Math.round(diffMs / (60 * 60 * 1000)));
        alerts.push({
          id: `upcoming-${eventIdStr}`,
          severity: 'info',
          category: 'schedule',
          title: `${title} starts in ~${hoursLeft}h`,
          detail: ev.venue ? `Venue: ${ev.venue}` : 'Check event readiness.',
          eventId: eventIdStr,
          eventTitle: title,
          actionLabel: 'View Event',
          actionPath: `/events/${eventIdStr}/edit`,
        });
      }
    }

    if (!skipLiveOperational && ev.isRegistrationOpen) {
      const assigned = Array.isArray(ev.coordinators) ? ev.coordinators : [];
      const hasActiveCoord = assigned.some((cid) => activeCoordIds.has(String(cid)));
      if (!hasActiveCoord) {
        alerts.push({
          id: `coord-missing-${eventIdStr}`,
          severity: 'high',
          category: 'staffing',
          title: `${title} has no active coordinator`,
          detail: 'Registration is open without an active assigned coordinator.',
          eventId: eventIdStr,
          eventTitle: title,
          actionLabel: 'Assign Coordinator',
          actionPath: '/coordinators',
        });
      }
    }
  }

  if (viewerIsSuperadmin) {
    const scopedEventIds = events.map((e) => e._id);
    const brokenOrders = await Order.find({
      status: 'success',
      ...(editionObjectId ? { editionId: editionObjectId } : {}),
      ...(scopedEventIds.length === 1
        ? { 'itemsSnapshot.eventId': scopedEventIds[0] }
        : {}),
      $or: [
        { registrationIds: { $exists: false } },
        { registrationIds: { $size: 0 } },
      ],
    })
      .select('_id orderId totalAmount createdAt')
      .limit(10)
      .lean();

    for (const ord of brokenOrders) {
      alerts.push({
        id: `pay-inconsistency-${String(ord._id)}`,
        severity: 'critical',
        category: 'payments',
        title: `Paid order ${ord.orderId || String(ord._id)} missing registrations`,
        detail: `Verified order (INR ${ord.totalAmount || 0}) has no linked registration records.`,
        eventId: null,
        eventTitle: null,
        actionLabel: 'Inspect Order',
        actionPath: '/orders',
      });
    }
  }

  const severityOrder = { critical: 0, high: 1, warning: 2, info: 3 };
  alerts.sort((a, b) => {
    const sDiff = (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9);
    if (sDiff !== 0) return sDiff;
    return String(a.id).localeCompare(String(b.id));
  });

  return alerts;
}

async function getCommandCentreSummary(
  { range, from, to, eventId } = {},
  viewer = {},
  editionContext = null
) {
  const now = new Date();
  const viewerRole = viewer.role || 'admin';
  const viewerIsSuperadmin = viewerRole === 'superadmin';
  const window = resolveDateWindow({ range, from, to }, now);
  const edition = editionContext?.edition || null;
  const editionObjectId = edition ? edition._id : null;

  let eventObjectId = null;
  if (eventId !== undefined && eventId !== null && String(eventId).trim() !== '') {
    const rawId = String(eventId).trim();
    if (!mongoose.Types.ObjectId.isValid(rawId)) {
      throw new AppError('Invalid eventId parameter.', 400);
    }
    eventObjectId = new mongoose.Types.ObjectId(rawId);
  }

  const cacheKey = buildCacheKey(
    editionObjectId ? String(editionObjectId) : null,
    viewerRole,
    window,
    eventObjectId ? String(eventObjectId) : null
  );
  const cached = getCached(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const allEventsForDropdown = await Event.find(
    editionObjectId ? { editionId: editionObjectId } : {}
  )
    .select('_id title eventType category capacity isPaid registrationFee isRegistrationOpen registrationDeadline eventDate venue coordinators')
    .sort({ title: 1 })
    .lean();

  let scopedEvents = allEventsForDropdown;
  if (eventObjectId) {
    scopedEvents = allEventsForDropdown.filter((e) => String(e._id) === String(eventObjectId));
    if (scopedEvents.length === 0) {
      throw new AppError('Event not found.', 404);
    }
  }

  const scopedEventIds = scopedEvents.map((e) => e._id);
  const teamEventIds = scopedEvents.filter((e) => e.eventType === 'team').map((e) => e._id);
  const soloEventIds = scopedEvents.filter((e) => e.eventType !== 'team').map((e) => e._id);
  const freeEventIds = scopedEvents
    .filter((e) => e.isPaid === false || Number(e.registrationFee || 0) === 0)
    .map((e) => e._id);

  const [
    periodSummary,
    prevPeriodSummary,
    financial,
    prevSuccessTx,
    allTimeMetricsResult,
    periodMetricsResult,
    freeRegistrationsCount,
    dailySeries,
    recentRegistrationsRaw,
  ] = await Promise.all([
    computePeriodRegistrationsSummary({
      scopedEventIds,
      teamEventIds,
      soloEventIds,
      startUtc: window.startUtc,
      endUtc: window.endUtc,
    }),
    computePeriodRegistrationsSummary({
      scopedEventIds,
      teamEventIds,
      soloEventIds,
      startUtc: window.prevStartUtc,
      endUtc: window.prevEndUtc,
    }),
    computeFinancialSummary({
      editionObjectId,
      eventObjectId,
      startUtc: window.startUtc,
      endUtc: window.endUtc,
      viewerIsSuperadmin,
    }),
    Transaction.aggregate([
      {
        $match: {
          status: 'SUCCESS',
          created_at: { $gte: window.prevStartUtc, $lte: window.prevEndUtc },
          ...(editionObjectId ? { editionId: editionObjectId } : {}),
          ...(eventObjectId ? { event_ids: { $in: [eventObjectId] } } : {}),
        },
      },
      { $group: { _id: null, total: { $sum: { $ifNull: ['$amount', 0] } } } },
    ]),
    getEventRegistrationMetrics({
      eventId: eventObjectId ? String(eventObjectId) : undefined,
      viewerRole,
      includePaidParticipants: false,
      includePaymentFailures: false,
    }),
    getEventRegistrationMetrics({
      eventId: eventObjectId ? String(eventObjectId) : undefined,
      dateFrom: window.startUtc,
      dateTo: window.endUtc,
      viewerRole,
      includePaidParticipants: false,
      includePaymentFailures: false,
    }),
    freeEventIds.length > 0
      ? Registration.countDocuments({
          eventId: { $in: freeEventIds },
          createdAt: { $gte: window.startUtc, $lte: window.endUtc },
          status: { $ne: 'cancelled' },
        })
      : Promise.resolve(0),
    computeDailySeries({
      dayKeys: window.dayKeys,
      editionObjectId,
      scopedEventIds,
      teamEventIds,
      soloEventIds,
      eventObjectId,
      startUtc: window.startUtc,
      endUtc: window.endUtc,
    }),
    scopedEventIds.length > 0
      ? Registration.find({ eventId: { $in: scopedEventIds } })
          .sort({ createdAt: -1, _id: -1 })
          .limit(actionCentreConfig.recentRegistrationsLimit)
          .populate('userId', 'name college')
          .populate('eventId', 'title eventType')
          .populate('teamId', 'teamName')
          .populate('orderId', 'status totalAmount isFreeOrder')
          .lean()
      : Promise.resolve([]),
  ]);

  const allTimeMetrics = allTimeMetricsResult?.events || [];
  const periodMetrics = periodMetricsResult?.events || [];
  const allTimeMetricMap = new Map(allTimeMetrics.map((m) => [String(m.eventId), m]));
  const periodMetricMap = new Map(periodMetrics.map((m) => [String(m.eventId), m]));

  const prevRevenueTotal = Number(prevSuccessTx[0]?.total || 0);
  const regDelta = computeDelta(
    periodSummary.totalRegistrations,
    prevPeriodSummary.totalRegistrations
  );
  const revDelta = computeDelta(financial.grossCapturedRevenue, prevRevenueTotal);

  const eventPerformance = scopedEvents.map((ev) => {
    const idStr = String(ev._id);
    const allTime = allTimeMetricMap.get(idStr);
    const period = periodMetricMap.get(idStr);
    const allTimeRegistrations = allTime ? allTime.totalRegistrations : 0;
    const allTimeParticipants = allTime ? allTime.totalParticipants : 0;
    const periodRegistrations = period ? period.totalRegistrations : 0;
    const capacity = Number(ev.capacity || 0);
    const capacityPercent =
      capacity > 0 ? Number(((allTimeRegistrations / capacity) * 100).toFixed(1)) : null;

    return {
      eventId: idStr,
      title: ev.title || 'Unnamed Event',
      category: ev.category || 'general',
      eventType: ev.eventType || 'solo',
      isPaid: ev.isPaid !== false && Number(ev.registrationFee || 0) > 0,
      isRegistrationOpen: Boolean(ev.isRegistrationOpen),
      capacity,
      allTimeRegistrations,
      allTimeParticipants,
      periodRegistrations,
      capacityPercent,
      isOverCapacity: capacity > 0 && allTimeRegistrations > capacity,
    };
  });

  const scopedEventIdSet = new Set(allEventsForDropdown.map((e) => String(e._id)));
  const allTimeTotalRegistrations = allTimeMetrics
    .filter((m) => !editionObjectId || scopedEventIdSet.has(String(m.eventId)))
    .reduce((sum, m) => sum + (m.totalRegistrations || 0), 0);

  const openEventsCount = allEventsForDropdown.filter((e) => e.isRegistrationOpen).length;
  const totalEventsCount = allEventsForDropdown.length;

  let peakDay = null;
  for (const d of dailySeries) {
    if (!peakDay || d.registrations > peakDay.registrations) {
      peakDay = d;
    }
  }
  const averagePerDay =
    dailySeries.length > 0
      ? Number((periodSummary.totalRegistrations / dailySeries.length).toFixed(1))
      : 0;

  const recentRegistrations = recentRegistrationsRaw.map((reg) => ({
    id: String(reg._id),
    participantName: reg.userId?.name || 'Participant',
    college: reg.userId?.college || null,
    eventId: reg.eventId?._id ? String(reg.eventId._id) : null,
    eventTitle: reg.eventId?.title || 'Unknown Event',
    eventType: reg.eventId?.eventType || reg.registrationMode || 'solo',
    registrationMode: reg.registrationMode || 'individual',
    teamName: reg.teamId?.teamName || null,
    status: reg.status || 'pending',
    paymentStatus: reg.orderId?.isFreeOrder
      ? 'free'
      : reg.orderId?.status || 'unknown',
    createdAt: reg.createdAt,
  }));

  const alerts = await computeActionCentreAlerts({
    events: scopedEvents,
    allTimeMetricMap,
    viewerIsSuperadmin,
    editionObjectId,
    editionStatus: edition ? edition.status : null,
    now,
  });

  const payload = {
    generatedAt: now.toISOString(),
    cached: false,
    editionContext: edition
      ? {
          id: String(edition._id),
          name: edition.name,
          slug: edition.slug,
          editionLabel: edition.editionLabel || '',
          status: edition.status,
          isActiveOperational: Boolean(edition.isActiveOperational),
        }
      : null,
    filters: {
      range: window.range,
      from: window.fromDay,
      to: window.toDay,
      timezone: edition?.timezone || actionCentreConfig.timezone,
      eventId: eventObjectId ? String(eventObjectId) : null,
      editionId: editionObjectId ? String(editionObjectId) : null,
    },
    eventsFilterOptions: allEventsForDropdown.map((e) => ({
      eventId: String(e._id),
      title: e.title || 'Unnamed Event',
      eventType: e.eventType || 'solo',
    })),
    festivalOverview: {
      title: edition ? edition.name : 'Lakshya 2026',
      editionLabel: edition?.editionLabel || '',
      editionStatus: edition?.status || null,
      isActiveOperational: edition ? Boolean(edition.isActiveOperational) : null,
      institution: edition?.venue?.name || 'L. D. College of Engineering',
      location: edition?.venue?.city || 'Ahmedabad, Gujarat',
      timezone: edition?.timezone || actionCentreConfig.timezone,
      stagedEventsCount: Array.isArray(edition?.stagedEvents) ? edition.stagedEvents.length : 0,
      totalEvents: totalEventsCount,
      openRegistrationEvents: openEventsCount,
      closedRegistrationEvents: Math.max(0, totalEventsCount - openEventsCount),
      allTimeRegistrations: allTimeTotalRegistrations,
    },
    kpis: {
      totalRegistrations: periodSummary.totalRegistrations,
      totalParticipants: periodSummary.totalParticipants,
      distinctParticipants: periodSummary.distinctParticipants,
      confirmedRegistrations: periodSummary.confirmedRegistrations,
      pendingRegistrations: periodSummary.pendingRegistrations,
      freeRegistrations: freeRegistrationsCount,
      registrationsDeltaPct: regDelta.deltaPct,
      registrationsDeltaStatus: regDelta.deltaStatus,
      grossCapturedRevenue: financial.grossCapturedRevenue,
      revenueDeltaPct: revDelta.deltaPct,
      revenueDeltaStatus: revDelta.deltaStatus,
    },
    registrationIntelligence: {
      series: dailySeries,
      peakDay,
      averagePerDay,
      totalRegistrations: periodSummary.totalRegistrations,
      deltaPct: regDelta.deltaPct,
      deltaStatus: regDelta.deltaStatus,
    },
    revenueOverview: financial,
    eventPerformance,
    websiteStatus: {
      publicWebsiteUrl: process.env.PUBLIC_WEBSITE_URL || 'https://lakshya.ldce.ac.in',
      previewImage: '/assets/ldce1.jpg',
      registrationAvailability: openEventsCount > 0 ? 'open' : 'closed',
      openEventsCount,
      closedEventsCount: Math.max(0, totalEventsCount - openEventsCount),
      totalEventsCount,
      healthStatus: 'Not monitored',
    },
    recentRegistrations,
    actionCentre: {
      thresholds: {
        nearCapacityPct: actionCentreConfig.capacity.nearPct,
        criticalCapacityPct: actionCentreConfig.capacity.criticalPct,
        overCapacityPct: actionCentreConfig.capacity.overPct,
        closingSoonHours: actionCentreConfig.deadlines.closingSoonHours,
        upcomingEventHours: actionCentreConfig.deadlines.upcomingEventHours,
      },
      totalAlerts: alerts.length,
      countsBySeverity: {
        critical: alerts.filter((a) => a.severity === 'critical').length,
        high: alerts.filter((a) => a.severity === 'high').length,
        warning: alerts.filter((a) => a.severity === 'warning').length,
        info: alerts.filter((a) => a.severity === 'info').length,
      },
      alerts,
    },
  };

  setCached(cacheKey, payload);
  return payload;
}

module.exports = {
  getCommandCentreSummary,
  clearCommandCentreCache,
  resolveDateWindow,
  computeDelta,
};
