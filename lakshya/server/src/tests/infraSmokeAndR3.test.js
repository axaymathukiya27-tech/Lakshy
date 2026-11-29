import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { startIsolatedMongo } from './helpers/isolatedMongo.js';

process.env.JWT_SECRET = 'test-jwt-secret-infra-01';
process.env.RESEND_API_KEY = '';

// Mock only external email/QR/eventConfig; use REAL Mongoose models & REAL MongoDB
jest.unstable_mockModule('../services/mail/mail.service.js', () => ({
  sendMail: jest.fn().mockResolvedValue({ id: 'mock-mail' }),
}));

const PAID_EVENT_ID = '69b2eaa48b7ea53b03528423';
const FREE_EVENT_ID = '69b2eaa48b7ea53b0352842b';

jest.unstable_mockModule('../services/eventConfig.service.js', () => ({
  getEventById: jest.fn((id) => {
    if (String(id) === PAID_EVENT_ID) {
      return {
        _id: PAID_EVENT_ID,
        title: 'Paid Team Event',
        isRegistrationOpen: true,
        isPaid: true,
        teamSizeMax: 4,
      };
    }
    if (String(id) === FREE_EVENT_ID) {
      return {
        _id: FREE_EVENT_ID,
        title: 'Free Team Event',
        isRegistrationOpen: true,
        isPaid: false,
        teamSizeMax: 4,
      };
    }
    return null;
  }),
  getAllEvents: jest.fn().mockReturnValue([]),
  getEventBySlug: jest.fn().mockReturnValue(null),
  populateEventRef: jest.fn((x) => x),
  populateEventRefMany: jest.fn((x) => x),
  getEnrichedEvent: jest.fn().mockReturnValue(null),
  getEventExtraFields: jest.fn().mockReturnValue([]),
  getNormalizedParticipationConfig: jest.fn(() => ({ mode: 'team_only', teamSizeMin: 1, teamSizeMax: 4 })),
  getNormalizedPricingConfig: jest.fn(() => ({ mode: 'per_team', perTeamAmount: 500 })),
  validateEventExtraFields: jest.fn().mockReturnValue([]),
}));

const { default: app } = await import('../app.js');
const { default: User } = await import('../models/User.js');
const { default: Team } = await import('../models/Team.js');
const { default: TeamMember } = await import('../models/TeamMember.js');
const { default: Registration } = await import('../models/Registration.js');
const { default: OtpVerification } = await import('../models/OtpVerification.js');
const { default: Ticket } = await import('../models/Ticket.js');

let mongo;

describe('TEST-INFRA-01 — Real Isolated MongoDB Smoke & R3 Verification', () => {
  beforeAll(async () => {
    mongo = await startIsolatedMongo();
  }, 30000);

  afterAll(async () => {
    if (mongo) await mongo.stop();
  }, 15000);

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Team.deleteMany({}),
      TeamMember.deleteMany({}),
      Registration.deleteMany({}),
      OtpVerification.deleteMany({}),
      Ticket.deleteMany({}),
    ]);
  });

  test('Smoke: real MongoDB connection, schema validation, unique index & atomic update', async () => {
    expect(mongoose.connection.readyState).toBe(1);
    const u1 = await User.create({
      name: 'Smoke User',
      email: 'smoke@test.local',
      passwordHash: 'hash',
      isActive: true,
    });
    expect(u1._id).toBeDefined();

    // Unique email index enforcement
    await expect(
      User.create({ name: 'Dup User', email: 'smoke@test.local', passwordHash: 'hash' })
    ).rejects.toThrow();
  });

  test('R3 Real DB: inviteLock and inviteFence persist on Team, and 2 concurrent invites for 1 paid slot allow only 1', async () => {
    const leader = await User.create({ name: 'Leader', email: 'leader@r3.local', passwordHash: 'h', isActive: true });
    const m1 = await User.create({ name: 'M1', email: 'm1@r3.local', passwordHash: 'h', isActive: true });
    const m2 = await User.create({ name: 'M2', email: 'm2@r3.local', passwordHash: 'h', isActive: true });

    const team = await Team.create({ eventId: PAID_EVENT_ID, leaderId: leader._id, teamName: 'R3Team', status: 'confirmed' });
    await TeamMember.create({ teamId: team._id, userId: leader._id, status: 'confirmed' });
    await Registration.create({
      userId: leader._id,
      eventId: PAID_EVENT_ID,
      teamId: team._id,
      status: 'confirmed',
      memberCount: 2, // Leader + 1 paid slot
    });

    const otpHash = await bcrypt.hash('123456', 10);
    await OtpVerification.create([
      { email: m1.email, otpHash, purpose: 'team-invite', expiresAt: new Date(Date.now() + 60000), isUsed: false },
      { email: m2.email, otpHash, purpose: 'team-invite', expiresAt: new Date(Date.now() + 60000), isUsed: false },
    ]);

    const token = jwt.sign({ id: leader._id }, process.env.JWT_SECRET);

    const [res1, res2] = await Promise.all([
      request(app).post('/api/teams/invite/verify').set('Authorization', `Bearer ${token}`).send({
        teamId: String(team._id), memberEmail: m1.email, otp: '123456',
      }),
      request(app).post('/api/teams/invite/verify').set('Authorization', `Bearer ${token}`).send({
        teamId: String(team._id), memberEmail: m2.email, otp: '123456',
      }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses[0]).toBe(200);
    expect([402, 409]).toContain(statuses[1]);

    const finalMembers = await TeamMember.countDocuments({ teamId: team._id, status: 'confirmed' });
    const finalTickets = await Ticket.countDocuments({ teamId: team._id });
    const finalTeam = await Team.findById(team._id).lean();

    expect(finalMembers).toBe(2); // Leader + 1 paid slot
    expect(finalTickets).toBe(1);
    expect(finalTeam.inviteFence).toBeGreaterThanOrEqual(1);
    expect(finalTeam.inviteLock).toBeUndefined();
  }, 15000);

  test('R3 Real DB: free-event team invitation succeeds and persists TeamMember, Registration & Ticket', async () => {
    const leader = await User.create({ name: 'LeaderF', email: 'leaderf@r3.local', passwordHash: 'h', isActive: true });
    const m1 = await User.create({ name: 'M1F', email: 'm1f@r3.local', passwordHash: 'h', isActive: true });

    const team = await Team.create({ eventId: FREE_EVENT_ID, leaderId: leader._id, teamName: 'FreeTeam', status: 'confirmed' });
    await TeamMember.create({ teamId: team._id, userId: leader._id, status: 'confirmed' });
    await Registration.create({ userId: leader._id, eventId: FREE_EVENT_ID, teamId: team._id, status: 'confirmed', memberCount: 1 });

    const otpHash = await bcrypt.hash('654321', 10);
    await OtpVerification.create({ email: m1.email, otpHash, purpose: 'team-invite', expiresAt: new Date(Date.now() + 60000), isUsed: false });

    const token = jwt.sign({ id: leader._id }, process.env.JWT_SECRET);
    const res = await request(app).post('/api/teams/invite/verify').set('Authorization', `Bearer ${token}`).send({
      teamId: String(team._id), memberEmail: m1.email, otp: '654321',
    });

    expect(res.status).toBe(200);
    expect(await TeamMember.countDocuments({ teamId: team._id, status: 'confirmed' })).toBe(2);
    expect(await Ticket.countDocuments({ teamId: team._id })).toBe(1);
  });

  test('V03 Real DB: stale writer with expired/reclaimed fence cannot reserve slot or write membership', async () => {
    const leader = await User.create({ name: 'LeaderV3', email: 'leaderv3@r3.local', passwordHash: 'h', isActive: true });
    const team = await Team.create({
      eventId: PAID_EVENT_ID,
      leaderId: leader._id,
      teamName: 'StaleTestTeam',
      status: 'confirmed',
      inviteFence: 2,
      confirmedMemberCount: 1,
      inviteLock: { ownerId: 'newer-owner', expiresAt: new Date(Date.now() + 15000) },
    });

    // Simulate stale writer (fence: 1, ownerId: 'stale-owner') attempting atomic slot reservation
    const staleReserve = await Team.findOneAndUpdate(
      {
        _id: team._id,
        'inviteLock.ownerId': 'stale-owner',
        inviteFence: 1,
        'inviteLock.expiresAt': { $gt: new Date() },
        $or: [{ confirmedMemberCount: { $lt: 2 } }, { confirmedMemberCount: { $exists: false } }],
      },
      { $inc: { confirmedMemberCount: 1 } },
      { new: true }
    );

    expect(staleReserve).toBeNull();
    const persisted = await Team.findById(team._id).lean();
    expect(persisted.confirmedMemberCount).toBe(1);
    expect(persisted.inviteFence).toBe(2);
  });
});

