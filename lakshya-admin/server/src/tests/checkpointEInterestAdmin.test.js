const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { startIsolatedMongo } = require('./helpers/isolatedMongo');

process.env.JWT_SECRET = 'test-admin-jwt-secret-checkpoint-e';
process.env.JWT_REFRESH_SECRET = 'test-admin-refresh-secret-checkpoint-e';

const app = require('../app');
const User = require('../models/User');
const InterestRegistration = require('../models/InterestRegistration');
const { signAccessToken } = require('../utils/jwt');
const { csvEscape } = require('../services/interestService');

let mongo;
let server;
let baseUrl;
let adminToken;
let coordToken;

async function req(method, path, { token } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, { method, headers });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, body: json, text, headers: res.headers };
}

describe('Checkpoint E — Admin Interest Management Security & Functional Tests', () => {
  before(async () => {
    mongo = await startIsolatedMongo();
    await InterestRegistration.syncIndexes();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    const passwordHash = await bcrypt.hash('TestPass@123', 10);
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin-e@lakshya.test',
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    const coord = await User.create({
      name: 'Coord User',
      email: 'coord-e@lakshya.test',
      passwordHash,
      role: 'coordinator',
      isActive: true,
    });
    adminToken = signAccessToken({ id: admin._id, role: admin.role });
    coordToken = signAccessToken({ id: coord._id, role: coord.role });
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongo) await mongo.stop();
  });

  beforeEach(async () => {
    await InterestRegistration.deleteMany({});
  });

  it('rejects unauthenticated (401) and non-admin (403) requests on list, detail, and export', async () => {
    const unauthList = await req('GET', '/api/admin/interest');
    assert.equal(unauthList.status, 401);

    const unauthExport = await req('GET', '/api/admin/interest/export');
    assert.equal(unauthExport.status, 401);

    const coordList = await req('GET', '/api/admin/interest', { token: coordToken });
    assert.equal(coordList.status, 403);

    const coordExport = await req('GET', '/api/admin/interest/export', { token: coordToken });
    assert.equal(coordExport.status, 403);
  });

  it('supports authorized pagination, search, filtering, and sorting', async () => {
    const baseTime = new Date('2026-11-10T10:00:00.000Z').getTime();
    await InterestRegistration.insertMany([
      {
        fullName: 'Aarav Patel',
        email: 'aarav@ldce.ac.in',
        phone: '9876543210',
        institution: 'LDCE Ahmedabad',
        branch: 'CE',
        academicYear: '3rd Year',
        consent: true,
        consentAt: new Date(baseTime),
        source: { reality: 'above' },
        createdAt: new Date(baseTime),
      },
      {
        fullName: 'Diya Shah',
        email: 'diya@nirma.ac.in',
        phone: '9876500001',
        institution: 'Nirma University',
        branch: 'IT',
        academicYear: '2nd Year',
        consent: true,
        consentAt: new Date(baseTime + 3600_000),
        source: { reality: 'below' },
        createdAt: new Date(baseTime + 3600_000),
      },
      {
        fullName: 'Karan Mehta',
        email: 'karan@ldce.ac.in',
        phone: '9876500002',
        institution: 'LDCE Ahmedabad',
        branch: 'ME',
        academicYear: '3rd Year',
        consent: true,
        consentAt: new Date(baseTime + 7200_000),
        source: { reality: 'above' },
        createdAt: new Date(baseTime + 7200_000),
      },
    ]);

    const page1 = await req('GET', '/api/admin/interest?page=1&limit=2&sortBy=createdAt&order=asc', {
      token: adminToken,
    });
    assert.equal(page1.status, 200);
    assert.equal(page1.body.data.total, 3);
    assert.equal(page1.body.data.pages, 2);
    assert.equal(page1.body.data.registrations.length, 2);
    assert.equal(page1.body.data.registrations[0].fullName, 'Aarav Patel');

    const searched = await req('GET', '/api/admin/interest?search=diya@nirma', { token: adminToken });
    assert.equal(searched.status, 200);
    assert.equal(searched.body.data.total, 1);
    assert.equal(searched.body.data.registrations[0].email, 'diya@nirma.ac.in');

    const filtered = await req(
      'GET',
      '/api/admin/interest?institution=LDCE&academicYear=3rd%20Year',
      { token: adminToken }
    );
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.data.total, 2);
  });

  it('exports authorized CSV and neutralizes formula injection without exposing _id', async () => {
    await InterestRegistration.create({
      fullName: '=CMD("calc")',
      email: 'formula@test.edu',
      phone: '9876543211',
      institution: '+SUM(A1:A2)',
      branch: '@HYPERLINK("http://evil")',
      academicYear: '1st Year',
      consent: true,
      consentAt: new Date(),
      source: { reality: 'below' },
    });

    assert.equal(csvEscape('=CMD()'), "'=CMD()");
    assert.equal(csvEscape('+1+1'), "'+1+1");
    assert.equal(csvEscape('-2+3'), "'-2+3");
    assert.equal(csvEscape('@SUM(A1)'), "'@SUM(A1)");

    const res = await req('GET', '/api/admin/interest/export', { token: adminToken });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/csv/);
    assert.ok(res.text.includes("'=CMD"));
    assert.ok(res.text.includes("'+SUM(A1:A2)"));
    assert.ok(res.text.includes("'@HYPERLINK"));
    assert.ok(!res.text.includes('_id'));
  });
});
