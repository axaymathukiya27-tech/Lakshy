import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

process.env.JWT_SECRET = 'test-jwt-secret-phase02a1-r2';

const leaderId = '507f1f77bcf86cd799439011';
const memberA = { _id: '507f1f77bcf86cd799439021', name: 'Member A', email: 'a@test.local', role: 'participant', isActive: true };
const memberB = { _id: '507f1f77bcf86cd799439022', name: 'Member B', email: 'b@test.local', role: 'participant', isActive: true };
const leaderUser = { _id: leaderId, name: 'Leader', email: 'leader@test.local', role: 'participant', isActive: true };

// Stateful in-memory atomic store simulating MongoDB single-document atomicity
let teamState = { _id: '507f1f77bcf86cd799439099', eventId: 'paid-team-event', status: 'confirmed', inviteLock: false };
let teamMembers = [];
let registrations = [];
let otps = [];
let tickets = [];
let failNextTicket = false;

jest.unstable_mockModule('../models/User.js', () => ({
  default: {
    findById: jest.fn((id) => ({
      select: jest.fn().mockResolvedValue(id === leaderId ? leaderUser : null),
    })),
    findOne: jest.fn(({ email }) => {
      if (email === memberA.email) return Promise.resolve(memberA);
      if (email === memberB.email) return Promise.resolve(memberB);
      return Promise.resolve(null);
    }),
  },
}));

jest.unstable_mockModule('../models/Team.js', () => ({
  default: {
    findById: jest.fn(() => ({
      lean: jest.fn().mockResolvedValue({
        ...teamState,
        leaderId: { equals: (id) => String(id) === leaderId },
      }),
    })),
    findOneAndUpdate: jest.fn(async (filter, update) => {
      if (filter.$or && !update.$inc?.confirmedMemberCount && teamState.inviteLock) return null;
      if (update.$unset) {
        teamState.inviteLock = null;
        return { ...teamState };
      }
      if (update.$inc?.confirmedMemberCount) {
        if (teamState.inviteLock !== filter['inviteLock.ownerId'] || teamState.inviteFence !== filter.inviteFence) {
          return null;
        }
        teamState.confirmedMemberCount = (teamState.confirmedMemberCount || 0) + 1;
        return { ...teamState };
      }
      teamState.inviteFence = (teamState.inviteFence || 0) + 1;
      teamState.inviteLock = update.$set['inviteLock.ownerId'];
      return { ...teamState };
    }),
    findByIdAndUpdate: jest.fn(async (id, update) => {
      if (update?.$inc?.confirmedMemberCount) {
        teamState.confirmedMemberCount = Math.max(0, (teamState.confirmedMemberCount || 0) + update.$inc.confirmedMemberCount);
      }
      return { ...teamState };
    }),
    exists: jest.fn(async (filter) => {
      if (teamState.inviteLock === filter['inviteLock.ownerId'] && teamState.inviteFence === filter.inviteFence) {
        return { _id: teamState._id };
      }
      return null;
    }),
  },
}));

jest.unstable_mockModule('../models/TeamMember.js', () => ({
  default: {
    countDocuments: jest.fn(async () => teamMembers.length),
    create: jest.fn(async (doc) => {
      if (teamMembers.some((m) => m.userId === doc.userId)) {
        const err = new Error('Duplicate');
        err.code = 11000;
        throw err;
      }
      const rec = { _id: `tm-${teamMembers.length + 1}`, ...doc };
      teamMembers.push(rec);
      return rec;
    }),
    deleteOne: jest.fn(async ({ userId }) => {
      teamMembers = teamMembers.filter((m) => m.userId !== userId);
    }),
  },
}));

jest.unstable_mockModule('../models/Registration.js', () => ({
  default: {
    findOne: jest.fn((query) => {
      const found = registrations.find(
        (r) =>
          (!query.status || r.status === query.status) &&
          (r.userId === query.userId ||
            (typeof query.userId?.equals === 'function' && query.userId.equals(r.userId)))
      );
      return {
        lean: jest.fn().mockResolvedValue(found || null),
        then: (resolve) => resolve(found || null),
      };
    }),
    create: jest.fn(async (doc) => {
      const rec = { _id: `reg-${registrations.length + 1}`, status: 'confirmed', ...doc };
      registrations.push(rec);
      return rec;
    }),
    deleteOne: jest.fn(async ({ _id }) => {
      registrations = registrations.filter((r) => r._id !== _id);
    }),
  },
}));

jest.unstable_mockModule('../models/OtpVerification.js', () => ({
  default: {
    findOne: jest.fn((q) => ({
      select: jest.fn().mockResolvedValue(otps.find((o) => o.email === q.email && !o.isUsed) || null),
    })),
    findOneAndUpdate: jest.fn(async (q) => {
      const otp = otps.find((o) => o._id === q._id && !o.isUsed);
      if (!otp) return null;
      otp.isUsed = true;
      return otp;
    }),
    findByIdAndUpdate: jest.fn(async (id, update) => {
      const otp = otps.find((o) => o._id === id);
      if (otp && update.$set?.isUsed !== undefined) otp.isUsed = update.$set.isUsed;
      return otp;
    }),
    deleteOne: jest.fn(),
  },
}));

jest.unstable_mockModule('../services/ticketService.js', () => ({
  issueTicket: jest.fn(async (data) => {
    if (failNextTicket) {
      failNextTicket = false;
      throw new Error('Simulated ticket failure');
    }
    const t = { ticketId: `TKT-${tickets.length + 1}`, qrData: 'qr', ...data };
    tickets.push(t);
    return t;
  }),
}));

jest.unstable_mockModule('../services/eventConfig.service.js', () => ({
  getEventById: jest.fn(() => ({
    _id: 'paid-team-event',
    title: 'Paid Team Event',
    isRegistrationOpen: true,
    isPaid: true,
    teamSizeMax: 4,
  })),
  getAllEvents: jest.fn().mockReturnValue([]),
  getEventBySlug: jest.fn().mockReturnValue(null),
  populateEventRef: jest.fn((x) => x),
  populateEventRefMany: jest.fn((x) => x),
  getEnrichedEvent: jest.fn().mockReturnValue(null),
  getEventExtraFields: jest.fn().mockReturnValue([]),
  getNormalizedParticipationConfig: jest.fn(() => ({ mode: 'team_only', teamSizeMin: 2, teamSizeMax: 4 })),
  getNormalizedPricingConfig: jest.fn(() => ({ mode: 'per_team', perTeamAmount: 500 })),
  validateEventExtraFields: jest.fn().mockReturnValue([]),
}));

const { default: app } = await import('../app.js');
const leaderToken = jwt.sign({ id: leaderId }, process.env.JWT_SECRET);

describe('Phase 02A.1-R2 — Atomic Team Invite Concurrency & Rollback Tests', () => {
  beforeEach(async () => {
    const hash = await bcrypt.hash('123456', 10);
    teamState = { _id: '507f1f77bcf86cd799439099', eventId: 'paid-team-event', status: 'confirmed', inviteLock: false };
    teamMembers = [{ _id: 'tm-leader', userId: leaderId, status: 'confirmed' }];
    registrations = [{ _id: 'reg-leader', userId: leaderId, eventId: 'paid-team-event', teamId: teamState._id, status: 'confirmed', memberCount: 2 }];
    otps = [
      { _id: 'otp-a', email: memberA.email, otpHash: hash, isUsed: false, expiresAt: new Date(Date.now() + 60000), attempts: 0 },
      { _id: 'otp-b', email: memberB.email, otpHash: hash, isUsed: false, expiresAt: new Date(Date.now() + 60000), attempts: 0 },
    ];
    tickets = [];
    failNextTicket = false;
  });

  test('Two different invitations competing for 1 remaining paid slot: exactly 1 succeeds', async () => {
    const [resA, resB] = await Promise.all([
      request(app).post('/api/teams/invite/verify').set('Authorization', `Bearer ${leaderToken}`).send({
        teamId: teamState._id, memberEmail: memberA.email, otp: '123456',
      }),
      request(app).post('/api/teams/invite/verify').set('Authorization', `Bearer ${leaderToken}`).send({
        teamId: teamState._id, memberEmail: memberB.email, otp: '123456',
      }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses[0]).toBe(200);
    expect([402, 409]).toContain(statuses[1]);
    expect(teamMembers.length).toBe(2); // Leader + 1 member (never 3!)
    expect(tickets.length).toBe(1);
    expect(teamState.inviteLock).toBeNull();
  });

  test('Concurrent acceptance of the same OTP invitation: exactly 1 succeeds', async () => {
    const [res1, res2] = await Promise.all([
      request(app).post('/api/teams/invite/verify').set('Authorization', `Bearer ${leaderToken}`).send({
        teamId: teamState._id, memberEmail: memberA.email, otp: '123456',
      }),
      request(app).post('/api/teams/invite/verify').set('Authorization', `Bearer ${leaderToken}`).send({
        teamId: teamState._id, memberEmail: memberA.email, otp: '123456',
      }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses[0]).toBe(200);
    expect([400, 409]).toContain(statuses[1]);
    expect(teamMembers.length).toBe(2);
    expect(tickets.length).toBe(1);
  });

  test('Simulated ticket failure rolls back TeamMember & Registration and releases lock', async () => {
    failNextTicket = true;
    const res = await request(app)
      .post('/api/teams/invite/verify')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ teamId: teamState._id, memberEmail: memberA.email, otp: '123456' });

    expect(res.status).toBe(500);
    expect(teamMembers.length).toBe(1); // Rolled back!
    expect(registrations.length).toBe(1); // Rolled back!
    expect(tickets.length).toBe(0);
    expect(teamState.inviteLock).toBeNull();
  });
});

