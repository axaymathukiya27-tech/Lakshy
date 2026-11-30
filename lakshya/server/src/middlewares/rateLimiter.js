import rateLimit from 'express-rate-limit';
import { error } from '../utils/response.js';

const buildLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => error(res, message, 429),
  });

export const globalLimiter = buildLimiter(
  15 * 60 * 1000,  // 15 minutes
  1000,
  'Too many requests, please try again later'
);

export const loginLimiter = buildLimiter(
  15 * 60 * 1000,  // 15 minutes
  10,
  'Too many login attempts, please try again in 15 minutes'
);

export const registerLimiter = buildLimiter(
  60 * 60 * 1000,  // 1 hour
  20,
  'Too many registration attempts, try again later'
);

export const otpLimiter = buildLimiter(
  5 * 60 * 1000,  // 5 minutes
  5,
  'Too many OTP requests, please wait before retrying'
);

export const forgotPasswordLimiter = buildLimiter(
  15 * 60 * 1000, // 15 minutes
  5,
  'Too many password reset attempts, please try again in 15 minutes'
);

export const interestLimiter = buildLimiter(
  15 * 60 * 1000, // 15 minutes
  10,
  'Too many interest registration attempts, please try again later'
);
