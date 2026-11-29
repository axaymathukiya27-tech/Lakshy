const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { startIsolatedMongo } = require('./helpers/isolatedMongo');

process.env.JWT_SECRET = 'test-admin-jwt-secret-05b';
process.env.JWT_REFRESH_SECRET = 'test-admin-refresh-secret-05b';

const app = require('../app');
const User = require('../models/User');
const Event = require('../models/Event');
const Team = require('../models/Team');
const Registration = require('../models/Registration');
const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const { signAccessToken } = require('../utils/jwt');
const { clearCommandCentreCache } = require('../services/commandCentreService');

let mongo;
let server;
let baseUrl;

async function req(method, path, { token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, { method, headers });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, body: json };
}

describe('Phase 05B — Command Centre Backend & Action Centre', () => {
  let superadminToken;
  let adminToken;
  let coordinatorToken;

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
      User.deleteMany({}),
      Event.deleteMany({}),
      Team.deleteMany({}),
      Registration.deleteMany({}),
      Order.deleteMany({}),
      Transaction.deleteMany({}),
    ]);

    const passwordHash = await bcrypt.hash('TestPass123!', 6);
    const [superadmin, admin, coordinator] = await User.create([
      {
        name: 'Super Admin',
        email: 'superadmin05b@lakshya.test',
        passwordHash,
        role: 'superadmin',
        isActive: true,
      },
      {
        name: 'Normal Admin',
        email: 'admin05b@lakshya.test',
        passwordHash,
        role: 'admin',
        isActive: true,
      },
      {
        name: 'Event Coordinator',
        email: 'coord05b@lakshya.test',
        passwordHash,
        role: 'coordinator',
        isActive: true,
      },
    ]);

    superadminToken = signAccessToken({ id: superadmin._id, role: 'superadmin' });
    adminToken = signAccessToken({ id: admin._id, role: 'admin' });
    coordinatorToken = signAccessToken({ id: coordinator._id, role: 'coordinator' });
  });

  it('handles empty database cleanly with zeroed KPIs and truthful website health', async () => {
    const res = await req('GET', '/api/dashboard/command-centre?range=30d', {
      token: superadminToken,
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const data = res.body.data;
    assert.equal(data.kpis.totalRegistrations, 0);
    assert.equal(data.kpis.totalParticipants, 0);
    assert.equal(data.kpis.grossCapturedRevenue, 0);
    assert.equal(data.kpis.registrationsDeltaPct, null);
    assert.equal(data.kpis.registrationsDeltaStatus, 'flat');
    assert.equal(data.websiteStatus.healthStatus, 'Not monitored');
    assert.equal(data.websiteStatus.registrationAvailability, 'closed');
    assert.equal(data.actionCentre.totalAlerts, 0);
    assert.equal(data.recentRegistrations.length, 0);
  });

  it('enforces coordinator 403 isolation and hides failed payments from regular admin', async () => {
    const coordRes = await req('GET', '/api/dashboard/command-centre', {
      token: coordinatorToken,
    });
    assert.equal(coordRes.status, 403);

    const adminRes = await req('GET', '/api/dashboard/command-centre', {
      token: adminToken,
    });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.body.data.revenueOverview.failedPaymentCount, null);
    assert.equal(adminRes.body.data.revenueOverview.failedPaymentAmount, null);
  });

  it('validates invalid ranges, custom dates, and eventId parameters', async () => {
    const badRange = await req('GET', '/api/dashboard/command-centre?range=14d', {
      token: superadminToken,
    });
    assert.equal(badRange.status, 400);

    const mixedCustom = await req('GET', '/api/dashboard/command-centre?range=7d&from=2026-01-01', {
      token: superadminToken,
    });
    assert.equal(mixedCustom.status, 400);

    const reversedCustom = await req(
      'GET',
      '/api/dashboard/command-centre?range=custom&from=2026-02-10&to=2026-02-01',
      { token: superadminToken }
    );
    assert.equal(reversedCustom.status, 400);

    const badEventId = await req('GET', '/api/dashboard/command-centre?eventId=not-an-id', {
      token: superadminToken,
    });
    assert.equal(badEventId.status, 400);

    const missingEventId = await req(
      'GET',
      `/api/dashboard/command-centre?eventId=${new mongoose.Types.ObjectId()}`,
      { token: superadminToken }
    );
    assert.equal(missingEventId.status, 404);
  });

  it('computes unit-compatible registrations, multi-event distinct users, financials, >100% capacity, and Action Centre alerts', async () => {
    const passwordHash = await bcrypt.hash('TestPass123!', 6);
    const [p1, p2, p3, p4, inactiveCoord] = await User.create([
      { name: 'Alice', email: 'alice@test.in', college: 'LDCE', passwordHash, role: 'participant' },
      { name: 'Bob', email: 'bob@test.in', college: 'LDCE', passwordHash, role: 'participant' },
      { name: 'Charlie', email: 'charlie@test.in', college: 'Nirma', passwordHash, role: 'participant' },
      { name: 'Dave', email: 'dave@test.in', college: 'VGEC', passwordHash, role: 'participant' },
      {
        name: 'Inactive Coord',
        email: 'inact@test.in',
        passwordHash,
        role: 'coordinator',
        isActive: false,
      },
    ]);

    const now = Date.now();
    const [soloEvent, teamEvent] = await Event.create([
      {
        title: 'Solo Sprint',
        slug: 'solo-sprint',
        description: 'Solo coding sprint',
        category: 'coding',
        eventType: 'solo',
        capacity: 2,
        registrationFee: 200,
        isPaid: true,
        isRegistrationOpen: true,
        registrationDeadline: new Date(now + 10 * 60 * 60 * 1000), // <24h closing soon
        eventDate: new Date(now + 24 * 60 * 60 * 1000), // <48h upcoming
        coordinators: [inactiveCoord._id], // no active coordinator
      },
      {
        title: 'Robo Team',
        slug: 'robo-team',
        description: 'Team robotics',
        category: 'robotics',
        eventType: 'team',
        capacity: 5,
        registrationFee: 0,
        isPaid: false,
        isRegistrationOpen: true,
        coordinators: [],
      },
    ]);

    const team = await Team.create({
      eventId: teamEvent._id,
      leaderId: p1._id,
      teamName: 'MechaBots',
      status: 'active',
    });

    const ordSuccess = await Order.create({
      orderId: 'ORD-05B-1',
      userId: p1._id,
      itemsSnapshot: [{ eventId: soloEvent._id, price: 200, quantity: 1 }],
      totalAmount: 200,
      status: 'success',
      registrationIds: [], // triggers payment inconsistency alert for superadmin
    });

    const ordPending = await Order.create({
      orderId: 'ORD-05B-2',
      userId: p2._id,
      itemsSnapshot: [{ eventId: soloEvent._id, price: 200, quantity: 1 }],
      totalAmount: 200,
      status: 'pending',
    });

    await Transaction.create([
      {
        transaction_id: 'TX-05B-1',
        amount: 200,
        status: 'SUCCESS',
        user_id: p1._id,
        event_ids: [soloEvent._id],
      },
      {
        transaction_id: 'TX-05B-2',
        amount: 200,
        status: 'FAILED',
        user_id: p2._id,
        event_ids: [soloEvent._id],
      },
    ]);

    // 3 solo registrations on capacity 2 (150% -> over capacity!), plus 1 cancelled (excluded),
    // and p1 also in teamEvent (2 team members = 1 team registration unit).
    await Registration.create([
      { userId: p1._id, eventId: soloEvent._id, orderId: ordSuccess._id, registrationMode: 'individual', status: 'confirmed' },
      { userId: p2._id, eventId: soloEvent._id, orderId: ordPending._id, registrationMode: 'individual', status: 'pending' },
      { userId: p3._id, eventId: soloEvent._id, registrationMode: 'individual', status: 'confirmed' },
      { userId: p4._id, eventId: soloEvent._id, registrationMode: 'individual', status: 'cancelled' },
      { userId: p1._id, eventId: teamEvent._id, teamId: team._id, registrationMode: 'team', status: 'confirmed' },
      { userId: p2._id, eventId: teamEvent._id, teamId: team._id, registrationMode: 'team', status: 'confirmed' },
    ]);

    const res = await req('GET', '/api/dashboard/command-centre?range=30d', {
      token: superadminToken,
    });
    assert.equal(res.status, 200);
    const data = res.body.data;

    // 3 solo units + 1 team unit = 4 registrations; 5 non-cancelled participant docs; 3 distinct users (p1, p2, p3)
    assert.equal(data.kpis.totalRegistrations, 4);
    assert.equal(data.kpis.totalParticipants, 5);
    assert.equal(data.kpis.distinctParticipants, 3);
    assert.equal(data.kpis.confirmedRegistrations, 4);
    assert.equal(data.kpis.pendingRegistrations, 1);
    assert.equal(data.kpis.freeRegistrations, 2);

    // Financials: 200 captured, 200 pending, 200 failed (visible to superadmin)
    assert.equal(data.revenueOverview.grossCapturedRevenue, 200);
    assert.equal(data.revenueOverview.pendingPaymentAmount, 200);
    assert.equal(data.revenueOverview.failedPaymentCount, 1);
    assert.equal(data.revenueOverview.failedPaymentAmount, 200);

    // Unclamped capacity > 100%
    const soloPerf = data.eventPerformance.find((e) => e.title === 'Solo Sprint');
    assert.equal(soloPerf.capacityPercent, 150);
    assert.equal(soloPerf.isOverCapacity, true);

    // Action Centre alerts
    const alertIds = data.actionCentre.alerts.map((a) => a.id);
    assert.ok(alertIds.some((id) => id.startsWith('cap-over-')));
    assert.ok(alertIds.some((id) => id.startsWith('deadline-')));
    assert.ok(alertIds.some((id) => id.startsWith('upcoming-')));
    assert.ok(alertIds.some((id) => id.startsWith('coord-missing-')));
    assert.ok(alertIds.some((id) => id.startsWith('pay-inconsistency-')));

    // Recent registrations bounded and PII-free
    assert.equal(data.recentRegistrations.length, 5);
    assert.equal(data.recentRegistrations[0].email, undefined);
    assert.equal(data.recentRegistrations[0].phone, undefined);

    // Single-event filter scoping
    const scopedRes = await req(
      'GET',
      `/api/dashboard/command-centre?range=7d&eventId=${soloEvent._id}`,
      { token: superadminToken }
    );
    assert.equal(scopedRes.status, 200);
    assert.equal(scopedRes.body.data.kpis.totalRegistrations, 3);
    assert.equal(scopedRes.body.data.eventPerformance.length, 1);
  });

  it('NB-3: produces stable, unique, collision-free alert identifiers across repeated evaluations and multiple orders', async () => {
    const passwordHash = await bcrypt.hash('TestPass123!', 6);
    const participant = await User.create({
      name: 'Order Tester',
      email: 'ordertester@test.in',
      passwordHash,
      role: 'participant',
    });
    const ev = await Event.create({
      title: 'Alert ID Event',
      slug: 'alert-id-event',
      description: 'Test event',
      category: 'coding',
      eventType: 'solo',
      capacity: 10,
      isPaid: true,
      registrationFee: 100,
      isRegistrationOpen: true,
      coordinators: [],
    });

    const [ordA, ordB] = await Order.create([
      {
        orderId: 'ORD-NB3-A',
        userId: participant._id,
        itemsSnapshot: [{ eventId: ev._id, price: 100, quantity: 1 }],
        totalAmount: 100,
        status: 'success',
        registrationIds: [],
      },
      {
        orderId: 'ORD-NB3-B',
        userId: participant._id,
        itemsSnapshot: [{ eventId: ev._id, price: 100, quantity: 1 }],
        totalAmount: 100,
        status: 'success',
        registrationIds: [],
      },
    ]);

    const first = await req('GET', '/api/dashboard/command-centre?range=30d', {
      token: superadminToken,
    });
    clearCommandCentreCache();
    const second = await req('GET', '/api/dashboard/command-centre?range=30d', {
      token: superadminToken,
    });

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);

    const alerts1 = first.body.data.actionCentre.alerts;
    const alerts2 = second.body.data.actionCentre.alerts;
    const ids1 = alerts1.map((a) => a.id);
    const ids2 = alerts2.map((a) => a.id);

    // Stability across repeated evaluations
    assert.deepEqual(ids1, ids2);
    // Uniqueness across all alerts (no collisions)
    assert.equal(new Set(ids1).size, ids1.length);

    // Payment inconsistency alerts use immutable Mongo _id
    const payIds = ids1.filter((id) => id.startsWith('pay-inconsistency-'));
    assert.equal(payIds.length, 2);
    assert.ok(payIds.includes(`pay-inconsistency-${String(ordA._id)}`));
    assert.ok(payIds.includes(`pay-inconsistency-${String(ordB._id)}`));
    for (const pid of payIds) {
      assert.match(pid, /^pay-inconsistency-[a-f0-9]{24}$/);
    }
  });
});
