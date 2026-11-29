const crypto = require('crypto');
const mongoose = require('mongoose');
const FestivalEdition = require('../models/FestivalEdition');
const MigrationJournal = require('../models/MigrationJournal');
const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Team = require('../models/Team');
const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const Ticket = require('../models/Ticket');
const HackathonTeam = require('../models/HackathonTeam');
const AuditLog = require('../models/AuditLog');
const AppError = require('../middleware/AppError');
const { isTrustedIsolatedConnection } = require('../tests/helpers/isolatedMongo');

function assertSafeMigrationTarget() {
  if (process.env.ALLOW_ISOLATED_MIGRATION !== 'true') {
    throw new AppError(
      'Migration apply mode is disabled unless ALLOW_ISOLATED_MIGRATION=true in an isolated environment.',
      403
    );
  }
  const uri = String(mongoose.connection?.client?.s?.url || process.env.MONGO_URI || '');
  if (uri.includes('mongodb+srv://') || uri.toLowerCase().includes('prod')) {
    throw new AppError('Refusing to apply migration against a production or Atlas URI.', 403);
  }
  if (!isTrustedIsolatedConnection(mongoose.connection)) {
    throw new AppError(
      'Refusing migration: database connection is not positively verified by the isolated test harness.',
      403
    );
  }
}

async function discoverLegacyData() {
  const [
    users,
    events,
    eventsUnattributed,
    registrations,
    regsUnattributed,
    teams,
    teamsUnattributed,
    orders,
    ordersUnattributed,
    transactions,
    txUnattributed,
    tickets,
    ticketsUnattributed,
    hackathonTeams,
    auditLogs,
    txTotals,
    refundTotals,
    allEventIds,
  ] = await Promise.all([
    User.countDocuments({}),
    Event.countDocuments({}),
    Event.countDocuments({ editionId: null }),
    Registration.countDocuments({}),
    Registration.countDocuments({ editionId: null }),
    Team.countDocuments({}),
    Team.countDocuments({ editionId: null }),
    Order.countDocuments({}),
    Order.countDocuments({ editionId: null }),
    Transaction.countDocuments({}),
    Transaction.countDocuments({ editionId: null }),
    Ticket.countDocuments({}),
    Ticket.countDocuments({ editionId: null }),
    HackathonTeam.countDocuments({}),
    AuditLog.countDocuments({}),
    Transaction.aggregate([
      { $match: { status: 'SUCCESS' } },
      { $group: { _id: null, total: { $sum: { $ifNull: ['$amount', 0] } }, count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { status: 'refunded' } },
      { $group: { _id: null, total: { $sum: { $ifNull: ['$totalAmount', 0] } }, count: { $sum: 1 } } },
    ]),
    Event.distinct('_id'),
  ]);

  const orphanedRegistrations = await Registration.countDocuments({
    eventId: { $nin: allEventIds },
  });

  return {
    counts: {
      users,
      events,
      registrations,
      teams,
      orders,
      transactions,
      tickets,
      hackathonTeams,
      auditLogs,
    },
    unattributed: {
      events: eventsUnattributed,
      registrations: regsUnattributed,
      teams: teamsUnattributed,
      orders: ordersUnattributed,
      transactions: txUnattributed,
      tickets: ticketsUnattributed,
    },
    integrity: {
      orphanedRegistrations,
    },
    financialSnapshot: {
      capturedRevenueTotal: txTotals[0]?.total || 0,
      capturedTransactionCount: txTotals[0]?.count || 0,
      refundedOrdersTotal: refundTotals[0]?.total || 0,
      refundedOrdersCount: refundTotals[0]?.count || 0,
    },
  };
}

async function runLegacyMigration({ manifest = {}, mode = 'dry_run' } = {}) {
  const normalizedMode = mode === 'apply' ? 'apply' : 'dry_run';
  const discovery = await discoverLegacyData();

  const targetSlug = String(manifest.targetEditionSlug || 'lakshya-2026').toLowerCase();
  const targetName = String(manifest.targetEditionName || 'Lakshya 2026');

  const existingTarget = await FestivalEdition.findOne({ slug: targetSlug }).lean();
  const eventMapOverride = manifest.eventToEditionMap || {};

  // Build deterministic plan without mutating DB
  const unattributedEvents = await Event.find({ editionId: null }).select('_id slug').lean();
  const unattributedRegs = await Registration.find({ editionId: null })
    .select('_id eventId')
    .lean();
  const unattributedTeams = await Team.find({ editionId: null }).select('_id eventId').lean();
  const unattributedTickets = await Ticket.find({ editionId: null }).select('_id eventId').lean();
  const unattributedOrders = await Order.find({ editionId: null })
    .select('_id itemsSnapshot')
    .lean();
  const unattributedTxs = await Transaction.find({ editionId: null })
    .select('_id event_ids')
    .lean();

  const validEventIds = new Set(
    (await Event.find({}).select('_id').lean()).map((e) => String(e._id))
  );

  const ambiguousRecords = [];
  const orphanedRecords = [];

  for (const reg of unattributedRegs) {
    if (!reg.eventId || !validEventIds.has(String(reg.eventId))) {
      orphanedRecords.push({ collection: 'registrations', id: String(reg._id), reason: 'missing_event' });
    }
  }

  let singleOrdersCount = 0;
  for (const ord of unattributedOrders) {
    const items = Array.isArray(ord.itemsSnapshot) ? ord.itemsSnapshot : [];
    const distinctEditions = new Set(
      items.map((it) => String(eventMapOverride[String(it.eventId)] || targetSlug))
    );
    if (distinctEditions.size > 1) {
      ambiguousRecords.push({ collection: 'orders', id: String(ord._id), reason: 'mixed_edition_items' });
    } else if (items.length === 0) {
      ambiguousRecords.push({ collection: 'orders', id: String(ord._id), reason: 'empty_itemsSnapshot' });
    } else {
      singleOrdersCount++;
    }
  }

  const plan = {
    mode: normalizedMode,
    migrationId: manifest.migrationId || `mig-${crypto.randomUUID().slice(0, 8)}`,
    schemaVersion: manifest.schemaVersion || '05c.1',
    targetEdition: {
      exists: Boolean(existingTarget),
      id: existingTarget ? String(existingTarget._id) : null,
      name: targetName,
      slug: targetSlug,
    },
    plannedAttributions: {
      events: unattributedEvents.length,
      registrations: unattributedRegs.length - orphanedRecords.length,
      teams: unattributedTeams.length,
      tickets: unattributedTickets.length,
      orders: singleOrdersCount,
      transactions: unattributedTxs.length,
    },
    ambiguousRecords,
    orphanedRecords,
    discoveryBefore: discovery,
  };

  if (normalizedMode === 'dry_run') {
    return plan;
  }

  // Apply mode — strictly isolated
  assertSafeMigrationTarget();

  const activeJob = await MigrationJournal.findOne({ status: 'IN_PROGRESS' }).lean();
  if (activeJob) {
    throw new AppError(
      `Another migration (${activeJob.migrationId}) is currently IN_PROGRESS.`,
      409
    );
  }

  if (manifest.initialStatus && String(manifest.initialStatus).toUpperCase() === 'ACTIVE') {
    throw new AppError(
      'Migration cannot implicitly create an ACTIVE operational edition. Create a DRAFT edition and activate via lifecycle workflow.',
      400
    );
  }

  let targetEdition = await FestivalEdition.findOne({ slug: targetSlug });
  if (!targetEdition) {
    if (manifest.allowCreateTarget !== true) {
      throw new AppError(
        `Target edition "${targetSlug}" does not exist. Provide an existing edition or set manifest.allowCreateTarget=true to create a DRAFT target.`,
        400
      );
    }
    targetEdition = await FestivalEdition.create({
      name: targetName,
      slug: targetSlug,
      editionLabel: manifest.editionLabel || '2026',
      status: 'DRAFT',
      isActiveOperational: false,
      timezone: 'Asia/Kolkata',
    });
  }

  const journal = await MigrationJournal.create({
    migrationId: plan.migrationId,
    schemaVersion: plan.schemaVersion,
    targetEditionId: targetEdition._id,
    status: 'IN_PROGRESS',
    manifestSnapshot: manifest,
  });

  const applied = [];
  const migratedAt = new Date();

  try {
    // 1. Events
    for (const ev of unattributedEvents) {
      await Event.updateOne({ _id: ev._id, editionId: null }, { $set: { editionId: targetEdition._id } });
      applied.push({ collectionName: 'events', documentId: ev._id, previousEditionId: null, migratedAt });
    }

    // 2. Registrations (excluding orphaned)
    for (const reg of unattributedRegs) {
      if (!reg.eventId || !validEventIds.has(String(reg.eventId))) continue;
      await Registration.updateOne({ _id: reg._id, editionId: null }, { $set: { editionId: targetEdition._id } });
      applied.push({ collectionName: 'registrations', documentId: reg._id, previousEditionId: null, migratedAt });
    }

    // 3. Teams
    for (const tm of unattributedTeams) {
      await Team.updateOne({ _id: tm._id, editionId: null }, { $set: { editionId: targetEdition._id } });
      applied.push({ collectionName: 'teams', documentId: tm._id, previousEditionId: null, migratedAt });
    }

    // 4. Tickets
    for (const tk of unattributedTickets) {
      await Ticket.updateOne({ _id: tk._id, editionId: null }, { $set: { editionId: targetEdition._id } });
      applied.push({ collectionName: 'tickets', documentId: tk._id, previousEditionId: null, migratedAt });
    }

    // 5. Orders (single-edition only; mixed stay unattributed with editionAttributionStatus='mixed')
    for (const ord of unattributedOrders) {
      const items = Array.isArray(ord.itemsSnapshot) ? ord.itemsSnapshot : [];
      const distinctEditions = new Set(
        items.map((it) => String(eventMapOverride[String(it.eventId)] || targetSlug))
      );
      if (distinctEditions.size > 1) {
        await Order.updateOne(
          { _id: ord._id, editionId: null },
          { $set: { editionAttributionStatus: 'mixed' } }
        );
        continue;
      }
      if (items.length === 0) continue;
      await Order.updateOne(
        { _id: ord._id, editionId: null },
        { $set: { editionId: targetEdition._id, editionAttributionStatus: 'single' } }
      );
      applied.push({ collectionName: 'orders', documentId: ord._id, previousEditionId: null, migratedAt });
    }

    // 6. Transactions
    for (const tx of unattributedTxs) {
      await Transaction.updateOne({ _id: tx._id, editionId: null }, { $set: { editionId: targetEdition._id } });
      applied.push({ collectionName: 'transactions', documentId: tx._id, previousEditionId: null, migratedAt });
    }

    const discoveryAfter = await discoverLegacyData();
    journal.appliedRecords = applied;
    journal.status = 'COMPLETED';
    journal.completedAt = new Date();
    journal.summary = {
      appliedCount: applied.length,
      financialSnapshotBefore: discovery.financialSnapshot,
      financialSnapshotAfter: discoveryAfter.financialSnapshot,
    };
    await journal.save();

    return {
      ...plan,
      targetEdition: { exists: true, id: String(targetEdition._id), name: targetEdition.name, slug: targetEdition.slug },
      appliedCount: applied.length,
      discoveryAfter,
      journalId: journal.migrationId,
    };
  } catch (err) {
    journal.appliedRecords = applied;
    journal.status = 'FAILED';
    journal.error = err.message;
    await journal.save();
    throw err;
  }
}

async function rollbackMigration(migrationId) {
  assertSafeMigrationTarget();
  const journal = await MigrationJournal.findOne({ migrationId });
  if (!journal) {
    throw new AppError(`Migration journal "${migrationId}" not found.`, 404);
  }
  if (journal.status === 'ROLLED_BACK') {
    return { migrationId, alreadyRolledBack: true, revertedCount: 0, skippedModifiedCount: 0 };
  }

  const modelMap = {
    events: Event,
    registrations: Registration,
    teams: Team,
    tickets: Ticket,
    orders: Order,
    transactions: Transaction,
  };

  let revertedCount = 0;
  let skippedModifiedCount = 0;

  for (const rec of journal.appliedRecords || []) {
    const Model = modelMap[rec.collectionName];
    if (!Model) continue;
    const doc = await Model.findById(rec.documentId).lean();
    if (!doc) continue;

    // Detect post-migration modifications so legitimate subsequent changes are not overwritten
    const docUpdated = doc.updatedAt || doc.updated_at;
    if (docUpdated && rec.migratedAt && new Date(docUpdated).getTime() > new Date(rec.migratedAt).getTime() + 1000) {
      skippedModifiedCount++;
      continue;
    }

    const update =
      rec.collectionName === 'orders'
        ? { $set: { editionId: rec.previousEditionId || null, editionAttributionStatus: 'unattributed' } }
        : { $set: { editionId: rec.previousEditionId || null } };
    await Model.updateOne({ _id: rec.documentId }, update);
    revertedCount++;
  }

  journal.status = 'ROLLED_BACK';
  journal.rolledBackAt = new Date();
  await journal.save();

  return { migrationId, alreadyRolledBack: false, revertedCount, skippedModifiedCount };
}

module.exports = {
  discoverLegacyData,
  runLegacyMigration,
  rollbackMigration,
  assertSafeMigrationTarget,
};

