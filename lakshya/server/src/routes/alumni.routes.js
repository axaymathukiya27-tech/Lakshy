import express from 'express';
const router = express.Router();
import { submitAlumniForm, getAlumniSubmissions } from '../controllers/alumni.controller.js';
import authenticate, { requireAdmin } from '../middlewares/auth.js';

import { globalLimiter } from '../middlewares/rateLimiter.js';

router.post('/submit', globalLimiter, submitAlumniForm);

// Admin-only
router.get('/submissions', authenticate, requireAdmin, getAlumniSubmissions);

export default router;
