import express from 'express';

import { handleRazorpayWebhook } from '../controllers/payment.controller.js';

const router = express.Router();

// Razorpay webhooks must be available without authentication.
// Body parsing is handled by `express.raw(...)` in `app.js`.
router.post('/razorpay/webhook', handleRazorpayWebhook);

export default router;

