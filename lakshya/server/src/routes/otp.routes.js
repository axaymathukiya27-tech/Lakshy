import express from 'express';
const router = express.Router();
import { resendOTP } from '../controllers/otp.controller.js';
import authenticate from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { otpResendSchema } from '../validators/registration.schema.js';
import { otpLimiter } from '../middlewares/rateLimiter.js';

router.use(authenticate);

router.post('/resend', otpLimiter, validate(otpResendSchema), resendOTP);

export default router;
