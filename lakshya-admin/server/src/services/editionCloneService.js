const crypto = require('crypto');
const FestivalEdition = require('../models/FestivalEdition');
const Event = require('../models/Event');
const EventField = require('../models/EventField');
const AuditLog = require('../models/AuditLog');
const AppError = require('../middleware/AppError');
const editionConfig = require('../config/editionConfig');

const EXCLUDED_CATEGORIES = [
  'users_and_accounts',
  'participants',
  'registrations',
  'teams_and_memberships',
  'orders_and_payments',
  'transactions_and_refunds',
  'tickets_and_qr_codes',
  'attendance_logs',
  'issued_certificates',
  'historical_audit_logs',
  'coordinator_assignments',
];

function computePreviewHash({ sourceEditionId, sourceConfigVersion, categories, eventIds }) {
  return crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        sourceEditionId: String(sourceEditionId),
        sourceConfigVersion: Number(sourceConfigVersion || 1),
        categories: [...categories].sort(),
        eventIds: [...eventIds].map(String).sort(),
      })
    )
    .digest('hex')
    .slice(0, 16);
}

async function buildClonePlan(sourceEditionId, payload = {}) {
  const source = await FestivalEdition.findById(sourceEditionId).lean();
  if (!source) {
    throw new AppError('Source festival edition not found.', 404);
  }

  const categories = Array.isArray(payload.categories)
    ? payload.categories.filter(Boolean)
    : [];
  if (categories.length === 0) {
    throw new AppError('Select at least one configuration category to clone.', 400);
  }

  const targetName = String(payload.name || '').trim();
  const targetSlug = String(payload.slug || '')
    .trim()
    .toLowerCase();
  if (!targetName || !targetSlug) {
    throw new AppError('Target edition name and unique slug are required.', 400);
  }

  if (payload.festivalStartDate && payload.festivalEndDate) {
    if (new Date(payload.festivalStartDate) > new Date(payload.festivalEndDate)) {
      throw new AppError('Target festival start date must be on or before end date.', 400);
    }
  }

  const slugConflict = await FestivalEdition.findOne({ slug: targetSlug }).lean();
  const warnings = [];
  if (!payload.festivalStartDate || !payload.festivalEndDate) {
    warnings.push('Target festival dates are not set; cloned edition will require dates before Ready/Activation.');
  }

  let proposedEvents = [];
  if (categories.includes('events')) {
    const opEvents = await Event.find({ editionId: source._id }).sort({ title: 1 }).lean();
    const fieldDocs =
      opEvents.length > 0
        ? await EventField.find({ eventId: { $in: opEvents.map((e) => e._id) } }).lean()
        : [];
    const fieldMap = new Map(fieldDocs.map((f) => [String(f.eventId), f.fields || []]));

    if (opEvents.length > 0) {
      proposedEvents = opEvents.map((ev) => ({
        sourceEventId: ev._id,
        title: ev.title,
        slug: `${targetSlug}-${ev.slug}`,
        description: ev.description || '',
        category: ev.category || 'general',
        eventType: ev.eventType || 'solo',
        capacity: Number(ev.capacity || 100),
        registrationFee: categories.includes('fees') ? Number(ev.registrationFee || 0) : 0,
        isPaid: categories.includes('fees') ? Boolean(ev.isPaid) : false,
        teamSizeMin: Number(ev.teamSizeMin || 1),
        teamSizeMax: Number(ev.teamSizeMax || 1),
        venue: ev.venue || '',
        eventDate: null,
        registrationDeadline: null,
        pricingReviewed: false,
        extraFields: categories.includes('registration_forms')
          ? fieldMap.get(String(ev._id)) || []
          : [],
      }));
    } else if (Array.isArray(source.stagedEvents) && source.stagedEvents.length > 0) {
      proposedEvents = source.stagedEvents.map((ev) => ({
        sourceEventId: ev.sourceEventId || ev._id,
        title: ev.title,
        slug: `${targetSlug}-${ev.slug}`,
        description: ev.description || '',
        category: ev.category || 'general',
        eventType: ev.eventType || 'solo',
        capacity: Number(ev.capacity || 100),
        registrationFee: categories.includes('fees') ? Number(ev.registrationFee || 0) : 0,
        isPaid: categories.includes('fees') ? Boolean(ev.isPaid) : false,
        teamSizeMin: Number(ev.teamSizeMin || 1),
        teamSizeMax: Number(ev.teamSizeMax || 1),
        venue: ev.venue || '',
        eventDate: null,
        registrationDeadline: null,
        pricingReviewed: false,
        extraFields: categories.includes('registration_forms') ? ev.extraFields || [] : [],
      }));
    }
  }

  if (proposedEvents.some((e) => e.isPaid)) {
    warnings.push('Copied fee configurations are marked pricingReviewed=false and require admin review.');
  }
  if (proposedEvents.length > 0) {
    warnings.push('Event dates and registration deadlines are cleared on cloned drafts and must be scheduled.');
  }

  const previewHash = computePreviewHash({
    sourceEditionId: source._id,
    sourceConfigVersion: source.configVersion || 1,
    categories,
    eventIds: proposedEvents.map((e) => e.sourceEventId || e.slug),
  });

  return {
    sourceEdition: {
      id: String(source._id),
      name: source.name,
      slug: source.slug,
      status: source.status,
      configVersion: source.configVersion || 1,
    },
    target: {
      name: targetName,
      slug: targetSlug,
      editionLabel: String(payload.editionLabel || '').trim(),
      festivalStartDate: payload.festivalStartDate || null,
      festivalEndDate: payload.festivalEndDate || null,
      venue: {
        name: payload.venue?.name || source.venue?.name || 'L. D. College of Engineering',
        city: payload.venue?.city || source.venue?.city || 'Ahmedabad, Gujarat',
      },
      branding: categories.includes('branding')
        ? source.branding || { primaryTheme: 'titanium-ice', bannerImage: '/assets/ldce1.jpg' }
        : { primaryTheme: 'titanium-ice', bannerImage: '/assets/ldce1.jpg' },
    },
    selectedCategories: categories,
    excludedOperationalRecords: EXCLUDED_CATEGORIES,
    proposedStagedEvents: proposedEvents,
    identifierConflicts: slugConflict
      ? [`Target edition slug "${targetSlug}" already exists.`]
      : [],
    warnings,
    publicCompatibilityRestriction: editionConfig.publicSyncSupported
      ? null
      : 'Cloned draft events are stored in isolated stagedEvents so legacy public queries never expose draft data.',
    previewHash,
    canExecute: !slugConflict,
  };
}

async function previewEditionClone(sourceEditionId, payload) {
  return buildClonePlan(sourceEditionId, payload);
}

async function executeEditionClone(sourceEditionId, payload, actor) {
  const idempotencyKey = payload?.idempotencyKey
    ? String(payload.idempotencyKey).trim()
    : null;

  if (idempotencyKey) {
    const existingByKey = await FestivalEdition.findOne({
      cloneIdempotencyKey: idempotencyKey,
    }).lean();
    if (existingByKey) {
      return { edition: existingByKey, deduplicated: true };
    }
  }

  const plan = await buildClonePlan(sourceEditionId, payload);
  if (plan.identifierConflicts.length > 0) {
    throw new AppError(plan.identifierConflicts[0], 409);
  }

  if (payload.previewHash && payload.previewHash !== plan.previewHash) {
    throw new AppError(
      'Clone preview is stale because the source edition configuration changed. Please re-generate preview.',
      409
    );
  }

  try {
    const created = await FestivalEdition.create({
      name: plan.target.name,
      slug: plan.target.slug,
      editionLabel: plan.target.editionLabel,
      description: `Cloned from ${plan.sourceEdition.name}`,
      festivalStartDate: plan.target.festivalStartDate,
      festivalEndDate: plan.target.festivalEndDate,
      timezone: 'Asia/Kolkata',
      venue: plan.target.venue,
      branding: plan.target.branding,
      status: 'DRAFT',
      isActiveOperational: false,
      sourceEditionId: plan.sourceEdition.id,
      cloneIdempotencyKey: idempotencyKey || undefined,
      stagedEvents: plan.proposedStagedEvents,
      createdBy: actor._id || actor.id,
      updatedBy: actor._id || actor.id,
    });

    await AuditLog.create({
      adminId: actor._id || actor.id,
      action: 'EDITION_CLONED',
      targetId: created._id,
      targetModel: 'FestivalEdition',
      entityType: 'FestivalEdition',
      editionId: created._id,
      details: `Cloned ${plan.proposedStagedEvents.length} staged event(s) from "${plan.sourceEdition.name}" into draft "${created.name}"`,
      after: {
        sourceEditionId: plan.sourceEdition.id,
        selectedCategories: plan.selectedCategories,
        stagedEventsCount: plan.proposedStagedEvents.length,
      },
    });

    return { edition: created.toObject(), deduplicated: false };
  } catch (err) {
    if (err.code === 11000 && idempotencyKey) {
      const existingByKey = await FestivalEdition.findOne({
        cloneIdempotencyKey: idempotencyKey,
      }).lean();
      if (existingByKey) {
        return { edition: existingByKey, deduplicated: true };
      }
    }
    if (err.code === 11000) {
      throw new AppError(`Target edition slug "${plan.target.slug}" already exists.`, 409);
    }
    throw err;
  }
}

module.exports = {
  previewEditionClone,
  executeEditionClone,
  EXCLUDED_CATEGORIES,
};

