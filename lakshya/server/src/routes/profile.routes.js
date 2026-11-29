import express from 'express';
const router = express.Router();
import { getProfile, updateProfile, changePassword, getMyEvents, getMyTickets } from '../controllers/profile.controller.js';
import authenticate from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { updateProfileSchema, changePasswordSchema } from '../validators/auth.schema.js';

router.use(authenticate);

router.get('/', getProfile);
router.put('/', validate(updateProfileSchema), updateProfile);
router.put('/change-password', validate(changePasswordSchema), changePassword);
router.get('/events', getMyEvents);
router.get('/tickets', getMyTickets);

export default router;
