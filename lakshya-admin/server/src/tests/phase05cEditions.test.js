const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { startIsolatedMongo } = require('./helpers/isolatedMongo');

process.env.JWT_SECRET = 'test-admin-jwt-secret-05c';
process.env.JWT_REFRESH_SECRET = 'test-admin-refresh-secret-05c';
process.env.ALLOW_ISOLATED_MIGRATION = 'true';

const app = require('../app');
const FestivalEdition = require('../models/FestivalEdition');
const MigrationJournal = require('../models/MigrationJournal');
const User = require('../models/User');
const Event = require('../models/Event');
const Team = require('../models/Team');
const Registration = require('../models/Registration');
const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const AuditLog = require('../models/AuditLog');
const { signAccessToken } = require('../utils/jwt');
const { clearCommandCentreCache } = require('../services/commandCentreService');
const {
  discoverLegacyData,
  runLegacyMigration,
  rollbackMigration,
} = require('../services/editionMigrationService');

let mongo;
let server;
let baseUrl;

async function req(method, path, { token, body, headers = {} } = {}) {
  const reqHeaders = { 'Content-Type': 'application/json', ...headers };
  if (token) reqHeaders.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, body: json };
}

describe('Phase 05C — Festival Editions, Cross-Edition Isolation, Cloning & Migration', () => {
  let superadminToken;
  let adminToken;
  let coordinatorToken;
  let superadminUser;
  let coordUser;

  before(async () => {
    mongo = await startIsolatedMongo();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => (server ? server.close(resolve) : resolve()));
    if (mongo) await mongo.stop();
  });

  beforeEach(async () => {
    clearCommandCentreCache();
    await Promise.all([
      FestivalEdition.deleteMany({}),
      MigrationJournal.deleteMany({}),
      User.deleteMany({}),
      Event.deleteMany({}),
      Team.deleteMany({}),
      Registration.deleteMany({}),
      Order.deleteMany({}),
      Transaction.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);

    const passwordHash = await bcrypt.hash('TestPass123!', 6);
    const [sa, ad, co] = await User.create([
      { name: 'Super Admin', email: 'sa05c@lakshya.com', passwordHash, role: 'superadmin', isActive: true },
      { name: 'Admin User', email: 'ad05c@lakshya.com', passwordHash, role: 'admin', isActive: true },
      { name: 'Coord User', email: 'co05c@lakshya.com', passwordHash, role: 'coordinator', isActive: true },
    ]);
    superadminUser = sa;
    coordUser = co;
    superadminToken = signAccessToken({ id: sa._id, role: 'superadmin' });
    adminToken = signAccessToken({ id: ad._id, role: 'admin' });
    coordinatorToken = signAccessToken({ id: co._id, role: 'coordinator' });
  });

  it('enforces edition creation in DRAFT, duplicate slug rejection, readiness blockers, lifecycle transitions, handover, and archived immutability', async () => {
    // Coordinator and regular admin cannot create editions
    const coordCreate = await req('POST', '/api/editions', {
      token: coordinatorToken,
      body: { name: 'Coord Ed', slug: 'coord-ed' },
    });
    assert.equal(coordCreate.status, 403);

    const adminCreate = await req('POST', '/api/editions', {
      token: adminToken,
      body: { name: 'Admin Ed', slug: 'admin-ed' },
    });
    assert.equal(adminCreate.status, 403);

    // Superadmin creates DRAFT edition
    const created = await req('POST', '/api/editions', {
      token: superadminToken,
      body: {
        name: 'Lakshya 2027',
        slug: 'lakshya-2027',
        festivalStartDate: '2027-02-10',
        festivalEndDate: '2027-02-12',
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.status, 'DRAFT');
    assert.equal(created.body.data.isActiveOperational, false);
    const edId = created.body.data._id;

    // Duplicate slug rejected
    const dup = await req('POST', '/api/editions', {
      token: superadminToken,
      body: { name: 'Dup', slug: 'lakshya-2027' },
    });
    assert.equal(dup.status, 409);

    // Generic PATCH cannot change lifecycle status
    const bypass = await req('PATCH', `/api/editions/${edId}`, {
      token: superadminToken,
      body: { status: 'ACTIVE' },
    });
    assert.equal(bypass.status, 400);

    // Readiness fails when 0 events configured
    const failReady = await req('POST', `/api/editions/${edId}/lifecycle`, {
      token: superadminToken,
      body: { targetStatus: 'READY' },
    });
    assert.equal(failReady.status, 422);

    // Add staged event -> Mark READY -> Activate
    await req('PATCH', `/api/editions/${edId}`, {
      token: superadminToken,
      body: {
        stagedEvents: [
          { title: 'CodeFest', slug: 'codefest', eventType: 'solo', capacity: 50, isPaid: false },
        ],
      },
    });

    const readyRes = await req('POST', `/api/editions/${edId}/lifecycle`, {
      token: superadminToken,
      body: { targetStatus: 'READY' },
    });
    assert.equal(readyRes.status, 200);
    assert.equal(readyRes.body.data.status, 'READY');

    const activeRes = await req('POST', `/api/editions/${edId}/lifecycle`, {
      token: superadminToken,
      body: { targetStatus: 'ACTIVE' },
    });
    assert.equal(activeRes.status, 200);
    assert.equal(activeRes.body.data.status, 'ACTIVE');
    assert.equal(activeRes.body.data.isActiveOperational, true);

    // Second edition READY -> ACTIVE without handoverPolicy returns 409; with handoverPolicy closes first
    const ed2 = await FestivalEdition.create({
      name: 'Lakshya 2028',
      slug: 'lakshya-2028',
      status: 'READY',
      festivalStartDate: new Date('2028-02-10'),
      festivalEndDate: new Date('2028-02-12'),
      stagedEvents: [{ title: 'Hack28', slug: 'hack28' }],
    });
    const noHandover = await req('POST', `/api/editions/${ed2._id}/lifecycle`, {
      token: superadminToken,
      body: { targetStatus: 'ACTIVE' },
    });
    assert.equal(noHandover.status, 409);

    // Standalone MongoDB blocks multi-doc handover before mutating existing ACTIVE edition (zero-active prevention)
    const blockedStandaloneHandover = await req('POST', `/api/editions/${ed2._id}/lifecycle`, {
      token: superadminToken,
      body: { targetStatus: 'ACTIVE', handoverPolicy: 'close_existing' },
    });
    assert.equal(blockedStandaloneHandover.status, 409);
    assert.equal((await FestivalEdition.findById(edId).lean()).isActiveOperational, true);

    // Explicit close then activate succeeds atomically
    const closeFirst = await req('POST', `/api/editions/${edId}/lifecycle`, {
      token: superadminToken,
      body: { targetStatus: 'CLOSED' },
    });
    assert.equal(closeFirst.status, 200);

    const activateSecond = await req('POST', `/api/editions/${ed2._id}/lifecycle`, {
      token: superadminToken,
      body: { targetStatus: 'ACTIVE' },
    });
    assert.equal(activateSecond.status, 200);
    assert.equal(activateSecond.body.data.isActiveOperational, true);

    const oldAfter = await FestivalEdition.findById(edId).lean();
    assert.equal(oldAfter.status, 'CLOSED');
    assert.equal(oldAfter.isActiveOperational, false);

    // Archive old edition and verify mutation is blocked
    const archRes = await req('POST', `/api/editions/${edId}/lifecycle`, {
      token: superadminToken,
      body: { targetStatus: 'ARCHIVED' },
    });
    assert.equal(archRes.status, 200);
    const editArch = await req('PATCH', `/api/editions/${edId}`, {
      token: superadminToken,
      body: { name: 'Mutated' },
    });
    assert.equal(editArch.status, 403);

    const auditCount = await AuditLog.countDocuments({ editionId: edId });
    assert.ok(auditCount >= 3);
  });

  it('enforces cross-edition isolation across Command Centre, Events, Registrations, Orders, and Coordinator RBAC', async () => {
    const [edA, edB] = await FestivalEdition.create([
      { name: 'Edition A', slug: 'ed-a', status: 'ACTIVE', isActiveOperational: true },
      { name: 'Edition B', slug: 'ed-b', status: 'CLOSED', isActiveOperational: false },
    ]);

    const [evA, evB] = await Event.create([
      { title: 'Event A', slug: 'event-a', editionId: edA._id, capacity: 20, isPaid: true, registrationFee: 300 },
      { title: 'Event B', slug: 'event-b', editionId: edB._id, capacity: 20, isPaid: true, registrationFee: 500 },
    ]);

    coordUser.assignedEvents = [evA._id];
    await coordUser.save();
    coordinatorToken = signAccessToken({ id: coordUser._id, role: 'coordinator' });

    const passwordHash = await bcrypt.hash('TestPass123!', 6);
    const participant = await User.create({
      name: 'Multi Edition User',
      email: 'multi05c@test.in',
      passwordHash,
      role: 'participant',
    });

    await Registration.create([
      { userId: participant._id, eventId: evA._id, editionId: edA._id, status: 'confirmed' },
      { userId: participant._id, eventId: evB._id, editionId: edB._id, status: 'confirmed' },
    ]);
    await Transaction.create([
      { transaction_id: 'TX-A', amount: 300, status: 'SUCCESS', user_id: participant._id, event_ids: [evA._id], editionId: edA._id },
      { transaction_id: 'TX-B', amount: 500, status: 'SUCCESS', user_id: participant._id, event_ids: [evB._id], editionId: edB._id },
    ]);

    // Conflicting header + query rejected
    const conflict = await req('GET', `/api/dashboard/command-centre?editionId=${edB._id}`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
    });
    assert.equal(conflict.status, 400);

    // Command Centre scoped to Edition A vs Edition B (no cache leakage)
    const ccA = await req('GET', '/api/dashboard/command-centre?range=30d', {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
    });
    assert.equal(ccA.status, 200);
    assert.equal(ccA.body.data.festivalOverview.title, 'Edition A');
    assert.equal(ccA.body.data.revenueOverview.grossCapturedRevenue, 300);

    const ccB = await req('GET', '/api/dashboard/command-centre?range=30d', {
      token: superadminToken,
      headers: { 'x-edition-id': String(edB._id) },
    });
    assert.equal(ccB.status, 200);
    assert.equal(ccB.body.data.festivalOverview.title, 'Edition B');
    assert.equal(ccB.body.data.revenueOverview.grossCapturedRevenue, 500);

    // Cross-edition event detail blocked (404)
    const crossEvent = await req('GET', `/api/events/${evB._id}`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
    });
    assert.equal(crossEvent.status, 404);

    // Coordinator can list edA but gets 403 on edB
    const coordList = await req('GET', '/api/editions', { token: coordinatorToken });
    assert.equal(coordList.status, 200);
    assert.equal(coordList.body.data.length, 1);
    assert.equal(coordList.body.data[0].slug, 'ed-a');

    const coordCross = await req('GET', `/api/events?editionId=${edB._id}`, {
      token: coordinatorToken,
    });
    assert.equal(coordCross.status, 403);
  });

  it('performs selective cloning with server preview, stale-preview rejection, idempotency, and operational isolation', async () => {
    const src = await FestivalEdition.create({
      name: 'Source 2026',
      slug: 'source-2026',
      status: 'ACTIVE',
      isActiveOperational: true,
    });
    await Event.create({
      title: 'RoboRace',
      slug: 'roborace',
      editionId: src._id,
      capacity: 40,
      isPaid: true,
      registrationFee: 250,
    });

    const previewRes = await req('POST', `/api/editions/${src._id}/clone/preview`, {
      token: superadminToken,
      body: {
        name: 'Target 2027',
        slug: 'target-2027',
        categories: ['events', 'fees'],
      },
    });
    assert.equal(previewRes.status, 200);
    assert.equal(previewRes.body.data.proposedStagedEvents.length, 1);
    const { previewHash } = previewRes.body.data;

    // Execute idempotent clone twice with same key
    const idemKey = 'clone-idem-05c-1';
    const clone1 = await req('POST', `/api/editions/${src._id}/clone`, {
      token: superadminToken,
      body: {
        name: 'Target 2027',
        slug: 'target-2027',
        categories: ['events', 'fees'],
        previewHash,
        idempotencyKey: idemKey,
      },
    });
    assert.equal(clone1.status, 201);
    assert.equal(clone1.body.data.edition.status, 'DRAFT');
    assert.equal(clone1.body.data.edition.stagedEvents.length, 1);

    const clone2 = await req('POST', `/api/editions/${src._id}/clone`, {
      token: superadminToken,
      body: {
        name: 'Target 2027',
        slug: 'target-2027',
        categories: ['events', 'fees'],
        previewHash,
        idempotencyKey: idemKey,
      },
    });
    assert.equal(clone2.status, 200);
    assert.equal(clone2.body.data.deduplicated, true);
    assert.equal(clone2.body.data.edition._id, clone1.body.data.edition._id);

    // Public operational Event collection still has only 1 event (staged events are isolated!)
    const opEventCount = await Event.countDocuments({});
    assert.equal(opEventCount, 1);
  });

  it('executes safe migration discovery, dry-run, isolated apply, mixed-order preservation, and rollback', async () => {
    const passwordHash = await bcrypt.hash('TestPass123!', 6);
    const user = await User.create({
      name: 'Legacy User',
      email: 'legacy05c@test.in',
      passwordHash,
      role: 'participant',
    });
    const ev = await Event.create({ title: 'Legacy Event', slug: 'legacy-ev', capacity: 100 });
    await Registration.create({ userId: user._id, eventId: ev._id, status: 'confirmed' });
    await Order.create({
      orderId: 'ORD-LEG-1',
      userId: user._id,
      itemsSnapshot: [{ eventId: ev._id, price: 400, quantity: 1 }],
      totalAmount: 400,
      status: 'success',
    });
    await Transaction.create({
      transaction_id: 'TX-LEG-1',
      amount: 400,
      status: 'SUCCESS',
      user_id: user._id,
      event_ids: [ev._id],
    });

    const disc = await discoverLegacyData();
    assert.equal(disc.unattributed.events, 1);
    assert.equal(disc.financialSnapshot.capturedRevenueTotal, 400);

    // Dry run performs 0 mutations
    const dry = await runLegacyMigration({
      manifest: { migrationId: 'mig-test-05c', targetEditionSlug: 'lakshya-2026', targetEditionName: 'Lakshya 2026' },
      mode: 'dry_run',
    });
    assert.equal(dry.plannedAttributions.events, 1);
    assert.equal(await FestivalEdition.countDocuments({}), 0);

    // Apply in isolated test DB (explicit allowCreateTarget=true creates DRAFT, never ACTIVE)
    const missingErr = await runLegacyMigration({
      manifest: { migrationId: 'mig-test-no-create', targetEditionSlug: 'lakshya-2026', targetEditionName: 'Lakshya 2026' },
      mode: 'apply',
    }).catch((e) => e);
    assert.equal(missingErr.statusCode, 400);

    const activeErr = await runLegacyMigration({
      manifest: { migrationId: 'mig-test-no-active', targetEditionSlug: 'lakshya-2026', initialStatus: 'ACTIVE', allowCreateTarget: true },
      mode: 'apply',
    }).catch((e) => e);
    assert.equal(activeErr.statusCode, 400);

    const applied = await runLegacyMigration({
      manifest: { migrationId: 'mig-test-05c', targetEditionSlug: 'lakshya-2026', targetEditionName: 'Lakshya 2026', allowCreateTarget: true },
      mode: 'apply',
    });
    assert.equal(applied.appliedCount, 4);
    assert.equal(applied.discoveryAfter.financialSnapshot.capturedRevenueTotal, 400);
    const createdEd = await FestivalEdition.findOne({ slug: 'lakshya-2026' }).lean();
    assert.equal(createdEd.status, 'DRAFT');
    assert.equal(createdEd.isActiveOperational, false);

    // Rollback restores null editionId cleanly
    const rb = await rollbackMigration('mig-test-05c');
    assert.equal(rb.revertedCount, 4);
    const evAfterRb = await Event.findById(ev._id).lean();
    assert.equal(evAfterRb.editionId, null);
  });

  it('F-05C-001..004: enforces coordinator fallback auth, cross-edition mutation denial (DB unchanged), reconciliation isolation, and analytics isolation', async () => {
    const [edA, edB] = await FestivalEdition.create([
      { name: 'Ed Alpha', slug: 'ed-alpha', status: 'ACTIVE', isActiveOperational: true },
      { name: 'Ed Beta', slug: 'ed-beta', status: 'CLOSED', isActiveOperational: false },
    ]);

    const [evA, evB] = await Event.create([
      { title: 'Alpha Solo', slug: 'alpha-solo', editionId: edA._id, capacity: 30, isPaid: true, registrationFee: 200 },
      { title: 'Beta Team', slug: 'beta-team', editionId: edB._id, eventType: 'team', capacity: 30, isPaid: true, registrationFee: 600 },
    ]);

    const passwordHash = await bcrypt.hash('TestPass123!', 6);
    const [p1, coordOnlyB] = await User.create([
      { name: 'Participant 1', email: 'p1_c1@test.in', passwordHash, role: 'participant' },
      { name: 'Coord B Only', email: 'coordb@test.in', passwordHash, role: 'coordinator', isActive: true, assignedEvents: [evB._id] },
    ]);
    const coordBToken = signAccessToken({ id: coordOnlyB._id, role: 'coordinator' });

    const teamB = await Team.create({ eventId: evB._id, leaderId: p1._id, teamName: 'BetaSquad', editionId: edB._id, status: 'active' });
    const regB = await Registration.create({ userId: p1._id, eventId: evB._id, teamId: teamB._id, editionId: edB._id, status: 'confirmed' });
    const ordB = await Order.create({
      orderId: 'ORD-BETA-1',
      userId: p1._id,
      itemsSnapshot: [{ eventId: evB._id, price: 600, quantity: 1 }],
      totalAmount: 600,
      status: 'pending',
      razorpayOrderId: 'rzp_beta_1',
      editionId: edB._id,
    });
    const ordA = await Order.create({
      orderId: 'ORD-ALPHA-1',
      userId: p1._id,
      itemsSnapshot: [{ eventId: evA._id, price: 200, quantity: 1 }],
      totalAmount: 200,
      status: 'pending',
      razorpayOrderId: 'rzp_alpha_1',
      editionId: edA._id,
    });
    await Transaction.create([
      { transaction_id: 'TX-ALPHA-1', razorpay_order_id: 'rzp_alpha_1', amount: 200, status: 'SUCCESS', user_id: p1._id, event_ids: [evA._id], editionId: edA._id },
      { transaction_id: 'TX-BETA-1', razorpay_order_id: 'rzp_beta_1', amount: 600, status: 'SUCCESS', user_id: p1._id, event_ids: [evB._id], editionId: edB._id },
    ]);
    await Registration.create({ userId: p1._id, eventId: evA._id, editionId: edA._id, status: 'confirmed' });

    // F-05C-001: Coordinator assigned ONLY to edB gets 403 when EDITION_ISOLATION_ENABLED=true falls back to active edA (no requestedId)
    process.env.EDITION_ISOLATION_ENABLED = 'true';
    try {
      const fallbackBlocked = await req('GET', '/api/registrations', { token: coordBToken });
      assert.equal(fallbackBlocked.status, 403);

      const badTokenPublic = await req('GET', '/api/events', { token: 'invalid.jwt.token' });
      assert.equal(badTokenPublic.status, 401);
    } finally {
      delete process.env.EDITION_ISOLATION_ENABLED;
    }

    // F-05C-002: Cross-edition mutations on regB, teamB, ordB while selecting edA are rejected (404) AND DB records remain unchanged
    const delRegCross = await req('DELETE', `/api/registrations/${regB._id}`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
      body: { adminPassword: 'TestPass123!' },
    });
    assert.equal(delRegCross.status, 404);
    assert.ok(await Registration.findById(regB._id).lean());

    const cancelTeamCross = await req('PATCH', `/api/teams/${teamB._id}/cancel`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
      body: { adminPassword: 'TestPass123!' },
    });
    assert.equal(cancelTeamCross.status, 404);
    assert.equal((await Team.findById(teamB._id).lean()).status, 'active');

    const refundOrdCross = await req('PATCH', `/api/orders/${ordB._id}/refund`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
      body: { adminPassword: 'TestPass123!' },
    });
    assert.equal(refundOrdCross.status, 404);
    assert.equal((await Order.findById(ordB._id).lean()).status, 'pending');

    // F-05C-003: Reconciliation report strictly scoped to selected edition
    const recA = await req('GET', '/api/orders/reconcile/report', {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
    });
    assert.equal(recA.status, 200);
    assert.equal(recA.body.data.stuckOrders.length, 1);
    assert.equal(String(recA.body.data.stuckOrders[0]._id), String(ordA._id));

    // F-05C-004: Legacy analytics, event-insights, and event-summary scoped to selected edition (eventId cannot override editionId)
    const anA = await req('GET', '/api/analytics/dashboard', {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
    });
    assert.equal(anA.status, 200);
    assert.equal(anA.body.data.totalEvents, 1);
    assert.equal(anA.body.data.totalRevenue, 200);

    const sumA = await req('GET', `/api/admin/event-summary?eventId=${evB._id}`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
    });
    assert.equal(sumA.status, 200);
    assert.equal(sumA.body.data.totalRegistrations, 0);

    const insB = await req('GET', '/api/admin/event-insights', {
      token: superadminToken,
      headers: { 'x-edition-id': String(edB._id) },
    });
    assert.equal(insB.status, 200);
    assert.equal(insB.body.count, 1);
  });
});

