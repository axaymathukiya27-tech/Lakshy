import express from 'express';
const router = express.Router();
import { initiateInvite, verifyInvite, getTeam, getTeamByRegistrationId } from '../controllers/teams.controller.js';
import authenticate from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { inviteInitiateSchema, inviteVerifySchema } from '../validators/registration.schema.js';
import { otpLimiter } from '../middlewares/rateLimiter.js';
import { requireRegistrationOpen } from '../middlewares/registrationGate.js';

router.use(authenticate);

router.post('/invite/initiate', otpLimiter, requireRegistrationOpen, validate(inviteInitiateSchema), initiateInvite);
router.post('/invite/verify', requireRegistrationOpen, validate(inviteVerifySchema), verifyInvite);
router.get('/registration/:registrationId', getTeamByRegistrationId);
router.get('/:teamId', getTeam);

export default router;
