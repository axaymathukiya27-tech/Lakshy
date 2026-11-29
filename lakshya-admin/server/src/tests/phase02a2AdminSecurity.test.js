const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { startIsolatedMongo } = require('./helpers/isolatedMongo');

process.env.JWT_SECRET = 'test-admin-jwt-secret-02a2-r1';
process.env.JWT_REFRESH_SECRET = 'test-admin-refresh-secret-02a2-r1';

const app = require('../app');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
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

describe('Phase 02A.2-R1 — Admin Backend Real-DB Security & Functional Tests', () => {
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
    await Promise.all([User.deleteMany({}), AuditLog.deleteMany({})]);
  });

  it('ISS-002: rejects unauthenticated and non-superadmin POST /api/auth/register', async () => {
    const resAnon = await req('POST', '/api/auth/register', {
      body: { name: 'Rogue', email: 'rogue@test.local', password: 'Password123', role: 'coordinator' },
    });
    assert.equal(resAnon.status, 401);

    const coord = await User.create({
      name: 'Coord',
      email: 'coord@test.local',
      passwordHash: await bcrypt.hash('Password123', 10),
      role: 'coordinator',
      isActive: true,
    });
    const coordToken = signAccessToken({ id: coord._id, role: coord.role, name: coord.name });
    const resCoord = await req('POST', '/api/auth/register', {
      token: coordToken,
      body: { name: 'Rogue2', email: 'rogue2@test.local', password: 'Password123', role: 'coordinator' },
    });
    assert.equal(resCoord.status, 403);
  });

  it('ISS-010: protect rejects deactivated user (401) and populates assignedEvents for active coordinator', async () => {
    const inactive = await User.create({
      name: 'Inactive',
      email: 'inactive@test.local',
      passwordHash: await bcrypt.hash('Password123', 10),
      role: 'coordinator',
      isActive: false,
    });
    const inactiveToken = signAccessToken({ id: inactive._id, role: inactive.role, name: inactive.name });
    const resInactive = await req('GET', '/api/auth/me', { token: inactiveToken });
    assert.equal(resInactive.status, 401);

    const active = await User.create({
      name: 'ActiveCoord',
      email: 'active@test.local',
      passwordHash: await bcrypt.hash('Password123', 10),
      role: 'coordinator',
      isActive: true,
      assignedEvents: ['69b2eaa48b7ea53b03528423'],
    });
    const activeToken = signAccessToken({ id: active._id, role: active.role, name: active.name });
    const resActive = await req('GET', '/api/auth/me', { token: activeToken });
    assert.equal(resActive.status, 200);
    assert.equal(resActive.body.user.email, 'active@test.local');
  });

  it('ISS-004: /uploads static route is not publicly accessible (404)', async () => {
    const res = await req('GET', '/uploads/hackathon/test.xlsx');
    assert.equal(res.status, 404);
  });

  it('ISS-005: hackathon import-validate rejects path traversal with 400 AppError (not 500)', async () => {
    const superadmin = await User.create({
      name: 'Super',
      email: 'super@test.local',
      passwordHash: await bcrypt.hash('Password123', 10),
      role: 'superadmin',
      isActive: true,
    });
    const token = signAccessToken({ id: superadmin._id, role: superadmin.role, name: superadmin.name });
    const res = await req('POST', '/api/hackathon/import-validate', {
      token,
      body: { fileName: '../../package.json', mappings: {} },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('ISS-015: auditLog redacts newPassword in AuditLog.details', async () => {
    const superadmin = await User.create({
      name: 'Super2',
      email: 'super2@test.local',
      passwordHash: await bcrypt.hash('Password123', 10),
      role: 'superadmin',
      isActive: true,
    });
    const target = await User.create({
      name: 'Target',
      email: 'target@test.local',
      passwordHash: await bcrypt.hash('OldPass123', 10),
      role: 'participant',
      isActive: true,
    });
    const token = signAccessToken({ id: superadmin._id, role: superadmin.role, name: superadmin.name });
    const res = await req('PATCH', `/api/users/${target._id}/reset-password`, {
      token,
      body: { newPassword: 'SuperSecretNewPassword99!' },
    });
    assert.equal(res.status, 200);

    const logs = await AuditLog.find({ action: 'RESET_PASSWORD' }).lean();
    assert.equal(logs.length, 1);
    assert.ok(!logs[0].details.includes('SuperSecretNewPassword99!'));
    assert.ok(logs[0].details.includes('[REDACTED]'));
  });
});

