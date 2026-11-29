/**
 * Lakshya 2026 – Razorpay Provider
 * ---------------------------------------------------------------
 * Wraps the Razorpay Node.js SDK for server-side order creation
 * and HMAC signature verification.
 *
 * Required env vars:
 *   RAZORPAY_KEY_ID     – rzp_test_xxx or rzp_live_xxx
 *   RAZORPAY_KEY_SECRET – your Razorpay secret key (NEVER expose to frontend)
 */

import Razorpay from 'razorpay';
import crypto from 'crypto';
import logger from '../../../config/logger.js';

export const providerName = 'razorpay';

// Lazily initialised so missing env vars don't crash other providers
let _razorpayInstance = null;
function getRazorpay() {
  if (!_razorpayInstance) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      throw new Error(
        'Razorpay is configured as the payment provider but RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not set.'
      );
    }

    _razorpayInstance = new Razorpay({ key_id: keyId, key_secret: keySecret });
  }
  return _razorpayInstance;
}

/**
 * Create a Razorpay order on the server.
 * Called from checkout.controller.js after our internal Order is created.
 *
 * @param {Object} order  - Internal Order document (Mongoose)
 * @returns {Promise<{ razorpayOrderId: string, amount: number, currency: string }>}
 */
export async function createRazorpayOrder(order) {
  const razorpay = getRazorpay();

  const amountInPaise = Math.round(order.totalAmount * 100); // Razorpay expects paise (integer)

  const rzpOrder = await razorpay.orders.create({
    amount: amountInPaise,
    currency: order.currency || 'INR',
    receipt: order.orderId,               // Our internal order ID as receipt
    notes: {
      lakshyaOrderId: order.orderId,
      userId: String(order.userId),
    },
  });

  logger.info(`Razorpay order created: rzpOrderId=${rzpOrder.id} amount=${amountInPaise} receipt=${order.orderId}`);

  return {
    razorpayOrderId: rzpOrder.id,
    amount: order.totalAmount,
    currency: rzpOrder.currency,
  };
}

/**
 * Verify the Razorpay payment signature returned by the frontend.
 *
 * Razorpay signs: `razorpayOrderId + "|" + razorpayPaymentId`
 * using HMAC-SHA256 with the KEY_SECRET.
 *
 * @param {string} razorpayOrderId
 * @param {string} razorpayPaymentId
 * @param {string} razorpaySignature
 * @returns {boolean}
 */
export function verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    throw new Error('RAZORPAY_KEY_SECRET is not set — cannot verify payment signature');
  }

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(body)
    .digest('hex');

  let isValid = false;
  try {
    const expected = Buffer.from(expectedSignature, 'hex');
    const provided = Buffer.from(razorpaySignature, 'hex');
    if (expected.length === provided.length) {
      isValid = crypto.timingSafeEqual(expected, provided);
    }
  } catch {
    isValid = false;
  }

  if (!isValid) {
    logger.warn(
      `Razorpay signature mismatch: razorpayOrderId=${razorpayOrderId} razorpayPaymentId=${razorpayPaymentId}`
    );
  }

  return isValid;
}

/**
 * Fetch Razorpay payment details (server-side only).
 * Useful for audit checks like `amount` / `currency` match.
 */
export async function fetchPaymentDetails(razorpayPaymentId) {
  const razorpay = getRazorpay();
  const payment = await razorpay.payments.fetch(razorpayPaymentId);
  return {
    id: payment.id,
    order_id: payment.order_id,
    amount: payment.amount, // paise
    currency: payment.currency,
    status: payment.status,
  };
}

/**
 * Verify Razorpay webhook signature (server-side only).
 *
 * Razorpay signs the *raw request body* using the webhook secret and sends the
 * hex digest in `x-razorpay-signature`.
 *
 * @param {Buffer} rawBodyBuffer express.raw body
 * @param {string|undefined|null} razorpaySignature header value
 */
export function verifyWebhookSignature(rawBodyBuffer, razorpaySignature) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error('RAZORPAY_WEBHOOK_SECRET is not set — cannot verify webhook signature');
  }
  if (!rawBodyBuffer || !Buffer.isBuffer(rawBodyBuffer)) return false;
  if (!razorpaySignature || typeof razorpaySignature !== 'string') return false;

  // The input digest must be compared in constant time for security/audit.
  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBodyBuffer)
    .digest('hex');

  try {
    const expected = Buffer.from(expectedSignature, 'hex');
    const provided = Buffer.from(razorpaySignature, 'hex');
    if (expected.length !== provided.length) return false;
    return crypto.timingSafeEqual(expected, provided);
  } catch {
    // If signatures aren't valid hex, fail closed.
    return false;
  }
}

/**
 * Fetch all payments associated with a Razorpay Order ID.
 * Returns an array of partial payment entities.
 */
export async function fetchPaymentsByOrderId(razorpayOrderId) {
  const razorpay = getRazorpay();
  const response = await razorpay.orders.fetchPayments(razorpayOrderId);
  
  // The SDK returns items array
  const items = response.items || [];
  return items.map(p => ({
    id: p.id,
    order_id: p.order_id,
    amount: p.amount,
    currency: p.currency,
    status: p.status,
    method: p.method,
    captured: p.captured
  }));
}
