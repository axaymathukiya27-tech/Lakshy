import express from 'express';
const router = express.Router();
import { register, login, getMe, updateProfile, sendRegistrationOTP, forgotPassword, verifyResetOTP, resetPassword } from '../controllers/auth.controller.js';
import authenticate from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { otpLimiter, loginLimiter, registerLimiter, forgotPasswordLimiter } from '../middlewares/rateLimiter.js';
import { registerSchema, loginSchema, updateProfileSchema, sendOtpSchema, forgotPasswordSchema, verifyResetOtpSchema, resetPasswordSchema } from '../validators/auth.schema.js';
router.post('/send-otp', otpLimiter, validate(sendOtpSchema), sendRegistrationOTP);
router.post('/register', registerLimiter, validate(registerSchema), register);
router.post('/login', loginLimiter, validate(loginSchema), login);
router.get('/me', authenticate, getMe);
router.put('/update-profile', authenticate, validate(updateProfileSchema), updateProfile);
router.post('/forgot-password', forgotPasswordLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/verify-reset-otp', forgotPasswordLimiter, validate(verifyResetOtpSchema), verifyResetOTP);
router.post('/reset-password', forgotPasswordLimiter, validate(resetPasswordSchema), resetPassword);

export default router;
