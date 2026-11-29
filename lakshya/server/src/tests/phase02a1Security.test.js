import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { calculateLineItem } from '../services/pricing/pricingEngine.service.js';

process.env.JWT_SECRET = 'test-jwt-secret-phase02a1-r1';

const mockParticipant = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Test Participant',
  email: 'participant@test.local',
  role: 'participant',
  isActive: true,
};

const mockCoordinator = {
  _id: '507f1f77bcf86cd799439013',
  name: 'Test Coordinator',
  email: 'coord@test.local',
  role: 'coordinator',
  isActive: true,
};

const mockAdmin = {
  _id: '507f1f77bcf86cd799439012',
  name: 'Test Admin',
  email: 'admin@test.local',
  role: 'admin',
  isActive: true,
};

const mockMemberUser = {
  _id: '507f1f77bcf86cd799439014',
  name: 'Invited Member',
  email: 'member@test.local',
  role: 'participant',
  isActive: true,
};

const mockRegCreate = jest.fn().mockResolvedValue({ _id: 'reg-1', status: 'confirmed' });
const mockRegFindOne = jest.fn().mockResolvedValue(null);
const mockTeamCreate = jest.fn().mockResolvedValue({ _id: 'team-1' });
const mockTeamFindById = jest.fn();
const mockTeamMemberCreate = jest.fn().mockResolvedValue({ _id: 'tm-1' });
const mockTeamMemberCount = jest.fn().mockResolvedValue(1);
const mockIssueTicket = jest.fn().mockResolvedValue({ ticketId: 'TKT-TEST-1', qrData: 'qr-data' });
const mockOtpFindOne = jest.fn();

jest.unstable_mockModule('../models/User.js', () => ({
  default: {
    findById: jest.fn((id) => ({
      select: jest.fn().mockResolvedValue(
        id === mockAdmin._id
          ? mockAdmin
          : id === mockCoordinator._id
          ? mockCoordinator
          : id === mockParticipant._id
          ? mockParticipant
          : null
      ),
    })),
    findOne: jest.fn(({ email }) => {
      if (email === mockMemberUser.email) return Promise.resolve(mockMemberUser);
      return Promise.resolve(null);
    }),
  },
}));

jest.unstable_mockModule('../models/Registration.js', () => ({
  default: {
    countDocuments: jest.fn().mockResolvedValue(0),
    findOne: mockRegFindOne,
    create: mockRegCreate,
    deleteOne: jest.fn().mockResolvedValue({ deletedCount: 1 }),
  },
}));

jest.unstable_mockModule('../models/Team.js', () => ({
  default: {
    countDocuments: jest.fn().mockResolvedValue(0),
    create: mockTeamCreate,
    findById: mockTeamFindById,
    findOneAndUpdate: jest.fn().mockResolvedValue({ _id: 'team-1', inviteFence: 1, inviteLock: { ownerId: 'owner-1' } }),
    findByIdAndUpdate: jest.fn().mockResolvedValue({ _id: 'team-1' }),
    exists: jest.fn().mockResolvedValue({ _id: 'team-1' }),
  },
}));

jest.unstable_mockModule('../models/TeamMember.js', () => ({
  default: {
    findOne: jest.fn().mockResolvedValue(null),
    countDocuments: mockTeamMemberCount,
    create: mockTeamMemberCreate,
    deleteOne: jest.fn().mockResolvedValue({ deletedCount: 1 }),
  },
}));

jest.unstable_mockModule('../models/OtpVerification.js', () => ({
  default: {
    findOne: mockOtpFindOne,
    findOneAndUpdate: jest.fn().mockResolvedValue({ _id: 'otp-1', isUsed: true }),
    findByIdAndUpdate: jest.fn().mockResolvedValue({}),
    deleteOne: jest.fn().mockResolvedValue({}),
  },
}));

jest.unstable_mockModule('../models/AlumniSubmission.js', () => {
  const AlumniSubmission = {
    find: jest.fn(() => ({
      sort: jest.fn().mockResolvedValue([{ _id: 'alum-1', name: 'Alumni One' }]),
    })),
  };
  return { default: AlumniSubmission, AlumniSubmission };
});

jest.unstable_mockModule('../services/ticketService.js', () => ({
  issueTicket: mockIssueTicket,
}));

jest.unstable_mockModule('../services/eventConfig.service.js', () => ({
  getEventById: jest.fn((id) => {
    if (id === 'paid-event-1') {
      return {
        _id: 'paid-event-1',
        title: 'Paid Event',
        isRegistrationOpen: true,
        isPaid: true,
        registrationFee: 200,
        eventType: 'solo',
        participationConfig: { mode: 'individual_only' },
        pricingConfig: { mode: 'per_person', perPersonAmount: 200 },
      };
    }
    if (id === 'paid-team-event-1') {
      return {
        _id: 'paid-team-event-1',
        title: 'Paid Team Event',
        isRegistrationOpen: true,
        isPaid: true,
        registrationFee: 500,
        eventType: 'team',
        teamSizeMin: 2,
        teamSizeMax: 4,
        participationConfig: { mode: 'team_only', teamSizeMin: 2, teamSizeMax: 4 },
        pricingConfig: { mode: 'per_team', perTeamAmount: 500 },
      };
    }
    if (id === 'free-event-1') {
      return {
        _id: 'free-event-1',
        title: 'Free Event',
        isRegistrationOpen: true,
        isPaid: false,
        registrationFee: 0,
        eventType: 'solo',
        participationConfig: { mode: 'individual_only' },
        pricingConfig: { mode: 'free' },
      };
    }
    if (id === 'free-team-event-1') {
      return {
        _id: 'free-team-event-1',
        title: 'Free Team Event',
        isRegistrationOpen: true,
        isPaid: false,
        registrationFee: 0,
        eventType: 'team',
        teamSizeMin: 1,
        teamSizeMax: 4,
        participationConfig: { mode: 'team_only', teamSizeMin: 1, teamSizeMax: 4 },
        pricingConfig: { mode: 'free' },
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
  getNormalizedParticipationConfig: jest.fn((e) => e?.participationConfig || { mode: 'individual_only' }),
  getNormalizedPricingConfig: jest.fn((e) => e?.pricingConfig || { mode: 'free' }),
  validateEventExtraFields: jest.fn().mockReturnValue([]),
}));

const { default: app } = await import('../app.js');

const participantToken = jwt.sign({ id: mockParticipant._id }, process.env.JWT_SECRET);
const coordinatorToken = jwt.sign({ id: mockCoordinator._id }, process.env.JWT_SECRET);
const adminToken = jwt.sign({ id: mockAdmin._id }, process.env.JWT_SECRET);

describe('Phase 02A.1-R1 — Real-Module Security, Pricing & Upload Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRegFindOne.mockResolvedValue(null);
    mockTeamMemberCount.mockResolvedValue(1);
  });

  describe('R1-D: Real-module pricingEngine.service.js', () => {
    test('free mode returns subtotal 0', () => {
      const res = calculateLineItem({ pricingConfig: { mode: 'free' } }, { registrationMode: 'individual', memberCount: 1 });
      expect(res.subtotal).toBe(0);
    });

    test('per_person mode computes 2 * 150 = 300', () => {
      const res = calculateLineItem(
        { isPaid: true, registrationFee: 150, pricingConfig: { mode: 'per_person', perPersonAmount: 150 } },
        { registrationMode: 'team', memberCount: 2 }
      );
      expect(res.subtotal).toBe(300);
    });

    test('per_team mode computes flat 500 regardless of memberCount', () => {
      const res = calculateLineItem(
        { isPaid: true, pricingConfig: { mode: 'per_team', perTeamAmount: 500 } },
        { registrationMode: 'team', memberCount: 4 }
      );
      expect(res.subtotal).toBe(500);
    });

    test('slab mode selects matching slab for 3 members', () => {
      const res = calculateLineItem(
        {
          isPaid: true,
          pricingConfig: {
            mode: 'slab',
            slabs: [
              { minMembers: 1, maxMembers: 2, amount: 200, label: 'Duo' },
              { minMembers: 3, maxMembers: 4, amount: 350, label: 'Squad' },
            ],
          },
        },
        { registrationMode: 'team', memberCount: 3 }
      );
      expect(res.subtotal).toBe(350);
    });

    test('earlyBird pricing applies when now < deadline', () => {
      const future = new Date(Date.now() + 86400000).toISOString();
      const res = calculateLineItem(
        {
          isPaid: true,
          pricingConfig: {
            mode: 'per_team',
            perTeamAmount: 500,
            earlyBird: { enabled: true, deadline: future, mode: 'per_team', perTeamAmount: 300 },
          },
        },
        { registrationMode: 'team', memberCount: 2 }
      );
      expect(res.subtotal).toBe(300);
    });
  });

  describe('R1-E: coreMembers & alumni authorization + upload validation', () => {
    test('GET /api/core-members remains public (200)', async () => {
      const res = await request(app).get('/api/core-members');
      expect(res.status).toBe(200);
    });

    test('POST /api/core-members/import rejects unauthenticated (401)', async () => {
      const res = await request(app).post('/api/core-members/import');
      expect(res.status).toBe(401);
    });

    test('POST /api/core-members/import rejects coordinator (403)', async () => {
      const res = await request(app)
        .post('/api/core-members/import')
        .set('Authorization', `Bearer ${coordinatorToken}`);
      expect(res.status).toBe(403);
    });

    test('POST /api/core-members/import rejects missing file for admin (400)', async () => {
      const res = await request(app)
        .post('/api/core-members/import')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(400);
    });

    test('POST /api/core-members/import rejects unsupported extension (400)', async () => {
      const res = await request(app)
        .post('/api/core-members/import')
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('file', Buffer.from('binary'), 'malware.exe');
      expect(res.status).toBe(400);
    });

    test('POST /api/core-members/import rejects oversized file > 2MB (413)', async () => {
      const bigBuffer = Buffer.alloc(2 * 1024 * 1024 + 100, 'a');
      const res = await request(app)
        .post('/api/core-members/import')
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('file', bigBuffer, 'members.xlsx');
      expect(res.status).toBe(413);
    });

    test('GET /api/alumni/submissions allows admin (200) and rejects participant (403)', async () => {
      const resP = await request(app)
        .get('/api/alumni/submissions')
        .set('Authorization', `Bearer ${participantToken}`);
      expect(resP.status).toBe(403);

      const resA = await request(app)
        .get('/api/alumni/submissions')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(resA.status).toBe(200);
    });
  });

  describe('R1-B & R1-A: Paid registration & team-invite bypass prevention', () => {
    test('POST /api/registrations/solo rejects paid event (402) with no writes', async () => {
      const res = await request(app)
        .post('/api/registrations/solo')
        .set('Authorization', `Bearer ${participantToken}`)
        .send({ eventId: 'paid-event-1' });
      expect(res.status).toBe(402);
      expect(mockRegCreate).not.toHaveBeenCalled();
      expect(mockIssueTicket).not.toHaveBeenCalled();
    });

    test('POST /api/registrations/team rejects paid event (402) with no writes', async () => {
      const res = await request(app)
        .post('/api/registrations/team')
        .set('Authorization', `Bearer ${participantToken}`)
        .send({ eventId: 'paid-team-event-1', teamName: 'Alpha', memberCount: 2, members: [] });
      expect(res.status).toBe(402);
      expect(mockTeamCreate).not.toHaveBeenCalled();
      expect(mockRegCreate).not.toHaveBeenCalled();
      expect(mockIssueTicket).not.toHaveBeenCalled();
    });

    test('POST /api/registrations/solo allows free event (201)', async () => {
      const res = await request(app)
        .post('/api/registrations/solo')
        .set('Authorization', `Bearer ${participantToken}`)
        .send({ eventId: 'free-event-1' });
      expect(res.status).toBe(201);
      expect(mockRegCreate).toHaveBeenCalledTimes(1);
      expect(mockIssueTicket).toHaveBeenCalledTimes(1);
    });

    test('POST /api/teams/invite/verify rejects unpaid forming team on paid event (402)', async () => {
      const otpHash = await bcrypt.hash('123456', 10);
      mockTeamFindById.mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: '507f1f77bcf86cd799439099',
          eventId: 'paid-team-event-1',
          leaderId: { equals: (id) => String(id) === mockParticipant._id },
          status: 'forming',
        }),
      });
      mockOtpFindOne.mockReturnValue({
        select: jest.fn().mockResolvedValue({
          _id: 'otp-1',
          otpHash,
          expiresAt: new Date(Date.now() + 60000),
          attempts: 0,
        }),
      });

      const res = await request(app)
        .post('/api/teams/invite/verify')
        .set('Authorization', `Bearer ${participantToken}`)
        .send({ teamId: '507f1f77bcf86cd799439099', memberEmail: mockMemberUser.email, otp: '123456' });

      expect(res.status).toBe(402);
      expect(mockTeamMemberCreate).not.toHaveBeenCalled();
      expect(mockRegCreate).not.toHaveBeenCalled();
      expect(mockIssueTicket).not.toHaveBeenCalled();
    });

    test('POST /api/teams/invite/verify allows confirmed paid team within paid memberCount (200)', async () => {
      const otpHash = await bcrypt.hash('123456', 10);
      mockTeamFindById.mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: '507f1f77bcf86cd799439098',
          eventId: 'paid-team-event-1',
          leaderId: { equals: (id) => String(id) === mockParticipant._id },
          status: 'confirmed',
        }),
      });
      mockOtpFindOne.mockReturnValue({
        select: jest.fn().mockResolvedValue({
          _id: 'otp-2',
          otpHash,
          expiresAt: new Date(Date.now() + 60000),
          attempts: 0,
        }),
      });
      mockRegFindOne
        .mockResolvedValueOnce(null) // member not registered yet
        .mockReturnValueOnce({ lean: jest.fn().mockResolvedValue({ _id: 'leader-reg', status: 'confirmed', memberCount: 3 }) });
      mockTeamMemberCount.mockResolvedValue(1);

      const res = await request(app)
        .post('/api/teams/invite/verify')
        .set('Authorization', `Bearer ${participantToken}`)
        .send({ teamId: '507f1f77bcf86cd799439098', memberEmail: mockMemberUser.email, otp: '123456' });

      expect(res.status).toBe(200);
      expect(mockTeamMemberCreate).toHaveBeenCalledTimes(1);
      expect(mockRegCreate).toHaveBeenCalledTimes(1);
      expect(mockIssueTicket).toHaveBeenCalledTimes(1);
    });
  });
});
