const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { startIsolatedMongo } = require('./helpers/isolatedMongo');

process.env.JWT_SECRET = 'test-admin-jwt-secret-05a';
process.env.JWT_REFRESH_SECRET = 'test-admin-refresh-secret-05a';

const app = require('../app');
const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const AuditLog = require('../models/AuditLog');
const PaymentAuditLog = require('../models/PaymentAuditLog');
const { signAccessToken } = require('../utils/jwt');

let mongo;
let server;
let baseUrl;

async function req(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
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

describe('Phase 05A — Targeted AuditLog & Coordinator Search Tests', () => {
  let superadmin;
  let admin;
  let coordinator;
  let superToken;
  let adminToken;
  let coordToken;
  let assignedEvent;
  let unassignedEvent;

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
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongo) {
      await mongo.stop();
    }
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Event.deleteMany({}),
      Registration.deleteMany({}),
      AuditLog.deleteMany({}),
      PaymentAuditLog.deleteMany({}),
    ]);

    const hash = await bcrypt.hash('TestPass@123', 10);
    superadmin = await User.create({ name: 'Super Admin', email: 'super@test.local', passwordHash: hash, role: 'superadmin', isActive: true });
    admin = await User.create({ name: 'Read Only Admin', email: 'admin@test.local', passwordHash: hash, role: 'admin', isActive: true });

    assignedEvent = await Event.create({ title: 'RoboWars', slug: 'robowars', category: 'Robotics', eventType: 'solo', capacity: 50, registrationFee: 0, isPaid: false, isOpen: true });
    unassignedEvent = await Event.create({ title: 'SecretCTF', slug: 'secretctf', category: 'Cyber', eventType: 'solo', capacity: 50, registrationFee: 0, isPaid: false, isOpen: true });

    coordinator = await User.create({
      name: 'Coord One',
      email: 'coord@test.local',
      passwordHash: hash,
      role: 'coordinator',
      isActive: true,
      assignedEvents: [assignedEvent._id],
    });

    superToken = signAccessToken({ id: superadmin._id, role: superadmin.role });
    adminToken = signAccessToken({ id: admin._id, role: admin.role });
    coordToken = signAccessToken({ id: coordinator._id, role: coordinator.role });
  });

  it('05A-AUDIT-1: GET /api/audit-logs defaults to administrative AuditLog and enforces superadmin', async () => {
    await AuditLog.create({
      adminId: superadmin._id,
      action: 'DELETE_EVENT',
      entityType: 'Event',
      targetId: assignedEvent._id,
      details: 'Deleted synthetic event',
      ipAddress: '127.0.0.1',
    });
    await PaymentAuditLog.create({
      log_id: 'PAYLOG-001',
      order_id: 'ORD-001',
      payment_id: 'PAY-001',
      status: 'SUCCESS',
    });

    const forbidden = await req('GET', '/api/audit-logs', { token: adminToken });
    assert.equal(forbidden.status, 403);

    const adminLogs = await req('GET', '/api/audit-logs?search=synthetic', { token: superToken });
    assert.equal(adminLogs.status, 200);
    assert.equal(adminLogs.body.source, 'admin');
    assert.equal(adminLogs.body.data.length, 1);
    assert.equal(adminLogs.body.data[0].action, 'DELETE_EVENT');
    assert.equal(adminLogs.body.data[0].adminId.email, 'super@test.local');

    const paymentLogs = await req('GET', '/api/audit-logs/payments', { token: superToken });
    assert.equal(paymentLogs.status, 200);
    assert.equal(paymentLogs.body.source, 'payments');
    assert.equal(paymentLogs.body.data.length, 1);
    assert.equal(paymentLogs.body.data[0].log_id, 'PAYLOG-001');
  });

  it('05A-COORD-1: Coordinator participant search filters within assigned event and blocks unassigned events', async () => {
    const p1 = await User.create({ name: 'Aarav Patel', email: 'aarav@ldce.local', passwordHash: 'x', role: 'participant', isActive: true });
    const p2 = await User.create({ name: 'Diya Shah', email: 'diya@ldce.local', passwordHash: 'x', role: 'participant', isActive: true });
    const p3 = await User.create({ name: 'Unassigned User', email: 'other@ldce.local', passwordHash: 'x', role: 'participant', isActive: true });

    await Registration.create({ userId: p1._id, eventId: assignedEvent._id, status: 'confirmed' });
    await Registration.create({ userId: p2._id, eventId: assignedEvent._id, status: 'confirmed' });
    await Registration.create({ userId: p3._id, eventId: unassignedEvent._id, status: 'confirmed' });

    const searchRes = await req('GET', `/api/registrations?eventId=${assignedEvent._id}&search=Aarav&groupTeams=true`, { token: coordToken });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.registrations.length, 1);
    assert.equal(searchRes.body.registrations[0].userId.email, 'aarav@ldce.local');

    // Attempt to query unassigned event must fall back to assignedEvents only
    const scopeRes = await req('GET', `/api/registrations?eventId=${unassignedEvent._id}&search=Unassigned&groupTeams=true`, { token: coordToken });
    assert.equal(scopeRes.status, 200);
    assert.equal(scopeRes.body.registrations.length, 0);
  });
});

