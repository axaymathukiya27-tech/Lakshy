import express from 'express';
const router = express.Router();

import {
  handleRazorpayCallback,
  verifyRazorpayPayment,
  cancelRazorpayOrder,
  failRazorpayOrder,
  getPaymentStatus,
  getMyOrders,
} from '../controllers/payment.controller.js';
import authenticate from '../middlewares/auth.js';

// ── HDFC CollectNow Hosted Checkout Callback ──────────────────────────────────
// No authentication — this endpoint is called by Razorpay's servers (server-to-server).
// Body is application/x-www-form-urlencoded posted by Razorpay.
// DO NOT add authenticate middleware here.
router.post('/razorpay/callback', handleRazorpayCallback);

// Catch GET requests (happens if HTTP->HTTPS 301 redirect strips POST body)
// We route it to handleRazorpayCallback so it redirects to the frontend failure page instead of spitting JSON.
router.get('/razorpay/callback', handleRazorpayCallback);

// ── Authenticated endpoints ───────────────────────────────────────────────────
router.use(authenticate);

// Legacy frontend verify (fallback for edge cases — not used in primary hosted flow)
router.post('/razorpay/verify', verifyRazorpayPayment);

// Order lifecycle signals from frontend (best-effort; gateway webhook is source of truth)
router.post('/orders/:orderMongoId/cancel', cancelRazorpayOrder);
router.post('/orders/:orderMongoId/fail', failRazorpayOrder);

// Status polling (used by PaymentSuccessPage for dual-inquiry display)
router.get('/orders', getMyOrders);
router.get('/status/:orderId', getPaymentStatus);

export default router;
