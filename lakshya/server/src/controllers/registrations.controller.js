import bcrypt from 'bcryptjs';
import Registration from '../models/Registration.js';
import Team from '../models/Team.js';
import TeamMember from '../models/TeamMember.js';
import User from '../models/User.js';
import OtpVerification from '../models/OtpVerification.js';
import { issueTicket } from '../services/ticketService.js';
import { generateOTP } from '../utils/generateOTP.js';
import { success, error } from '../utils/response.js';
import logger from '../config/logger.js';
import { sendMail } from '../services/mail/mail.service.js';
import { EMAIL_TYPES } from '../services/mail/mail.config.js';
import { getEventById, populateEventRefMany } from '../services/eventConfig.service.js';
import { validateRegistrationInput } from '../services/pricing/registrationValidator.service.js';
import { calculateLineItem } from '../services/pricing/pricingEngine.service.js';

const OTP_EXPIRES_MINUTES = 10;
const OTP_MAX_RETRIES = 5;

/**
 * POST /registrations/solo
 * Individual registration route — now uses the generic validator + pricing engine.
 */
export const soloRegister = async (req, res, next) => {
  try {
    const { eventId, registrationData } = req.body;
    const userId = req.user._id;

    const event = getEventById(eventId);
    if (!event) return error(res, 'Event not found', 404);

    const capacityCount = await Registration.countDocuments({ eventId, status: { $ne: 'cancelled' } });
    const teamCount = await Team.countDocuments({ eventId, status: { $ne: 'cancelled' } });

    const input = {
      registrationMode: 'individual',
      memberCount: 1,
      members: [],
      extraFields: registrationData || {},
    };

    const { valid, errors: validErrors } = validateRegistrationInput(event, input, { 
      currentCapacityCount: capacityCount,
      currentTeamCount: teamCount 
    });
    if (!valid) return error(res, 'Registration validation failed', 400, validErrors);

    const existingReg = await Registration.findOne({ userId, eventId, status: { $ne: 'cancelled' } });
    if (existingReg) return error(res, 'You are already registered for this event', 409);

    const pricingSnapshot = calculateLineItem(event, input);
    if (pricingSnapshot.subtotal > 0) {
      return error(res, 'Paid event registration requires checkout payment', 402);
    }

    let registration;
    try {
      registration = await Registration.create({
        userId,
        eventId,
        registrationMode: 'individual',
        memberCount: 1,
        pricingSnapshot,
        registrationData: registrationData || {},
      });
    } catch (dbErr) {
      if (dbErr.code === 11000) return error(res, 'You are already registered for this event', 409);
      throw dbErr;
    }

    const ticket = await issueTicket({
      userId,
      eventId,
      registrationId: registration._id,
      teamId: null,
      userEmail: req.user.email,
      userName: req.user.name,
      eventName: event.title,
    });

    logger.info(`Solo registration: user=${userId} event=${eventId}`);

    return success(
      res,
      { registration, ticket: { ticketId: ticket.ticketId, qrData: ticket.qrData } },
      'Successfully registered for event',
      201
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /registrations/team
 * Team registration route — now uses the generic validator + pricing engine.
 */
export const teamRegister = async (req, res, next) => {
  try {
    const { eventId, teamName, registrationData, members = [] } = req.body;
    const leaderId = req.user._id;

    const event = getEventById(eventId);
    if (!event) return error(res, 'Event not found', 404);

    const capacityCount = await Registration.countDocuments({ eventId, status: { $ne: 'cancelled' } });
    const teamCount = await Team.countDocuments({ eventId, status: { $ne: 'cancelled' } });
    const memberCount = 1 + (members?.length || 0);

    const input = {
      registrationMode: 'team',
      memberCount,
      members,
      extraFields: registrationData || {},
    };

    const { valid, errors: validErrors } = validateRegistrationInput(event, input, { 
      currentCapacityCount: capacityCount,
      currentTeamCount: teamCount 
    });
    if (!valid) return error(res, 'Registration validation failed', 400, validErrors);

    const leaderReg = await Registration.findOne({ userId: leaderId, eventId, status: { $ne: 'cancelled' } });
    if (leaderReg) return error(res, 'You are already registered for this event', 409);

    if (!teamName || !teamName.trim()) return error(res, 'Team name is required', 400);

    const pricingSnapshot = calculateLineItem(event, input);
    if (pricingSnapshot.subtotal > 0) {
      return error(res, 'Paid event registration requires checkout payment', 402);
    }

    const team = await Team.create({ eventId, leaderId, teamName: teamName.trim() });

    const registration = await Registration.create({
      userId: leaderId,
      eventId,
      teamId: team._id,
      registrationMode: 'team',
      memberCount,
      pricingSnapshot,
      registrationData: registrationData || {},
      status: 'confirmed', // Assuming manual team registration is confirmed immediately
    });

    // Idempotent TeamMember logic for leader
    const existingLeaderMem = await TeamMember.findOne({ teamId: team._id, userId: leaderId });
    if (!existingLeaderMem) {
      await TeamMember.create({ teamId: team._id, userId: leaderId, status: 'confirmed' });
    }

    const leaderTicket = await issueTicket({
      userId: leaderId,
      eventId,
      registrationId: registration._id,
      teamId: team._id,
      userEmail: req.user.email,
      userName: req.user.name,
      eventName: event.title,
    });

    // Handle additional members
    for (const memberId of members) {
      const member = await User.findById(memberId).select('name email').lean();
      if (!member) continue;

      const memReg = await Registration.create({
        userId: memberId,
        eventId,
        teamId: team._id,
        registrationMode: 'team',
        memberCount,
        pricingSnapshot,
        registrationData: registrationData || {},
        status: 'confirmed',
      });

      // Idempotent TeamMember logic for members
      const existingMem = await TeamMember.findOne({ teamId: team._id, userId: memberId });
      if (!existingMem) {
        await TeamMember.create({ teamId: team._id, userId: memberId, status: 'confirmed' });
      }

      await issueTicket({
        userId: memberId,
        eventId,
        registrationId: memReg._id,
        teamId: team._id,
        userEmail: member.email,
        userName: member.name,
        eventName: event.title,
      });
    }

    logger.info(`Team created: team=${team._id} leader=${leaderId} event=${eventId}`);

    return success(
      res,
      { team, registration, ticket: { ticketId: leaderTicket.ticketId, qrData: leaderTicket.qrData } },
      'Team registered successfully',
      201
    );
  } catch (err) {
    if (err.code === 11000) return error(res, 'You are already registered for this event', 409);
    next(err);
  }
};

export const getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await Registration.find({
      userId: req.user._id,
      status: { $ne: 'cancelled' },
    })
      .populate('teamId', 'teamName')
      .sort({ createdAt: -1 })
      .lean();

    const registrationsWithEvent = populateEventRefMany(registrations, {
      refKey: 'eventId',
      select: 'title slug category isFlagship date venue tagline',
    });

    return success(res, { registrations: registrationsWithEvent }, 'Registrations fetched');
  } catch (err) {
    next(err);
  }
};

export const getRegistrationById = async (req, res, next) => {
  try {
    const registration = await Registration.findOne({
      _id: req.params.id,
      userId: req.user._id,
    })
      .populate('teamId', 'teamName leaderId status')
      .lean();

    if (!registration) return error(res, 'Registration not found', 404);

    const registrationWithEvent = populateEventRefMany([registration], {
      refKey: 'eventId',
      select: 'title slug category isFlagship date venue tagline eventType teamSizeMin teamSizeMax pricingConfig participationConfig',
    })[0];

    return success(res, { registration: registrationWithEvent }, 'Registration fetched');
  } catch (err) {
    next(err);
  }
};

/**
 * Check availability of multiple events for the current user.
 * POST /registrations/check  { eventIds: ["id1", "id2", ...] }
 */
export const checkAvailability = async (req, res, next) => {
  try {
    const { eventIds } = req.body;
    const userId = req.user._id;

    if (!Array.isArray(eventIds) || eventIds.length === 0) {
      return error(res, 'eventIds array is required', 400);
    }

    const results = [];
    for (const eid of eventIds) {
      const ev = getEventById(eid);
      if (!ev) { results.push({ eventId: eid, available: false, reason: 'Event not found' }); continue; }
      if (!ev.isRegistrationOpen) { results.push({ eventId: eid, available: false, reason: 'Registration closed' }); continue; }
      if (ev.registrationDeadline && new Date(ev.registrationDeadline) < new Date()) {
        results.push({ eventId: eid, available: false, reason: 'Registration deadline passed' }); continue;
      }
      const count = await Registration.countDocuments({ eventId: eid, status: { $ne: 'cancelled' } });
      const teamCount = await Team.countDocuments({ eventId: eid, status: { $ne: 'cancelled' } });
      
      if (ev.capacity > 0 && count >= ev.capacity) {
        results.push({ eventId: eid, available: false, reason: 'Event is full' }); continue;
      }
      if (ev.teamCapacity > 0 && teamCount >= ev.teamCapacity) {
        results.push({ eventId: eid, available: false, reason: 'Team capacity reached' }); continue;
      }
      const existing = await Registration.findOne({ userId, eventId: eid, status: { $ne: 'cancelled' } });
      if (existing) { results.push({ eventId: eid, available: false, reason: 'Already registered' }); continue; }
      results.push({ eventId: eid, available: true });
    }

    return success(res, { results }, 'Availability checked');
  } catch (err) {
    next(err);
  }
};

/**
 * Batch register — DEPRECATED: use POST /api/checkout/prepare-payment.
 * Kept only to return a clear deprecation message.
 */
export const batchRegister = async (req, res) => {
  return res.status(410).json({
    success: false,
    message: 'This endpoint is deprecated. Use POST /api/checkout/prepare-payment for cart checkout.',
    redirectTo: '/api/checkout/prepare-payment',
  });
};

/**
 * Pre-checkout: Verify team member email, eligibility, and generate demo OTP.
 * POST /registrations/verify-member/initiate
 * Body: { eventId, memberEmail }
 */
export const verifyMemberInitiate = async (req, res, next) => {
  try {
    const { eventId, memberEmail } = req.body;

    if (!eventId || !memberEmail) {
      return error(res, 'Event ID and member email are required', 400);
    }

    const event = getEventById(eventId);
    if (!event) return error(res, 'Event not found', 404);
    if (!event.isRegistrationOpen) return error(res, 'Registration is closed for this event', 400);

    // ── Cap enforcement: check capacity before sending OTP ──────────
    const regCount = await Registration.countDocuments({ eventId, status: { $ne: 'cancelled' } });
    const teamCount = await Team.countDocuments({ eventId, status: { $ne: 'cancelled' } });

    if (event.capacity && event.capacity > 0 && regCount >= event.capacity) {
      return error(res, 'This event is full. Registration is closed.', 400);
    }
    if (event.teamCapacity && event.teamCapacity > 0 && teamCount >= event.teamCapacity) {
      return error(res, 'This event is full (team capacity reached).', 400);
    }

    const emailToVerify = memberEmail.trim().toLowerCase();
    if (emailToVerify === req.user.email.toLowerCase()) {
      return error(res, 'You are the leader and will be added automatically', 400);
    }

    // Must be a registered portal user
    const member = await User.findOne({ email: emailToVerify });
    if (!member) return error(res, 'No registered user found with this email on the portal', 404);

    // Rule: Member cannot already be registered for this event
    const existingReg = await Registration.findOne({ userId: member._id, eventId, status: { $ne: 'cancelled' } });
    if (existingReg) {
      return error(res, 'This user is already registered for this event', 409);
    }

    // Rule: Member cannot already be part of another team for this event
    const existingTeamMembership = await TeamMember.findOne({ userId: member._id, status: 'confirmed' })
      .populate({ path: 'teamId', match: { eventId } });

    if (existingTeamMembership && existingTeamMembership.teamId) {
      return error(res, 'This user is already part of another team for this event', 409);
    }

    // Generate Demo OTP
    const otp = generateOTP(6);
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);

    await OtpVerification.deleteMany({ email: emailToVerify, purpose: 'pre-team-invite', isUsed: false });

    await OtpVerification.create({
      email: emailToVerify,
      otpHash,
      purpose: 'pre-team-invite',
      expiresAt,
      context: { eventId },
    });

    sendMail({
      type: EMAIL_TYPES.OTP,
      to: emailToVerify,
      context: {
        toName: member.name,
        teamName: null,
        eventName: event.title,
        otp,
      },
    });

    logger.info(`Pre-checkout OTP generated and sent for ${emailToVerify}`);

    return success(
      res,
      {
        memberName: member.name,
        memberEmail: emailToVerify,
        memberProfile: {
          name: member.name,
          email: member.email,
          phone: member.phone || null,
          gender: member.gender || null,
          college: member.college || null,
          branch: member.branch || null,
          year: member.year || null,
        },
      },
      'Verification code sent to member\'s email.'
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Pre-checkout: Confirm member OTP and return safe details for frontend state.
 * POST /registrations/verify-member/confirm
 * Body: { eventId, memberEmail, otp }
 */
export const verifyMemberConfirm = async (req, res, next) => {
  try {
    const { memberEmail, otp } = req.body;
    const emailToVerify = memberEmail.trim().toLowerCase();

    const member = await User.findOne({ email: emailToVerify });
    if (!member) return error(res, 'User not found', 404);

    const otpRecord = await OtpVerification.findOne({
      email: emailToVerify,
      purpose: 'pre-team-invite',
      isUsed: false,
    }).select('+otpHash');

    if (!otpRecord) return error(res, 'No active verification code found for this email. Please re-initiate.', 400);
    if (new Date() > otpRecord.expiresAt) {
      await OtpVerification.deleteOne({ _id: otpRecord._id });
      return error(res, 'Verification code expired. Please re-initiate.', 400);
    }
    if (otpRecord.attempts >= OTP_MAX_RETRIES) {
      return error(res, 'Too many failed attempts.', 400);
    }

    const isMatch = await bcrypt.compare(otp.trim(), otpRecord.otpHash);
    if (!isMatch) {
      await OtpVerification.findByIdAndUpdate(otpRecord._id, { $inc: { attempts: 1 } });
      const remaining = OTP_MAX_RETRIES - (otpRecord.attempts + 1);
      return error(res, `Incorrect code. ${remaining} attempts remaining.`, 400);
    }

    await OtpVerification.findByIdAndUpdate(otpRecord._id, { isUsed: true });

    return success(
      res,
      {
        member: {
          _id: member._id,
          name: member.name,
          email: member.email,
          phone: member.phone,
          gender: member.gender,
          college: member.college,
          branch: member.branch,
          year: member.year,
        }
      },
      'Member verified successfully'
    );
  } catch (err) {
    next(err);
  }
};
