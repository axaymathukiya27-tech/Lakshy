import { Router } from 'express';
import validate from '../middlewares/validate.js';
import { interestLimiter } from '../middlewares/rateLimiter.js';
import { interestSchema } from '../validators/interest.schema.js';
import { registerInterest } from '../controllers/interest.controller.js';

const router = Router();

router.post('/', interestLimiter, validate(interestSchema), registerInterest);

export default router;
