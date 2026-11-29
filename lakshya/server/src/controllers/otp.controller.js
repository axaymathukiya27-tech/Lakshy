import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import OtpVerification from '../models/OtpVerification.js';
import Team from '../models/Team.js';
import { generateOTP } from '../utils/generateOTP.js';
import { sendMail } from '../services/mail/mail.service.js';
import { EMAIL_TYPES } from '../services/mail/mail.config.js';
import { success, error } from '../utils/response.js';
import logger from '../config/logger.js';
import { getEventById } from '../services/eventConfig.service.js';

const OTP_EXPIRES_MINUTES = parseInt(process.env.OTP_EXPIRES_MINUTES || '10', 10);

export const resendOTP = async (req, res, next) => {
  try {
    const { email, teamId } = req.body;

    const member = await User.findOne({ email });
    if (!member) return error(res, 'No registered user found with this email', 404);

    const team = await Team.findById(teamId).lean();
    if (!team) return error(res, 'Team not found', 404);

    // Only leader can request resend
    if (!team.leaderId.equals(req.user._id)) {
      return error(res, 'Only the team leader can resend OTP', 403);
    }

    const event = getEventById(team.eventId);
    if (!event) return error(res, 'Event not found', 404);

    const otp = generateOTP(6);
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);

    await OtpVerification.deleteMany({ email, purpose: 'team-invite', isUsed: false });
    await OtpVerification.create({
      email,
      otpHash,
      purpose: 'team-invite',
      expiresAt,
      context: { teamId: team._id, eventId: team.eventId },
    });

    sendMail({
      type: EMAIL_TYPES.OTP,
      to: email,
      context: {
        toName: member.name,
        teamName: team.teamName,
        eventName: event.title,
        otp,
      },
    });

    logger.info(`OTP resent: team=${teamId} to=${email}`);
    return success(res, null, `OTP resent to ${email}`);
  } catch (err) {
    next(err);
  }
};
