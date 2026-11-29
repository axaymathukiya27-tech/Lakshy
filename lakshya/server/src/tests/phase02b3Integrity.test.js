import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { startIsolatedMongo } from './helpers/isolatedMongo.js';

process.env.JWT_SECRET = 'test-jwt-secret-phase02b3';
process.env.RESEND_API_KEY = '';

let failNextTicket = false;

jest.unstable_mockModule('../services/mail/mail.service.js', () => ({
  sendMail: jest.fn().mockResolvedValue({ id: 'mock-mail' }),
}));

jest.unstable_mockModule('qrcode', () => ({
  default: {
    toDataURL: jest.fn(async () => {
      if (failNextTicket) {
        failNextTicket = false;
        throw new Error('Simulated DB/QR ticket failure');
      }
      return 'data:image/png;base64,mockqr';
    }),
  },
}));

const PAID_EVENT_ID = '69b2eaa48b7ea53b03528423';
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
const { reconcileAllTeams, recoverInterruptedTeamInvite } = await import('../services/teamConsistency.service.js');

let mongo;

describe('Phase 02B.3 — Real MongoDB Data Integrity, Rollback & Recovery', () => {
  beforeAll(async () => {
    mongo = await startIsolatedMongo();
  }, 30000);

  afterAll(async () => {
    if (mongo) await mongo.stop();
  }, 15000);

  beforeEach(async () => {
    failNextTicket = false;
    await Promise.all([
      User.deleteMany({}),
      Team.deleteMany({}),
      TeamMember.deleteMany({}),
      Registration.deleteMany({}),
      OtpVerification.deleteMany({}),
      Ticket.deleteMany({}),
    ]);
  });

  test('R4-D1: reconcileAllTeams dryRun & idempotent backfill on historical team', async () => {
    const leader = await User.create({ name: 'L1', email: 'l1@b3.local', passwordHash: 'h', isActive: true });
    const m1 = await User.create({ name: 'M1', email: 'm1@b3.local', passwordHash: 'h', isActive: true });
    const team = await Team.create({ eventId: PAID_EVENT_ID, leaderId: leader._id, teamName: 'HistTeam', status: 'confirmed', confirmedMemberCount: 0 });
    await TeamMember.create([
      { teamId: team._id, userId: leader._id, status: 'confirmed' },
      { teamId: team._id, userId: m1._id, status: 'confirmed' },
    ]);

    const dry = await reconcileAllTeams({ dryRun: true });
    expect(dry.mismatched).toBe(1);
    expect(dry.updated).toBe(0);
    expect((await Team.findById(team._id).lean()).confirmedMemberCount).toBe(0);

    const applied = await reconcileAllTeams({ dryRun: false });
    expect(applied.updated).toBe(1);
    expect((await Team.findById(team._id).lean()).confirmedMemberCount).toBe(2);

    const repeat = await reconcileAllTeams({ dryRun: false });
    expect(repeat.mismatched).toBe(0);
    expect(repeat.updated).toBe(0);
  });

  test('R4-D3: Real DB rollback on issueTicket failure restores TeamMember, Registration, OTP & confirmedMemberCount, allowing retry', async () => {
    const leader = await User.create({ name: 'L2', email: 'l2@b3.local', passwordHash: 'h', isActive: true });
    const m1 = await User.create({ name: 'M2', email: 'm2@b3.local', passwordHash: 'h', isActive: true });
    const team = await Team.create({ eventId: PAID_EVENT_ID, leaderId: leader._id, teamName: 'RbTeam', status: 'confirmed', confirmedMemberCount: 1 });
    await TeamMember.create({ teamId: team._id, userId: leader._id, status: 'confirmed' });
    await Registration.create({ userId: leader._id, eventId: PAID_EVENT_ID, teamId: team._id, status: 'confirmed', memberCount: 2 });

    const otpHash = await bcrypt.hash('123456', 10);
    await OtpVerification.create({ email: m1.email, otpHash, purpose: 'team-invite', expiresAt: new Date(Date.now() + 60000), isUsed: false });

    const token = jwt.sign({ id: leader._id }, process.env.JWT_SECRET);
    failNextTicket = true;

    const failRes = await request(app).post('/api/teams/invite/verify').set('Authorization', `Bearer ${token}`).send({
      teamId: String(team._id), memberEmail: m1.email, otp: '123456',
    });
    expect(failRes.status).toBe(500);
    expect(await TeamMember.countDocuments({ teamId: team._id })).toBe(1);
    expect(await Registration.countDocuments({ teamId: team._id })).toBe(1);
    expect((await OtpVerification.findOne({ email: m1.email }).lean()).isUsed).toBe(false);
    expect((await Team.findById(team._id).lean()).confirmedMemberCount).toBe(1);

    const retryRes = await request(app).post('/api/teams/invite/verify').set('Authorization', `Bearer ${token}`).send({
      teamId: String(team._id), memberEmail: m1.email, otp: '123456',
    });
    expect(retryRes.status).toBe(200);
    expect(await TeamMember.countDocuments({ teamId: team._id })).toBe(2);
    expect(await Ticket.countDocuments({ teamId: team._id })).toBe(1);
    expect((await Team.findById(team._id).lean()).confirmedMemberCount).toBe(2);
  }, 15000);

  test('R4-D4: recoverInterruptedTeamInvite reclaims expired lock, increments fence & reconciles count', async () => {
    const leader = await User.create({ name: 'L3', email: 'l3@b3.local', passwordHash: 'h', isActive: true });
    const team = await Team.create({
      eventId: PAID_EVENT_ID,
      leaderId: leader._id,
      teamName: 'RecTeam',
      status: 'confirmed',
      inviteFence: 3,
      confirmedMemberCount: 5,
      inviteLock: { ownerId: 'crashed-proc', expiresAt: new Date(Date.now() - 5000) },
    });
    await TeamMember.create({ teamId: team._id, userId: leader._id, status: 'confirmed' });

    const rec = await recoverInterruptedTeamInvite(team._id);
    expect(rec.reclaimedLock).toBe(true);
    expect(rec.actualCount).toBe(1);

    const after = await Team.findById(team._id).lean();
    expect(after.inviteFence).toBe(4);
    expect(after.inviteLock).toBeUndefined();
    expect(after.confirmedMemberCount).toBe(1);
  });
});
