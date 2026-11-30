import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import { startIsolatedMongo } from './helpers/isolatedMongo.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-checkpoint-e';
process.env.FRONTEND_URL = 'http://localhost:5173';

const { default: app } = await import('../app.js');
const { InterestRegistration } = await import('../models/InterestRegistration.js');

let mongo;
let server;
let baseUrl;

const postInterest = async (body, ip = '10.0.0.1') => {
  const res = await fetch(`${baseUrl}/api/interest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-For': ip,
    },
    body: JSON.stringify(body),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, body: json };
};

const validPayload = (overrides = {}) => ({
  fullName: 'Aarav Patel',
  email: 'Aarav.Patel@LDCE.ac.in',
  phone: '+91 98765-43210',
  institution: 'L. D. College of Engineering',
  branch: 'Computer Engineering',
  academicYear: '3rd Year',
  consent: true,
  reality: 'above',
  ...overrides,
});

describe('Checkpoint E — Public Interest Registration Security & Functional Tests', () => {
  beforeAll(async () => {
    mongo = await startIsolatedMongo();
    await InterestRegistration.syncIndexes();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  }, 30000);

  afterAll(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongo) await mongo.stop();
  });

  beforeEach(async () => {
    await InterestRegistration.deleteMany({});
  });

  test('accepts valid registration, normalizes email/phone, sets consentAt, and persists to DB', async () => {
    const res = await postInterest(validPayload(), '10.0.1.1');
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe('aarav.patel@ldce.ac.in');
    expect(res.body.data.consent).toBe(true);
    expect(res.body.data.consentAt).toBeTruthy();

    const stored = await InterestRegistration.findOne({ email: 'aarav.patel@ldce.ac.in' }).lean();
    expect(stored).toBeTruthy();
    expect(stored.phone).toBe('9876543210');
    expect(stored.source.reality).toBe('above');
  });

  test('rejects missing required fields and consent=false with 400', async () => {
    const resMissing = await postInterest({ fullName: 'Only Name' }, '10.0.1.2');
    expect(resMissing.status).toBe(400);
    expect(resMissing.body.success).toBe(false);

    const resNoConsent = await postInterest(validPayload({ consent: false }), '10.0.1.3');
    expect(resNoConsent.status).toBe(400);
  });

  test('rejects invalid email and invalid phone', async () => {
    const badEmail = await postInterest(validPayload({ email: 'not-an-email' }), '10.0.1.4');
    expect(badEmail.status).toBe(400);

    const badPhone = await postInterest(validPayload({ phone: '12345' }), '10.0.1.5');
    expect(badPhone.status).toBe(400);
  });

  test('rejects excessively long input and unexpected fields', async () => {
    const tooLong = await postInterest(validPayload({ fullName: 'A'.repeat(105) }), '10.0.1.6');
    expect(tooLong.status).toBe(400);

    const extraField = await postInterest(validPayload({ role: 'admin', isAdmin: true }), '10.0.1.7');
    expect(extraField.status).toBe(400);
  });

  test('rejects NoSQL injection payloads and unsafe markup', async () => {
    const nosql = await postInterest(validPayload({ email: { $gt: '' } }), '10.0.1.8');
    expect(nosql.status).toBe(400);

    const xss = await postInterest(validPayload({ fullName: '<script>alert(1)</script>' }), '10.0.1.9');
    expect(xss.status).toBe(400);
  });

  test('enforces duplicate registration policy (409) and handles concurrent duplicates safely', async () => {
    const first = await postInterest(validPayload(), '10.0.2.1');
    expect(first.status).toBe(201);

    const dup = await postInterest(validPayload({ email: 'AARAV.PATEL@ldce.ac.in', reality: 'below' }), '10.0.2.2');
    expect(dup.status).toBe(409);
    expect(dup.body.success).toBe(false);

    // Concurrent burst on a fresh email
    const burst = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        postInterest(validPayload({ email: 'concurrent@ldce.ac.in' }), `10.0.3.${i + 1}`)
      )
    );
    const created = burst.filter((r) => r.status === 201);
    const conflicts = burst.filter((r) => r.status === 409);
    expect(created.length).toBe(1);
    expect(conflicts.length).toBe(4);
    expect(await InterestRegistration.countDocuments({ email: 'concurrent@ldce.ac.in' })).toBe(1);
  });

  test('does not expose public GET /api/interest', async () => {
    const res = await fetch(`${baseUrl}/api/interest`);
    expect(res.status).toBe(404);
  });

  test('enforces rate limiting (429) on repeated requests from same IP', async () => {
    const ip = '10.0.9.99';
    let lastStatus = 200;
    for (let i = 0; i < 12; i++) {
      const r = await postInterest(validPayload({ email: `ratelimit${i}@ldce.ac.in` }), ip);
      lastStatus = r.status;
    }
    expect(lastStatus).toBe(429);
  });

  test('returns safe 500 error on database failure without leaking stack trace', async () => {
    const spy = jest.spyOn(InterestRegistration, 'create').mockRejectedValueOnce(new Error('Simulated DB outage'));
    const res = await postInterest(validPayload({ email: 'dbfail@ldce.ac.in' }), '10.0.4.1');
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(JSON.stringify(res.body)).not.toContain('Simulated DB outage');
  });
});
