const FestivalEdition = require('../models/FestivalEdition');
const Event = require('../models/Event');
const AuditLog = require('../models/AuditLog');
const AppError = require('../middleware/AppError');
const editionConfig = require('../config/editionConfig');
const { evaluateEditionReadiness, isValidTimeZone } = require('./editionReadinessService');
const { clearCommandCentreCache } = require('./commandCentreService');

async function recordEditionAudit({ actor, edition, action, before = null, after = null, details = '' }) {
  if (!actor?._id && !actor?.id) return;
  await AuditLog.create({
    adminId: actor._id || actor.id,
    action,
    targetId: edition._id,
    targetModel: 'FestivalEdition',
    entityType: 'FestivalEdition',
    editionId: edition._id,
    details,
    before,
    after,
  });
}

async function listEditions(viewer = {}, { status, search } = {}) {
  const filter = {};
  if (status && FestivalEdition.STATUSES.includes(String(status).toUpperCase())) {
    filter.status = String(status).toUpperCase();
  }
  if (search && String(search).trim()) {
    const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { slug: rx }, { editionLabel: rx }];
  }

  if (viewer.role === 'coordinator') {
    const assigned = Array.isArray(viewer.assignedEvents) ? viewer.assignedEvents : [];
    if (assigned.length === 0) return [];
    const editionIds = await Event.distinct('editionId', {
      _id: { $in: assigned },
      editionId: { $ne: null },
    });
    if (editionIds.length === 0) return [];
    filter._id = { $in: editionIds };
  }

  const editions = await FestivalEdition.find(filter)
    .sort({ isActiveOperational: -1, createdAt: -1 })
    .lean();

  const eventCounts = await Event.aggregate([
    { $match: { editionId: { $in: editions.map((e) => e._id) } } },
    { $group: { _id: '$editionId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(eventCounts.map((c) => [String(c._id), c.count]));

  return editions.map((ed) => ({
    ...ed,
    operationalEventCount: countMap.get(String(ed._id)) || 0,
    stagedEventCount: Array.isArray(ed.stagedEvents) ? ed.stagedEvents.length : 0,
  }));
}

async function getEditionDetail(editionId, viewer = {}) {
  const edition = await FestivalEdition.findById(editionId).lean();
  if (!edition) {
    throw new AppError('Festival edition not found.', 404);
  }

  if (viewer.role === 'coordinator') {
    const assigned = Array.isArray(viewer.assignedEvents) ? viewer.assignedEvents : [];
    const allowed =
      assigned.length > 0 &&
      (await Event.exists({ _id: { $in: assigned }, editionId: edition._id }));
    if (!allowed) {
      throw new AppError('You do not have permission to view this festival edition.', 403);
    }
  }

  const [operationalEvents, activity, readiness] = await Promise.all([
    Event.find({ editionId: edition._id })
      .select('_id title slug category eventType capacity isPaid registrationFee isRegistrationOpen eventDate')
      .sort({ title: 1 })
      .lean(),
    AuditLog.find({ editionId: edition._id })
      .sort({ createdAt: -1 })
      .limit(25)
      .populate('adminId', 'name email role')
      .lean(),
    evaluateEditionReadiness(edition),
  ]);

  return {
    edition,
    operationalEvents,
    stagedEvents: edition.stagedEvents || [],
    readiness,
    activity,
    publicSyncSupported: editionConfig.publicSyncSupported,
  };
}

async function createEdition(payload, actor) {
  const name = String(payload?.name || '').trim();
  const slug = String(payload?.slug || '')
    .trim()
    .toLowerCase();

  if (!name || !slug) {
    throw new AppError('Edition name and unique slug are required.', 400);
  }

  if (payload.timezone && !isValidTimeZone(payload.timezone)) {
    throw new AppError(`Invalid timezone: ${payload.timezone}`, 400);
  }

  if (payload.festivalStartDate && payload.festivalEndDate) {
    if (new Date(payload.festivalStartDate) > new Date(payload.festivalEndDate)) {
      throw new AppError('Festival start date must be on or before end date.', 400);
    }
  }

  const existing = await FestivalEdition.findOne({ slug }).lean();
  if (existing) {
    throw new AppError(`An edition with slug "${slug}" already exists.`, 409);
  }

  // Always created as DRAFT and non-active
  const edition = await FestivalEdition.create({
    name,
    slug,
    editionLabel: String(payload.editionLabel || '').trim(),
    description: String(payload.description || '').trim(),
    festivalStartDate: payload.festivalStartDate || null,
    festivalEndDate: payload.festivalEndDate || null,
    registrationStartDate: payload.registrationStartDate || null,
    registrationEndDate: payload.registrationEndDate || null,
    timezone: payload.timezone || 'Asia/Kolkata',
    venue: {
      name: payload.venue?.name || 'L. D. College of Engineering',
      city: payload.venue?.city || 'Ahmedabad, Gujarat',
    },
    status: 'DRAFT',
    isActiveOperational: false,
    createdBy: actor._id || actor.id,
    updatedBy: actor._id || actor.id,
  });

  await recordEditionAudit({
    actor,
    edition,
    action: 'EDITION_CREATED',
    after: { name: edition.name, slug: edition.slug, status: edition.status },
    details: `Created draft edition "${edition.name}" (${edition.slug})`,
  });

  return edition.toObject();
}

async function updateEdition(editionId, payload, actor) {
  if (
    payload.status !== undefined ||
    payload.isActiveOperational !== undefined ||
    payload.sourceEditionId !== undefined ||
    payload.cloneIdempotencyKey !== undefined
  ) {
    throw new AppError(
      'Lifecycle status and protected ownership fields cannot be modified via generic update.',
      400
    );
  }

  const edition = await FestivalEdition.findById(editionId);
  if (!edition) {
    throw new AppError('Festival edition not found.', 404);
  }

  if (editionConfig.protectedMutationStatuses.has(edition.status)) {
    throw new AppError('Archived editions cannot be modified.', 403);
  }

  if (payload.timezone && !isValidTimeZone(payload.timezone)) {
    throw new AppError(`Invalid timezone: ${payload.timezone}`, 400);
  }

  const nextStart =
    payload.festivalStartDate !== undefined
      ? payload.festivalStartDate
      : edition.festivalStartDate;
  const nextEnd =
    payload.festivalEndDate !== undefined
      ? payload.festivalEndDate
      : edition.festivalEndDate;
  if (nextStart && nextEnd && new Date(nextStart) > new Date(nextEnd)) {
    throw new AppError('Festival start date must be on or before end date.', 400);
  }

  const before = {
    name: edition.name,
    editionLabel: edition.editionLabel,
    festivalStartDate: edition.festivalStartDate,
    festivalEndDate: edition.festivalEndDate,
    timezone: edition.timezone,
  };

  if (payload.name !== undefined) edition.name = String(payload.name).trim();
  if (payload.editionLabel !== undefined)
    edition.editionLabel = String(payload.editionLabel).trim();
  if (payload.description !== undefined)
    edition.description = String(payload.description).trim();
  if (payload.festivalStartDate !== undefined)
    edition.festivalStartDate = payload.festivalStartDate || null;
  if (payload.festivalEndDate !== undefined)
    edition.festivalEndDate = payload.festivalEndDate || null;
  if (payload.registrationStartDate !== undefined)
    edition.registrationStartDate = payload.registrationStartDate || null;
  if (payload.registrationEndDate !== undefined)
    edition.registrationEndDate = payload.registrationEndDate || null;
  if (payload.timezone !== undefined) edition.timezone = payload.timezone;
  if (payload.venue !== undefined) {
    edition.venue = {
      name: payload.venue?.name ?? edition.venue?.name,
      city: payload.venue?.city ?? edition.venue?.city,
    };
  }
  if (Array.isArray(payload.stagedEvents)) {
    edition.stagedEvents = payload.stagedEvents;
  }

  // Material configuration change increments configVersion and invalidates prior readiness snapshot
  edition.configVersion = (edition.configVersion || 1) + 1;
  edition.readinessSnapshot = {
    evaluatedAt: null,
    configVersion: 0,
    canActivate: false,
    blockersCount: 0,
    warningsCount: 0,
    checks: [],
  };
  edition.updatedBy = actor._id || actor.id;

  await edition.save();
  clearCommandCentreCache();

  await recordEditionAudit({
    actor,
    edition,
    action: 'EDITION_UPDATED',
    before,
    after: {
      name: edition.name,
      editionLabel: edition.editionLabel,
      configVersion: edition.configVersion,
    },
    details: `Updated edition "${edition.name}" (configVersion ${edition.configVersion})`,
  });

  return edition.toObject();
}

async function transitionEditionLifecycle(
  editionId,
  targetStatus,
  { handoverPolicy } = {},
  actor
) {
  const nextStatus = String(targetStatus || '').toUpperCase();
  const edition = await FestivalEdition.findById(editionId);
  if (!edition) {
    throw new AppError('Festival edition not found.', 404);
  }

  const prevStatus = edition.status;
  const allowed = editionConfig.allowedTransitions[prevStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      `Invalid lifecycle transition from ${prevStatus} to ${nextStatus}.`,
      400
    );
  }

  // Revalidate readiness for READY or ACTIVE
  if (nextStatus === 'READY' || nextStatus === 'ACTIVE') {
    const readiness = await evaluateEditionReadiness(edition);
    edition.readinessSnapshot = readiness;
    if (!readiness.canActivate) {
      await edition.save();
      throw new AppError(
        `Edition readiness check failed with ${readiness.blockersCount} blocker(s).`,
        422
      );
    }
  }

  if (nextStatus === 'ACTIVE') {
    const existingActive = await FestivalEdition.findOne({
      isActiveOperational: true,
      _id: { $ne: edition._id },
    }).lean();

    if (existingActive) {
      if (handoverPolicy !== 'close_existing') {
        throw new AppError(
          `Edition "${existingActive.name}" is currently ACTIVE. Confirm explicit handoverPolicy="close_existing" to close it before activating "${edition.name}".`,
          409
        );
      }

      const mongoose = require('mongoose');
      const hello = await mongoose.connection.db.admin().command({ hello: 1 }).catch(() => ({}));
      const supportsTransactions = Boolean(hello?.setName || hello?.msg === 'isdbgrid');
      if (!supportsTransactions) {
        throw new AppError(
          'Atomic multi-edition handover requires a MongoDB replica set transaction. Close the active edition explicitly first before activating the new edition.',
          409
        );
      }

      const session = await mongoose.startSession();
      try {
        let activatedDoc = null;
        await session.withTransaction(async () => {
          const closedOld = await FestivalEdition.findOneAndUpdate(
            { _id: existingActive._id, status: 'ACTIVE', isActiveOperational: true },
            {
              $set: {
                status: 'CLOSED',
                isActiveOperational: false,
                'lifecycleTimestamps.closedAt': new Date(),
                updatedBy: actor._id || actor.id,
              },
            },
            { new: true, session }
          );
          if (!closedOld) {
            throw new AppError('Concurrent lifecycle change detected on active edition.', 409);
          }

          activatedDoc = await FestivalEdition.findOneAndUpdate(
            { _id: edition._id, status: 'READY', isActiveOperational: false },
            {
              $set: {
                status: 'ACTIVE',
                isActiveOperational: true,
                readinessSnapshot: edition.readinessSnapshot,
                'lifecycleTimestamps.activatedAt': new Date(),
                updatedBy: actor._id || actor.id,
              },
            },
            { new: true, session }
          );
          if (!activatedDoc) {
            throw new AppError('Concurrent lifecycle transition detected; edition is no longer READY.', 409);
          }
        });

        clearCommandCentreCache();
        await recordEditionAudit({
          actor,
          edition: activatedDoc,
          action: 'EDITION_ACTIVATED',
          before: { status: prevStatus, isActiveOperational: false },
          after: { status: 'ACTIVE', isActiveOperational: true },
          details: `Atomic handover activated "${activatedDoc.name}" and closed "${existingActive.name}"`,
        });
        return activatedDoc.toObject();
      } finally {
        await session.endSession();
      }
    }

    try {
      const activated = await FestivalEdition.findOneAndUpdate(
        { _id: edition._id, status: 'READY', isActiveOperational: false },
        {
          $set: {
            status: 'ACTIVE',
            isActiveOperational: true,
            readinessSnapshot: edition.readinessSnapshot,
            'lifecycleTimestamps.activatedAt': new Date(),
            updatedBy: actor._id || actor.id,
          },
        },
        { new: true }
      );
      if (!activated) {
        throw new AppError(
          'Concurrent lifecycle transition detected; edition is no longer in READY state.',
          409
        );
      }
      clearCommandCentreCache();
      await recordEditionAudit({
        actor,
        edition: activated,
        action: 'EDITION_ACTIVATED',
        before: { status: prevStatus, isActiveOperational: false },
        after: { status: 'ACTIVE', isActiveOperational: true },
        details: `Activated operational edition "${activated.name}" (publicSyncSupported=${editionConfig.publicSyncSupported})`,
      });
      return activated.toObject();
    } catch (err) {
      if (err.code === 11000) {
        throw new AppError(
          'Another edition is already active. Concurrent activation blocked.',
          409
        );
      }
      throw err;
    }
  }

  // Non-ACTIVE transitions: READY, DRAFT, CLOSED, ARCHIVED
  edition.status = nextStatus;
  if (nextStatus === 'CLOSED' || nextStatus === 'ARCHIVED' || nextStatus === 'DRAFT') {
    edition.isActiveOperational = false;
  }
  if (nextStatus === 'READY') edition.lifecycleTimestamps.readyAt = new Date();
  if (nextStatus === 'CLOSED') edition.lifecycleTimestamps.closedAt = new Date();
  if (nextStatus === 'ARCHIVED') edition.lifecycleTimestamps.archivedAt = new Date();
  edition.updatedBy = actor._id || actor.id;

  await edition.save();
  clearCommandCentreCache();

  await recordEditionAudit({
    actor,
    edition,
    action: `EDITION_${nextStatus}`,
    before: { status: prevStatus },
    after: { status: nextStatus },
    details: `Transitioned edition "${edition.name}" from ${prevStatus} to ${nextStatus}`,
  });

  return edition.toObject();
}

module.exports = {
  listEditions,
  getEditionDetail,
  createEdition,
  updateEdition,
  transitionEditionLifecycle,
};

