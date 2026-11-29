import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import OtpVerification from '../models/OtpVerification.js';
import { success, error } from '../utils/response.js';
import { sendMail } from '../services/mail/mail.service.js';
import { EMAIL_TYPES } from '../services/mail/mail.config.js';
import logger from '../config/logger.js';

/** Seconds — ignore duplicate send-otp that would rotate the code (double-clicks, multi-tab). */
const REG_OTP_RESEND_MIN_INTERVAL_MS = 60_000;
const REG_OTP_MAX_FAILED_ATTEMPTS = 10;

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

export const sendRegistrationOTP = async (req, res, next) => {
  try {
    const { email, name } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return error(res, 'An account with this email already exists', 409);
    }

    const active = await OtpVerification.findOne({
      email,
      purpose: 'registration',
      isUsed: false,
      expiresAt: { $gt: new Date() },
    });

    if (active) {
      const lastMs = active.updatedAt ? new Date(active.updatedAt).getTime() : 0;
      if (Date.now() - lastMs < REG_OTP_RESEND_MIN_INTERVAL_MS) {
        logger.info(`Registration OTP throttle skip (same code still valid): ${email}`);
        return success(res, null, 'OTP sent to your email');
      }
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

    await OtpVerification.deleteMany({ email, purpose: 'registration' });
    await OtpVerification.create({
      email,
      purpose: 'registration',
      otpHash,
      expiresAt,
      attempts: 0,
      isUsed: false,
    });

    sendMail({
      type: EMAIL_TYPES.REGISTRATION_OTP,
      to: email,
      context: { otp, toName: name },
    });

    logger.info(`Registration OTP sent to: ${email}`);
    return success(res, null, 'OTP sent to your email');
  } catch (err) {
    next(err);
  }
};

export const register = async (req, res, next) => {
  try {
    // Fields validated by validate(registerSchema) middleware
    const { name, email, phone, college, branch, year, gender, password, otp } = req.body;


    const otpRecord = await OtpVerification.findOne({ email, purpose: 'registration' })
      .sort({ updatedAt: -1 })
      .select('+otpHash');
    if (!otpRecord) {
      return error(res, 'No OTP found for this email. Please request a new one.', 404);
    }

    if (otpRecord.isUsed) {
      return error(res, 'This OTP has already been used.', 400);
    }

    if (otpRecord.expiresAt < new Date()) {
      return error(res, 'OTP has expired. Please request a new one.', 400);
    }

    if (otpRecord.attempts >= REG_OTP_MAX_FAILED_ATTEMPTS) {
      await OtpVerification.deleteOne({ _id: otpRecord._id });
      return error(res, 'Too many incorrect OTP attempts. Please request a new code.', 400);
    }

    const otpDigits = String(otp).replace(/\D/g, '');
    const isMatch = otpDigits.length === 6 && (await bcrypt.compare(otpDigits, otpRecord.otpHash));
    if (!isMatch) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const left = REG_OTP_MAX_FAILED_ATTEMPTS - otpRecord.attempts;
      return error(
        res,
        left > 0
          ? `Invalid OTP. ${left} attempt${left === 1 ? '' : 's'} left before you must request a new code.`
          : 'Invalid OTP. Please request a new code.',
        400
      );
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return error(res, 'An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, phone, college, branch, year, gender, passwordHash });

    // Mark OTP as used
    otpRecord.isUsed = true;
    await otpRecord.save();

    logger.info(`User registered: ${email}`);
    const token = signToken(user._id);

    return success(res, { token, user: user.toPublicJSON() }, 'Registration successful', 201);
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !user.isActive) {
      return error(res, 'Invalid email or password', 401);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      logger.warn(`Failed login attempt for: ${email}`);
      return error(res, 'Invalid email or password', 401);
    }

    logger.info(`User logged in: ${email}`);
    const token = signToken(user._id);

    return success(res, { token, user: user.toPublicJSON() }, 'Login successful');
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res) => {
  return success(res, { user: req.user.toPublicJSON() }, 'User fetched');
};

export const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'phone', 'college', 'branch', 'year', 'gender'];
    const updates = {};
    allowedFields.forEach((f) => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });

    if (Object.keys(updates).length === 0) {
      return error(res, 'No valid fields provided for update', 400);
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return success(res, { user: user.toPublicJSON() }, 'Profile updated');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /auth/forgot-password
 * Sends a 6-digit OTP to the user's registered email for password reset.
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { email: rawEmail } = req.body;
    const email = rawEmail.trim().toLowerCase();

    // Respond with success even if user not found to avoid enumeration
    const user = await User.findOne({ email });
    // Note: We allow password reset for !user.isActive to allow unverified users 
    // to recover their account via password reset if they lost registration OTP.
    if (!user) {
      return success(res, null, 'If this email is registered, an OTP has been sent.');
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

    await OtpVerification.findOneAndUpdate(
      { email, purpose: 'password-reset' },
      { otpHash, expiresAt, attempts: 0, isUsed: false },
      { upsert: true, new: true }
    );

    sendMail({
      type: EMAIL_TYPES.PASSWORD_RESET_OTP,
      to: email,
      context: { otp, toName: user.name },
    });

    logger.info(`Password reset OTP sent to: ${email}`);
    return success(res, null, 'If this email is registered, an OTP has been sent.');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /auth/verify-reset-otp
 * Verifies the password reset OTP without changing the password.
 */
export const verifyResetOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    const otpRecord = await OtpVerification.findOne({
      email,
      purpose: 'password-reset',
      isUsed: false,
    }).select('+otpHash');

    if (!otpRecord) {
      return error(res, 'No active reset process found. Please request a new OTP.', 400);
    }

    if (new Date() > otpRecord.expiresAt) {
      return error(res, 'OTP has expired. Please request a new one.', 400);
    }

    if (otpRecord.attempts >= 5) {
      return error(res, 'Too many failed attempts. Please request a new OTP.', 400);
    }

    const otpDigits = String(otp).replace(/\D/g, '');
    const isMatch = otpDigits.length === 6 && (await bcrypt.compare(otpDigits, otpRecord.otpHash));

    if (!isMatch) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const left = 5 - otpRecord.attempts;
      return error(res, `Incorrect OTP. ${left} attempt${left !== 1 ? 's' : ''} remaining.`, 401);
    }

    return success(res, null, 'OTP verified successfully.');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /auth/reset-password
 * Verifies OTP and resets the user's password.
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { email: rawEmail, otp, newPassword } = req.body;
    const email = rawEmail.trim().toLowerCase();

    const user = await User.findOne({ email });
    if (!user) {
      return error(res, 'Target user not found', 404);
    }

    const otpRecord = await OtpVerification.findOne({
      email,
      purpose: 'password-reset',
      isUsed: false,
    }).select('+otpHash');

    if (!otpRecord) {
      return error(res, 'No active OTP found. Please request a new one.', 400);
    }
    if (new Date() > otpRecord.expiresAt) {
      await OtpVerification.deleteOne({ _id: otpRecord._id });
      return error(res, 'OTP has expired. Please request a new one.', 400);
    }
    if (otpRecord.attempts >= 5) {
      return error(res, 'Too many failed attempts. Please request a new OTP.', 400);
    }

    const otpDigits = String(otp).replace(/\D/g, '');
    const isMatch = otpDigits.length === 6 && (await bcrypt.compare(otpDigits, otpRecord.otpHash));
    if (!isMatch) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const remaining = 5 - otpRecord.attempts;
      return error(res, `Incorrect OTP. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`, 400);
    }

    // Mark OTP used and update password
    otpRecord.isUsed = true;
    await otpRecord.save();

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await User.findByIdAndUpdate(user._id, { passwordHash });

    logger.info(`Password reset successful for: ${email}`);
    return success(res, null, 'Password reset successful. You can now log in with your new password.');
  } catch (err) {
    next(err);
  }
};
