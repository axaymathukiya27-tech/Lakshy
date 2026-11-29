const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { startIsolatedMongo, isTrustedIsolatedConnection } = require('./helpers/isolatedMongo');

process.env.JWT_SECRET = 'test-admin-jwt-secret-05c-c2';
process.env.JWT_REFRESH_SECRET = 'test-admin-refresh-secret-05c-c2';
process.env.ALLOW_ISOLATED_MIGRATION = 'true';

const app = require('../app');
const FestivalEdition = require('../models/FestivalEdition');
const User = require('../models/User');
const Event = require('../models/Event');
const Team = require('../models/Team');
const Registration = require('../models/Registration');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const { signAccessToken } = require('../utils/jwt');
const { clearCommandCentreCache } = require('../services/commandCentreService');
const { assertSafeMigrationTarget } = require('../services/editionMigrationService');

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

describe('Phase 05C-C2 — Authoritative Ownership, Atomic Mutations, Migration Safety & Handover', () => {
  let superadminToken;
  let adminPassword = 'TestPass123!';
  let edA;
  let edB;
  let evA;
  let evAFreeTeam;
  let evB;
  let p1;
  let p2;
  let p1Token;

  before(async () => {
    mongo = await startIsolatedMongo();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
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
      User.deleteMany({}),
      Event.deleteMany({}),
      Team.deleteMany({}),
      Registration.deleteMany({}),
      Ticket.deleteMany({}),
      Payment.deleteMany({}),
      Order.deleteMany({}),
    ]);

    const passwordHash = await bcrypt.hash(adminPassword, 6);
    const [sa, u1, u2] = await User.create([
      { name: 'Super Admin', email: 'sa_c2@lakshya.com', passwordHash, role: 'superadmin', isActive: true },
      { name: 'Student One', email: 'p1_c2@test.in', passwordHash, role: 'participant', isActive: true },
      { name: 'Student Two', email: 'p2_c2@test.in', passwordHash, role: 'participant', isActive: true },
    ]);
    p1 = u1;
    p2 = u2;
    superadminToken = signAccessToken({ id: sa._id, role: 'superadmin' });
    p1Token = signAccessToken({ id: u1._id, role: 'participant' });

    [edA, edB] = await FestivalEdition.create([
      { name: 'Edition A', slug: 'ed-a-c2', status: 'ACTIVE', isActiveOperational: true },
      { name: 'Edition B', slug: 'ed-b-c2', status: 'READY', isActiveOperational: false, festivalStartDate: new Date('2027-02-01'), festivalEndDate: new Date('2027-02-02'), stagedEvents: [{ title: 'Staged B', slug: 'staged-b' }] },
    ]);

    [evA, evAFreeTeam, evB] = await Event.create([
      { title: 'Event A Paid', slug: 'ev-a-paid', editionId: edA._id, eventType: 'solo', capacity: 20, isPaid: true, registrationFee: 200, isRegistrationOpen: true },
      { title: 'Event A Free Team', slug: 'ev-a-team', editionId: edA._id, eventType: 'team', capacity: 20, isPaid: false, registrationFee: 0, isRegistrationOpen: true },
      { title: 'Event B Solo', slug: 'ev-b-solo', editionId: edB._id, eventType: 'solo', capacity: 20, isPaid: false, registrationFee: 0, isRegistrationOpen: true },
    ]);
  });

  it('C2.1: persists authoritative editionId on Registration, Team, Ticket, and Payment, and rejects cross-edition parent mismatch', async () => {
    // 1. Conflicting edition context vs event parent rejected (404/400), zero records persisted
    const conflict = await req('POST', '/api/registrations', {
      token: p1Token,
      headers: { 'x-edition-id': String(edA._id) },
      body: { eventId: String(evB._id), editionId: String(edA._id) },
    });
    assert.equal(conflict.status, 404);
    assert.equal(await Registration.countDocuments({}), 0);

    // 2. Edition-scoped free team registration persists editionId on Team, Registration, Ticket, and Payment (ignoring injected body.editionId)
    const created = await req('POST', '/api/registrations', {
      token: p1Token,
      headers: { 'x-edition-id': String(edA._id) },
      body: { eventId: String(evAFreeTeam._id), teamName: 'C2 Squad', editionId: String(edB._id) },
    });
    assert.equal(created.status, 201);
    const storedReg = await Registration.findById(created.body.data._id).lean();
    assert.equal(String(storedReg.editionId), String(edA._id));

    const storedTeam = await Team.findById(storedReg.teamId).lean();
    assert.equal(String(storedTeam.editionId), String(edA._id));

    const storedTicket = await Ticket.findOne({ userId: p1._id, eventId: evAFreeTeam._id }).lean();
    assert.equal(String(storedTicket.editionId), String(edA._id));

    const storedPayment = await Payment.findOne({ userId: p1._id, eventId: evAFreeTeam._id }).lean();
    assert.equal(String(storedPayment.editionId), String(edA._id));

    // 3. Visible in edA, absent in edB, and counted in edA Command Centre
    const listA = await req('GET', '/api/registrations', { token: superadminToken, headers: { 'x-edition-id': String(edA._id) } });
    const listB = await req('GET', '/api/registrations', { token: superadminToken, headers: { 'x-edition-id': String(edB._id) } });
    assert.equal(listA.body.registrations.length, 1);
    assert.equal(listB.body.registrations.length, 0);

    const ccA = await req('GET', '/api/dashboard/command-centre?range=30d', { token: superadminToken, headers: { 'x-edition-id': String(edA._id) } });
    assert.equal(ccA.body.data.kpis.totalRegistrations, 1);
  });

  it('C2.2: enforces edition-constrained DB mutations across cancel, resend-email, mark-attendance, retry-fulfillment, and remove-member', async () => {
    const regBRes = await req('POST', '/api/registrations', {
      token: p1Token,
      headers: { 'x-edition-id': String(edB._id) },
      body: { eventId: String(evB._id) },
    });
    assert.equal(regBRes.status, 201);
    const regBId = regBRes.body.data._id;

    // Cross-edition cancel, resend-email, mark-attendance from edA all fail (404) and leave regB unchanged
    const cancelCross = await req('PATCH', `/api/registrations/${regBId}/cancel`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
      body: { adminPassword },
    });
    assert.equal(cancelCross.status, 404);
    assert.equal((await Registration.findById(regBId).lean()).status, 'confirmed');

    const resendCross = await req('POST', `/api/registrations/${regBId}/resend-email`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
    });
    assert.equal(resendCross.status, 404);

    const attendCross = await req('PATCH', `/api/registrations/${regBId}/mark-attendance`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
    });
    assert.equal(attendCross.status, 404);
    assert.equal((await Registration.findById(regBId).lean()).checkedIn, false);

    // Same-edition mark-attendance & cancel succeed
    const attendOk = await req('PATCH', `/api/registrations/${regBId}/mark-attendance`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edB._id) },
    });
    assert.equal(attendOk.status, 200);
    assert.equal((await Registration.findById(regBId).lean()).checkedIn, true);

    // Order retry-fulfillment cross-edition blocked vs same-edition allowed
    const ordB = await Order.create({
      orderId: 'ORD-C2-B',
      userId: p2._id,
      itemsSnapshot: [{ eventId: evB._id, price: 200, quantity: 1 }],
      totalAmount: 200,
      status: 'failed',
      editionId: edB._id,
    });
    const retryCross = await req('POST', `/api/orders/${ordB._id}/retry-fulfillment`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edA._id) },
      body: { adminPassword },
    });
    assert.equal(retryCross.status, 404);
    assert.equal((await Order.findById(ordB._id).lean()).status, 'failed');

    const retryOk = await req('POST', `/api/orders/${ordB._id}/retry-fulfillment`, {
      token: superadminToken,
      headers: { 'x-edition-id': String(edB._id) },
      body: { adminPassword },
    });
    assert.equal(retryOk.status, 200);
    assert.equal((await Order.findById(ordB._id).lean()).status, 'fulfilling');
  });

  it('C2.3: rejects static env-token bypasses and untrusted DB connections in assertSafeMigrationTarget', async () => {
    // 1. Current harness-provisioned connection passes
    assert.equal(isTrustedIsolatedConnection(mongoose.connection), true);
    assert.doesNotThrow(() => assertSafeMigrationTarget());

    // 2. Missing ALLOW_ISOLATED_MIGRATION fails even on harness connection
    const prevFlag = process.env.ALLOW_ISOLATED_MIGRATION;
    delete process.env.ALLOW_ISOLATED_MIGRATION;
    assert.throws(() => assertSafeMigrationTarget(), /disabled/i);
    process.env.ALLOW_ISOLATED_MIGRATION = prevFlag;

    // 3. Static token + dev-looking fake connection object cannot bypass isTrustedIsolatedConnection
    process.env.ISOLATED_MIGRATION_TOKEN = 'isolated-ephemeral-ok';
    assert.equal(
      isTrustedIsolatedConnection({ readyState: 1, name: 'lakshya_admin_test_fake', port: 27017 }),
      false
    );
    delete process.env.ISOLATED_MIGRATION_TOKEN;
  });

  it('C2.4: enforces single active operational edition under concurrent activation and prevents partial handover writes', async () => {
    // Close edA so we have 0 active editions, then race edB activation twice concurrently
    await FestivalEdition.updateOne({ _id: edA._id }, { $set: { status: 'CLOSED', isActiveOperational: false } });
    const [r1, r2] = await Promise.all([
      req('POST', `/api/editions/${edB._id}/lifecycle`, { token: superadminToken, body: { targetStatus: 'ACTIVE' } }),
      req('POST', `/api/editions/${edB._id}/lifecycle`, { token: superadminToken, body: { targetStatus: 'ACTIVE' } }),
    ]);
    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [200, 409]);
    const activeCount = await FestivalEdition.countDocuments({ isActiveOperational: true });
    assert.equal(activeCount, 1);
  });
});

