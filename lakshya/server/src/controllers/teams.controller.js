import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Team from '../models/Team.js';
import TeamMember from '../models/TeamMember.js';
import Registration from '../models/Registration.js';
import OtpVerification from '../models/OtpVerification.js';
import { issueTicket } from '../services/ticketService.js';
import { sendMail } from '../services/mail/mail.service.js';
import { EMAIL_TYPES } from '../services/mail/mail.config.js';
import { generateOTP } from '../utils/generateOTP.js';
import { success, error } from '../utils/response.js';
import logger from '../config/logger.js';
import { getEventById, populateEventRefMany } from '../services/eventConfig.service.js';

const OTP_EXPIRES_MINUTES = parseInt(process.env.OTP_EXPIRES_MINUTES || '10', 10);
const OTP_MAX_RETRIES = parseInt(process.env.OTP_MAX_RETRIES || '5', 10);

/**
 * Step 1: Leader initiates invite for a team member.
 * Sends OTP to member's email.
 */
export const initiateInvite = async (req, res, next) => {
  try {
    const { teamId, memberEmail } = req.body;
    const leaderId = req.user._id;

    // Verify team exists and belongs to this leader
    const team = await Team.findById(teamId).lean();
    if (!team) return error(res, 'Team not found', 404);
    if (!team.leaderId.equals(leaderId)) return error(res, 'Only the team leader can invite members', 403);

    const event = getEventById(team.eventId);
    if (!event) return error(res, 'Event not found', 404);
    if (!event.isRegistrationOpen) return error(res, 'Registration is closed for this event', 400);

    // Verify member email exists on portal
    const member = await User.findOne({ email: memberEmail });
    if (!member) return error(res, 'No registered user found with this email', 404);
    if (member._id.equals(leaderId)) return error(res, 'You cannot invite yourself', 400);

    // Check if member is already in this team
    const alreadyMember = await TeamMember.findOne({ teamId, userId: member._id });
    if (alreadyMember) {
      return error(res, 'This user is already in your team', 409);
    }

    // Check if member is already registered for this event (via any team or solo)
    const existingReg = await Registration.findOne({ userId: member._id, eventId: team.eventId });
    if (existingReg) {
      return error(res, 'This user is already registered for this event', 409);
    }

    // Check team size limit
    const memberCount = await TeamMember.countDocuments({ teamId, status: 'confirmed' });
    if (memberCount >= event.teamSizeMax) {
      return error(res, `Team is full (max ${event.teamSizeMax} members)`, 400);
    }

    // Generate and hash OTP
    const otp = generateOTP(6);
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);

    // Invalidate any previous pending OTPs for this email+purpose
    await OtpVerification.deleteMany({ email: memberEmail, purpose: 'team-invite', isUsed: false });

    // Create new OTP record
    await OtpVerification.create({
      email: memberEmail,
      otpHash,
      purpose: 'team-invite',
      expiresAt,
      context: { teamId: team._id, eventId: event._id },
    });

    // Send OTP email
    sendMail({
      type: EMAIL_TYPES.OTP,
      to: memberEmail,
      context: {
        toName: member.name,
        teamName: team.teamName,
        eventName: event.title,
        otp,
      },
    });

    logger.info(`Team invite OTP sent: team=${teamId} to=${memberEmail}`);

    return success(
      res,
      { memberName: member.name, memberEmail, expiresInMinutes: OTP_EXPIRES_MINUTES },
      `OTP sent to ${memberEmail}. Ask the member to share it with you.`
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Step 2: Leader submits OTP to confirm member addition.
 */
export const verifyInvite = async (req, res, next) => {
  try {
    const { teamId, memberEmail, otp } = req.body;
    const leaderId = req.user._id;

    const team = await Team.findById(teamId).lean();
    if (!team) return error(res, 'Team not found', 404);
    if (!team.leaderId.equals(leaderId)) return error(res, 'Only the team leader can verify invites', 403);

    const member = await User.findOne({ email: memberEmail });
    if (!member) return error(res, 'User not found', 404);

    // Fetch OTP record
    const otpRecord = await OtpVerification.findOne({
      email: memberEmail,
      purpose: 'team-invite',
      isUsed: false,
    }).select('+otpHash');

    if (!otpRecord) return error(res, 'No active OTP found for this email. Please send a new invite.', 400);
    if (new Date() > otpRecord.expiresAt) {
      await OtpVerification.deleteOne({ _id: otpRecord._id });
      return error(res, 'OTP has expired. Please resend the invite.', 400);
    }
    if (otpRecord.attempts >= OTP_MAX_RETRIES) {
      return error(res, 'Too many failed attempts. Please resend the invite.', 400);
    }

    const isMatch = await bcrypt.compare(otp, otpRecord.otpHash);
    if (!isMatch) {
      await OtpVerification.findByIdAndUpdate(otpRecord._id, { $inc: { attempts: 1 } });
      const remaining = OTP_MAX_RETRIES - (otpRecord.attempts + 1);
      return error(res, `Incorrect OTP. ${remaining} attempts remaining.`, 400);
    }

    // Acquire atomic fenced lease on Team before consuming OTP or writing membership
    const ownerId = crypto.randomUUID();
    const now = new Date();
    const leaseUntil = new Date(now.getTime() + 15000);
    const lockedTeam = await Team.findOneAndUpdate(
      {
        _id: teamId,
        $or: [
          { 'inviteLock.ownerId': { $exists: false } },
          { 'inviteLock.ownerId': null },
          { 'inviteLock.expiresAt': { $lte: now } },
        ],
      },
      {
        $inc: { inviteFence: 1 },
        $set: { 'inviteLock.ownerId': ownerId, 'inviteLock.expiresAt': leaseUntil },
      },
      { new: true }
    );
    if (!lockedTeam) {
      return error(res, 'Another invitation is currently being processed for this team. Please retry.', 409);
    }
    const fence = lockedTeam.inviteFence;

    const verifyFence = async () => {
      const stillHeld = await Team.exists({
        _id: teamId,
        'inviteLock.ownerId': ownerId,
        inviteFence: fence,
        'inviteLock.expiresAt': { $gt: new Date() },
      });
      if (!stillHeld) {
        const fenceErr = new Error('Team invitation lock lease expired or was reclaimed');
        fenceErr.statusCode = 409;
        throw fenceErr;
      }
    };

    let consumedOtp = null;
    let reservedSlot = false;
    let createdMember = false;
    let createdRegId = null;
    try {
      // Double-check event registration constraint
      const existingReg = await Registration.findOne({ userId: member._id, eventId: team.eventId });
      if (existingReg) return error(res, 'This user is already registered for this event', 409);

      // Fetch event & enforce payment coverage for paid events
      const event = getEventById(team.eventId);
      if (!event) return error(res, 'Event not found', 404);

      let maxPaidMembers = null;
      if (event.isPaid) {
        if (team.status !== 'confirmed') {
          return error(res, 'Paid event team invite requires verified team payment coverage', 402);
        }
        const leaderReg = await Registration.findOne({
          userId: team.leaderId,
          eventId: team.eventId,
          teamId,
          status: 'confirmed',
        }).lean();
        if (!leaderReg) {
          return error(res, 'Paid event team invite requires confirmed leader registration', 402);
        }
        const currentConfirmedCount = await TeamMember.countDocuments({ teamId, status: 'confirmed' });
        if (leaderReg.memberCount && currentConfirmedCount >= leaderReg.memberCount) {
          return error(res, 'Team has reached its paid member capacity', 402);
        }
        maxPaidMembers = leaderReg.memberCount || null;
      }

      // Atomically reserve capacity slot + verify fence/owner/lease in a single MongoDB write
      const slotFilter = {
        _id: teamId,
        'inviteLock.ownerId': ownerId,
        inviteFence: fence,
        'inviteLock.expiresAt': { $gt: new Date() },
      };
      if (event.isPaid && maxPaidMembers) {
        slotFilter.$or = [
          { confirmedMemberCount: { $lt: maxPaidMembers } },
          { confirmedMemberCount: { $exists: false } },
        ];
      }
      const reservedTeam = await Team.findOneAndUpdate(
        slotFilter,
        { $inc: { confirmedMemberCount: 1 } },
        { new: true }
      );
      if (!reservedTeam) {
        return error(res, 'Team invitation lock lease expired or paid capacity reached', 409);
      }
      reservedSlot = true;

      // Consume OTP only after atomic slot reservation succeeds
      consumedOtp = await OtpVerification.findOneAndUpdate(
        { _id: otpRecord._id, isUsed: false },
        { $set: { isUsed: true } },
        { new: true }
      );
      if (!consumedOtp) {
        return error(res, 'OTP has already been used. Please request a new invite.', 400);
      }

      // Add member to team
      try {
        await TeamMember.create({ teamId, userId: member._id, status: 'confirmed' });
        createdMember = true;
      } catch (dbErr) {
        if (dbErr.code === 11000) return error(res, 'This user is already in your team', 409);
        throw dbErr;
      }

      // Create registration for member
      const memberReg = await Registration.create({ userId: member._id, eventId: team.eventId, teamId });
      createdRegId = memberReg._id;

      // Verify fence before issuing ticket
      await verifyFence();
      const ticket = await issueTicket({
        userId: member._id,
        eventId: team.eventId,
        registrationId: memberReg._id,
        teamId,
        userEmail: member.email,
        userName: member.name,
        eventName: event.title,
      });

      logger.info(`Team member added: team=${teamId} member=${member._id}`);

      return success(
        res,
        { memberName: member.name, memberEmail, ticketId: ticket.ticketId },
        `${member.name} has been added to your team!`
      );
    } catch (innerErr) {
      // Compensating rollback on partial write failure (logged, never silently swallowed)
      if (createdRegId) {
        await Registration.deleteOne({ _id: createdRegId }).catch((rbErr) => {
          logger.error(`Rollback Registration.deleteOne failed: reg=${createdRegId}`, rbErr);
        });
      }
      if (createdMember) {
        await TeamMember.deleteOne({ teamId, userId: member._id }).catch((rbErr) => {
          logger.error(`Rollback TeamMember.deleteOne failed: team=${teamId} member=${member._id}`, rbErr);
        });
      }
      if (consumedOtp) {
        await OtpVerification.findByIdAndUpdate(otpRecord._id, { $set: { isUsed: false } }).catch((rbErr) => {
          logger.error(`Rollback OtpVerification restore failed: otp=${otpRecord._id}`, rbErr);
        });
      }
      if (reservedSlot) {
        await Team.findByIdAndUpdate(teamId, { $inc: { confirmedMemberCount: -1 } }).catch((rbErr) => {
          logger.error(`Rollback confirmedMemberCount failed: team=${teamId}`, rbErr);
        });
      }
      if (innerErr.statusCode === 409) {
        return error(res, innerErr.message, 409);
      }
      throw innerErr;
    } finally {
      await Team.findOneAndUpdate(
        { _id: teamId, 'inviteLock.ownerId': ownerId, inviteFence: fence },
        { $unset: { inviteLock: 1 } }
      ).catch((relErr) => {
        logger.error(`Lock release failed: team=${teamId} owner=${ownerId} fence=${fence}`, relErr);
      });
    }
  } catch (err) {
    next(err);
  }
};

export const getTeam = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.teamId)
      .populate('leaderId', 'name email')
      .lean();

    if (!team) return error(res, 'Team not found', 404);

    const teamWithEvent = populateEventRefMany([team], {
      refKey: 'eventId',
      select: 'title slug teamSizeMin teamSizeMax',
    })[0];

    const members = await TeamMember.find({ teamId: req.params.teamId })
      .populate('userId', 'name email college branch')
      .lean();

    return success(res, { team: teamWithEvent, members }, 'Team fetched');
  } catch (err) {
    next(err);
  }
};

export const getTeamByRegistrationId = async (req, res, next) => {
  try {
    const { registrationId } = req.params;
    const registration = await Registration.findById(registrationId).lean();

    if (!registration) return error(res, 'Registration not found', 404);
    if (!registration.teamId) return error(res, 'No team associated with this registration', 404);

    const team = await Team.findById(registration.teamId)
      .populate('leaderId', 'name email college branch year phone gender')
      .lean();

    if (!team) return error(res, 'Team not found', 404);

    // Fetch from TeamMember collection (usually exists even before payment)
    const teamMembers = await TeamMember.find({ teamId: team._id })
      .populate('userId', 'name email college branch year phone gender')
      .lean();

    // Fetch from Registration collection (might only be the leader before payment)
    const registrations = await Registration.find({ teamId: team._id })
      .populate('userId', 'name email college branch year phone gender')
      .lean();

    // Merge members from both sources to be safe
    const memberMap = new Map();

    teamMembers.forEach((m) => {
      if (m.userId) {
        memberMap.set(String(m.userId._id), {
          userId: m.userId,
          status: m.status,
        });
      }
    });

    registrations.forEach((r) => {
      if (r.userId) {
        const existing = memberMap.get(String(r.userId._id));
        memberMap.set(String(r.userId._id), {
          userId: r.userId,
          status: r.status,
          registrationId: r._id,
          // Keep existing TeamMember status if it was already there
          ...(existing || {}),
        });
      }
    });

    const members = Array.from(memberMap.values());

    // Also fetch event details to ensure frontend has pricing info
    const event = getEventById(team.eventId);

    return success(res, { team, members, event }, 'Team fetched by registration ID');
  } catch (err) {
    next(err);
  }
};
