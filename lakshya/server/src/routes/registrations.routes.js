import express from 'express';
const router = express.Router();
import {
  soloRegister, teamRegister, getMyRegistrations, getRegistrationById,
  checkAvailability, batchRegister, verifyMemberInitiate, verifyMemberConfirm
} from '../controllers/registrations.controller.js';
import authenticate from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { soloRegistrationSchema, teamRegistrationSchema } from '../validators/registration.schema.js';
import { requireRegistrationOpen } from '../middlewares/registrationGate.js';

import { otpLimiter } from '../middlewares/rateLimiter.js';

router.use(authenticate);

router.post('/solo', requireRegistrationOpen, validate(soloRegistrationSchema), soloRegister);
router.post('/team', requireRegistrationOpen, validate(teamRegistrationSchema), teamRegister);
router.post('/batch', requireRegistrationOpen, batchRegister);
router.post('/check', requireRegistrationOpen, checkAvailability);
router.post('/verify-member/initiate', requireRegistrationOpen, otpLimiter, verifyMemberInitiate);
router.post('/verify-member/confirm', requireRegistrationOpen, verifyMemberConfirm);
router.get('/', getMyRegistrations);
router.get('/:id', getRegistrationById);

export default router;

