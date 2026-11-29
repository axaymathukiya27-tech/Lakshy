/**
 * Portal Status Route
 * Public endpoint — no authentication required.
 * Returns the current global registration status from .env
 */

import express from 'express';
import { getRegistrationStatus, isTesterEmail } from '../services/portalSettings.js';
import { identify } from '../middlewares/auth.js';
import { success } from '../utils/response.js';

const router = express.Router();

router.get('/', identify, (req, res) => {
  const registrationStatus = getRegistrationStatus();
  const isTester = req.user ? isTesterEmail(req.user.email) : false;
  
  if (isTester) {
    console.log(`[TesterBypass] Whitelisted tester identified: ${req.user.email}`);
  }
  
  return success(res, { registrationStatus, isTester }, 'Portal status fetched');
});

export default router;
