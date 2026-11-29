/**
 * Lakshya 2026 – Payment Controller
 * ---------------------------------------------------------------
 * Endpoints:
 *   POST /api/payment/razorpay/callback  → HDFC CollectNow Hosted Checkout callback (no auth)
 *                                          Razorpay POSTs here after payment attempt.
 *                                          Verifies signature, fetches payment details (audit),
 *                                          fulfills order, redirects user to frontend success page.
 *
 *   POST /api/payment/razorpay/verify    → Legacy fallback verify (authenticated, kept for edge cases)
 *   GET  /api/payment/status/:orderId    → Poll order status (authenticated)
 *   GET  /api/payment/orders             → List user's orders (authenticated)
 */

import Order from '../models/Order.js';
import Registration from '../models/Registration.js';
import Team from '../models/Team.js';
import TeamMember from '../models/TeamMember.js';
import Ticket from '../models/Ticket.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import PaymentAuditLog from '../models/PaymentAuditLog.js';
import mongoose from 'mongoose';

// ─── Feature Flags ────────────────────────────────────────────────────────────
// When true, a registration that is 'waitlisted' or 'cancelled' at the time
// a captured payment arrives will be auto-upgraded to 'confirmed' rather than
// blocking fulfillment. This is the correct behaviour: the user has already paid....
const ENABLE_SAFE_RECOVERY = true;

import { fetchPaymentDetails, fetchPaymentsByOrderId, verifyPaymentSignature, verifyWebhookSignature } from '../services/payment/paymentGateway.service.js';
import { linkRegistrationsToOrder, tryBeginFulfillment } from '../services/order/orderService.js';
import { issueTicket } from '../services/ticketService.js';
import { getEventById } from '../services/eventConfig.service.js';
import { ensureOrderFulfilled } from '../services/fulfillmentService.js';
import WebhookEvent from '../models/WebhookEvent.js';

import { success, error } from '../utils/response.js';
import logger from '../config/logger.js';

// ─── Helper: Build FRONTEND redirect URL ─────────────────────────────────────

function buildRedirectUrl(status, orderId) {
  const base = (process.env.RAZORPAY_RETURN_URL || `${process.env.FRONTEND_URL?.split(',')[0]?.trim() || 'http://localhost:5173'}/payment/success`).replace(/\/$/, '');
  const url = new URL(base);
  if (orderId) url.searchParams.set('orderId', orderId);
  url.searchParams.set('status', status);
  return url.toString();
}

// ─── Helper: Log Fetch Payment Details call ───────────────────────────────────

async function fetchAndLogPaymentDetails(razorpayPaymentId, razorpayOrderId, auditLogId) {
  const fetchRequest = {
    payment_id: razorpayPaymentId,
    razorpay_order_id: razorpayOrderId,
    timestamp: new Date().toISOString(),
    endpoint: `GET https://api.razorpay.com/v1/payments/${razorpayPaymentId}`,
  };

  logger.info(
    `[HDFC-AUDIT] FETCH_PAYMENT_DETAILS_REQUEST order_id=${razorpayOrderId} payment_id=${razorpayPaymentId} at=${fetchRequest.timestamp} endpoint=${fetchRequest.endpoint}`
  );

  let fetchResponse = null;
  let fetchError = null;

  try {
    const details = await fetchPaymentDetails(razorpayPaymentId);
    fetchResponse = {
      id: details.id,
      order_id: details.order_id,
      amount: details.amount,         // paise
      currency: details.currency,
      status: details.status,
      timestamp: new Date().toISOString(),
    };

    logger.info(
      `[HDFC-AUDIT] FETCH_PAYMENT_DETAILS_RESPONSE payment_id=${fetchResponse.id} order_id=${fetchResponse.order_id} ` +
      `amount=${fetchResponse.amount} currency=${fetchResponse.currency} gateway_status=${fetchResponse.status} at=${fetchResponse.timestamp}`
    );

    // Persist to audit log
    if (auditLogId) {
      await PaymentAuditLog.findByIdAndUpdate(auditLogId, {
        $set: {
          fetch_payment_details_request: fetchRequest,
          fetch_payment_details_response: fetchResponse,
        },
      });
    }

    return { fetchRequest, fetchResponse, details };
  } catch (err) {
    fetchError = { message: err?.message || String(err), timestamp: new Date().toISOString() };
    logger.warn(`[FetchPaymentDetails] ERROR payment_id=${razorpayPaymentId}: ${err?.message}`);

    if (auditLogId) {
      await PaymentAuditLog.findByIdAndUpdate(auditLogId, {
        $set: {
          fetch_payment_details_request: fetchRequest,
          fetch_payment_details_response: { error: fetchError },
        },
      });
    }

    throw err;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PRIMARY: HDFC CollectNow Hosted Checkout Callback
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/payment/razorpay/callback
 *
 * HDFC CollectNow / Razorpay Hosted Checkout — server-to-server callback.
 *
 * Razorpay POSTs application/x-www-form-urlencoded to this endpoint after
 * the user completes payment on the hosted checkout page. No frontend JS
 * handler is involved — this IS the primary payment verification path.
 *
 * This endpoint:
 *   1. Verifies HMAC-SHA256 payment signature
 *   2. Calls Fetch Payment Details API and logs full request/response in PaymentAuditLog
 *   3. Validates amount, currency, and order binding
 *   4. Acquires idempotent fulfillment lock
 *   5. Creates registrations, tickets, sends emails
 *   6. Redirects user's browser to frontend success/failure page
 *
 * No authentication middleware — called by Razorpay, not the user.
 * Body parsed as urlencoded (configured in app.js for this route).
 */
export const handleRazorpayCallback = async (req, res, next) => {
  // Razorpay sends form-urlencoded (on success) or JSON (on failure via redirect: true)
  const razorpayOrderId  = req.body?.razorpay_order_id  || req.body?.razorpayOrderId;
  const razorpayPaymentId = req.body?.razorpay_payment_id || req.body?.razorpayPaymentId;
  const razorpaySignature = req.body?.razorpay_signature  || req.body?.razorpaySignature;

  logger.info(
    `[HDFC-AUDIT] CALLBACK_RECEIVED order_id=${razorpayOrderId} payment_id=${razorpayPaymentId} at=${new Date().toISOString()}`
  );

  // ── Create audit log immediately (captures the raw callback payload) ────────
  let auditLog = null;
  try {
    auditLog = await PaymentAuditLog.create({
      log_id: `aud_cb_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      order_id: razorpayOrderId || 'unknown',
      payment_id: razorpayPaymentId || null,
      request_payload: {
        razorpay_order_id:  razorpayOrderId,
        razorpay_payment_id: razorpayPaymentId,
        razorpay_signature: razorpaySignature ? '[present]' : '[missing]',
        raw_keys: Object.keys(req.body || {}),
        source: 'hosted_checkout_callback',
        received_at: new Date().toISOString(),
      },
      status: 'PENDING',
    });
  } catch (auditErr) {
    logger.warn(`[Callback] Failed to create audit log: ${auditErr?.message}`);
    // Non-fatal — continue processing
  }

  // ── Validate required fields ────────────────────────────────────────────────
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    logger.warn(
      `[Callback] Missing required fields — order_id=${razorpayOrderId} ` +
      `payment_id=${razorpayPaymentId} signature_present=${!!razorpaySignature}`
    );
    if (auditLog) {
      await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
        status: 'FAILED',
        response_payload: { error: 'Missing required payment fields in callback' },
      });
    }
    // Redirect user to generic failure page (no orderId known)
    return res.redirect(buildRedirectUrl('failed', razorpayOrderId || ''));
  }

  try {
    // ── Find internal Order ────────────────────────────────────────────────────
    const order = await Order.findOne({ razorpayOrderId });

    if (!order) {
      logger.warn(`[Callback] Order not found for razorpayOrderId=${razorpayOrderId}`);
      if (auditLog) {
        await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
          status: 'FAILED',
          response_payload: { error: 'Order not found', razorpayOrderId },
        });
      }
      return res.redirect(buildRedirectUrl('failed', ''));
    }

    // Update audit log with the internal order ID
    if (auditLog) {
      await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
        $set: { order_id: razorpayOrderId, internal_order_id: order.orderId },
      });
    }

    // ── Idempotency guard — already fulfilled ──────────────────────────────────
    if (order.status === 'success') {
      logger.info(`[Callback] Order ${order.orderId} already fulfilled — redirecting to success`);
      return res.redirect(buildRedirectUrl('success', order.orderId));
    }

    if (order.status === 'fulfilling') {
      logger.info(`[Callback] Order ${order.orderId} is currently being fulfilled by another process (webhook?) — waiting...`);
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 20; i++) {
        const cur = await Order.findById(order._id).lean();
        if (!cur) break;
        if (cur.status === 'success') return res.redirect(buildRedirectUrl('success', cur.orderId));
        if (['failed', 'cancelled'].includes(cur.status)) return res.redirect(buildRedirectUrl('failed', cur.orderId));
        await sleep(500);
      }
      // If it's still fulfilling after 10s, it might be stuck, but we shouldn't fail the user yet.
      // Redirect to success if it's confirmed in the DB later.
      return res.redirect(buildRedirectUrl('success', order.orderId));
    }

    if (order.status === 'refunded') {
      logger.warn(`[Callback] Order ${order.orderId} is refunded — cannot process callback`);
      return res.redirect(buildRedirectUrl('failed', order.orderId));
    }

    // ── Signature Verification (HMAC-SHA256) ───────────────────────────────────
    logger.info(`[Callback] Verifying HMAC signature for order=${order.orderId}`);
    const isValid = verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);

    if (!isValid) {
      logger.warn(
        `[Callback] INVALID signature — order=${order.orderId} ` +
        `payment_id=${razorpayPaymentId}`
      );
      await Order.findByIdAndUpdate(order._id, { status: 'failed', fulfillmentFailedAt: new Date() });
      await Transaction.findOneAndUpdate({ razorpay_order_id: razorpayOrderId }, { status: 'FAILED' });
      if (auditLog) {
        await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
          status: 'FAILED',
          response_payload: { error: 'Payment signature verification failed' },
        });
      }
      return res.redirect(buildRedirectUrl('failed', order.orderId));
    }

    logger.info(`[HDFC-AUDIT] SIGNATURE_VERIFY_SUCCESS internalOrderId=${order.orderId} razorpayOrderId=${razorpayOrderId}`);

    // ── Fetch Payment Details API (HDFC audit requirement) ────────────────────
    const expectedPaise = Math.round(order.totalAmount * 100);
    const expectedCurrency = order.currency || 'INR';

    let paymentDetails;
    try {
      const { details } = await fetchAndLogPaymentDetails(razorpayPaymentId, razorpayOrderId, auditLog?._id);
      paymentDetails = details;
    } catch (fetchErr) {
      logger.warn(`[Callback] fetchPaymentDetails failed: ${fetchErr?.message} — proceeding with signature-only verification`);
      // Per HDFC audit: do NOT block the flow if Fetch API times out after successful sig verify
      // The audit log already records the failure. Proceed.
    }

    // Validate payment details if available
    if (paymentDetails) {
      if (paymentDetails.order_id && String(paymentDetails.order_id) !== String(razorpayOrderId)) {
        logger.warn(`[Callback] Payment record order_id mismatch: got=${paymentDetails.order_id} expected=${razorpayOrderId}`);
        if (auditLog) {
          await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
            status: 'FAILED',
            response_payload: { error: 'Payment record does not match razorpayOrderId' },
          });
        }
        return res.redirect(buildRedirectUrl('failed', order.orderId));
      }

      if (typeof paymentDetails.amount === 'number' && paymentDetails.amount !== expectedPaise) {
        logger.warn(`[Callback] Amount mismatch order=${order.orderId} expected=${expectedPaise} got=${paymentDetails.amount}`);
        if (auditLog) {
          await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
            status: 'FAILED',
            response_payload: { error: 'Payment amount mismatch', expected: expectedPaise, received: paymentDetails.amount },
          });
        }
        return res.redirect(buildRedirectUrl('failed', order.orderId));
      }

      if (paymentDetails.currency && String(paymentDetails.currency).toUpperCase() !== expectedCurrency.toUpperCase()) {
        logger.warn(`[Callback] Currency mismatch order=${order.orderId} expected=${expectedCurrency} got=${paymentDetails.currency}`);
        if (auditLog) {
          await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
            status: 'FAILED',
            response_payload: { error: 'Payment currency mismatch' },
          });
        }
        return res.redirect(buildRedirectUrl('failed', order.orderId));
      }
    }

    // ── Idempotent fulfillment lock ────────────────────────────────────────────
    const { order: lockedOrder, acquired } = await tryBeginFulfillment(order._id, {
      gatewayRefId: razorpayPaymentId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      verificationSource: 'hosted_checkout_callback',
    });

    if (!acquired) {
      if (lockedOrder?.status === 'success') {
        logger.info(`[Callback] Order ${order.orderId} already fulfilled (lock contention) — redirecting success`);
        return res.redirect(buildRedirectUrl('success', order.orderId));
      }

      // Another process is fulfilling — wait briefly
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 20; i++) {
        const cur = await Order.findById(order._id).lean();
        if (!cur) break;
        if (cur.status === 'success') return res.redirect(buildRedirectUrl('success', cur.orderId));
        if (['failed', 'cancelled'].includes(cur.status)) return res.redirect(buildRedirectUrl('failed', cur.orderId));
        await sleep(500);
      }

      return res.redirect(buildRedirectUrl('pending', order.orderId));
    }

    // ── Persist gateway response snapshot ─────────────────────────────────────
    await Order.findByIdAndUpdate(order._id, {
      $set: {
        gatewayResponseSnapshot: {
          razorpayOrderId,
          razorpayPaymentId,
          razorpaySignature,
          verifiedAt: new Date(),
          verificationSource: 'hosted_checkout_callback',
          fetchPaymentDetailsStatus: paymentDetails?.status || 'not_fetched',
        },
        verifiedAt: new Date(),
      },
    });

    // ── Fulfill: create registrations, tickets, emails ─────────────────────────
    try {
      const reqUser = await User.findById(order.userId).select('name email').lean();

      if (!reqUser) {
        logger.error(`[Callback] User not found for order ${order.orderId}`);
        if (auditLog) {
          await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
            status: 'FAILED',
            response_payload: { error: 'User not found for order' },
          });
        }
        return res.redirect(buildRedirectUrl('failed', order.orderId));
      }

      const regIds = await fulfillPaidOrder(order, reqUser);
      await linkRegistrationsToOrder(order._id, regIds);

      // Accurately track ticket generation state so the reconciler can retry missing tickets.
      // Do NOT hardcode true — a QR failure mid-loop still confirms registrations but skips tickets.
      const cbExpected = regIds.length;
      const cbActual = await Ticket.countDocuments({
        registrationId: { $in: regIds },
        status: { $ne: 'cancelled' },
      });
      if (cbActual < cbExpected) {
        logger.warn(
          `[Callback:Validation] Ticket count mismatch for order ${order.orderId}: ` +
          `expected=${cbExpected} actual=${cbActual}. ` +
          `ticketGenerated=false — reconciler will retry missing tickets.`
        );
      }

      await Order.findByIdAndUpdate(order._id, {
        $set: {
          status: 'success',
          fulfillmentCompletedAt: new Date(),
          registrationCreated: true,
          ticketGenerated: cbActual >= cbExpected,
          emailTriggered: true,
          razorpayPaymentId,
          razorpaySignature,
          registrationIds: regIds,
        },
      });

      await Transaction.findOneAndUpdate(
        { razorpay_order_id: razorpayOrderId },
        {
          $set: {
            status: 'SUCCESS',
            razorpay_payment_id: razorpayPaymentId,
            razorpay_signature: razorpaySignature,
          },
        }
      );

      const responsePayload = {
        orderId: order.orderId,
        paymentId: razorpayPaymentId,
        status: 'success',
        registrationCount: regIds.length,
        verificationSource: 'hosted_checkout_callback',
        fetchPaymentDetails: {
          status: paymentDetails?.status || 'not_fetched',
          amount: paymentDetails?.amount,
          currency: paymentDetails?.currency,
        },
      };

      if (auditLog) {
        await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
          status: 'SUCCESS',
          payment_id: razorpayPaymentId,
          response_payload: responsePayload,
        });
      }

      // ── FINAL AUDIT SUMMARY LOG ──────────────────────────────────────────
      logger.info(
        `[HDFC-AUDIT] TRANSACTION_COMPLETE_SUMMARY — ` +
        `status=SUCCESS internal_order_id=${order.orderId} razorpay_order_id=${razorpayOrderId} ` +
        `payment_id=${razorpayPaymentId} amount=${order.totalAmount} currency=${order.currency} ` +
        `timestamp=${new Date().toISOString()}`
      );

      return res.redirect(buildRedirectUrl('success', order.orderId));

    } catch (fulfillErr) {
      logger.error(`[Callback] Fulfillment error for order ${order.orderId}: ${fulfillErr?.message}`);
      await Transaction.findOneAndUpdate({ razorpay_order_id: razorpayOrderId }, { status: 'FAILED' });
      if (auditLog) {
        await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
          status: 'FAILED',
          response_payload: { error: fulfillErr?.message },
        });
      }
      await Order.findByIdAndUpdate(order._id, {
        $set: {
          status: 'failed',
          fulfillmentFailedAt: new Date(),
          fulfillmentError: fulfillErr?.message || 'Fulfillment failed',
        },
      });
      // Redirect to failure page — payment was captured but fulfillment failed
      // HDFC note: manually fulfil using order_id + payment_id in PaymentAuditLog
      return res.redirect(buildRedirectUrl('failed', order.orderId));
    }

  } catch (err) {
    logger.error(`[Callback] Unexpected error: ${err?.message}`);
    if (auditLog) {
      await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
        status: 'ERROR',
        response_payload: { error: err?.message },
      }).catch(() => {});
    }
    // Redirect rather than calling next(err) — this is a browser-facing redirect endpoint
    return res.redirect(buildRedirectUrl('failed', ''));
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// LEGACY FALLBACK: Frontend verify (kept for edge cases / manual verification)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/payment/razorpay/verify
 * Authenticated – legacy fallback for Standard Checkout compatibility.
 *
 * Body: { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderMongoId }
 *
 * NOTE: In the HDFC CollectNow Hosted Checkout flow, this endpoint is NOT
 * called by the normal payment flow. The callback endpoint handles it.
 * This is kept as a fallback for edge cases (e.g., user manually re-submits).
 */
export const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderMongoId } = req.body;

    const auditLog = await PaymentAuditLog.create({
      log_id: `aud_v_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      order_id: razorpayOrderId || 'unknown',
      payment_id: razorpayPaymentId || null,
      request_payload: { ...req.body, source: 'legacy_frontend_verify' },
      status: 'PENDING',
    });

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return error(res, 'razorpayOrderId, razorpayPaymentId, and razorpaySignature are required', 400);
    }

    const order = await Order.findOne({ razorpayOrderId });

    if (!order) {
      logger.warn(`[Verify] Order not found for razorpayOrderId=${razorpayOrderId}`);
      return error(res, 'Order not found', 404);
    }

    if (String(order.userId) !== String(req.user._id)) {
      logger.warn(`[Verify] Ownership mismatch userId=${req.user._id} orderId=${order.orderId}`);
      return error(res, 'Forbidden', 403);
    }

    if (orderMongoId && String(order._id) !== String(orderMongoId)) {
      return error(res, 'OrderMongoId does not match the provided razorpayOrderId', 400);
    }

    if (order.status === 'success') {
      logger.info(`[Verify] Order ${order.orderId} already fulfilled — returning cached result`);
      return success(res, {
        orderId: order.orderId,
        status: 'success',
        alreadyProcessed: true,
        registrationIds: order.registrationIds,
      }, 'Payment already verified');
    }

    if (order.status === 'refunded') {
      return error(res, `Order is in status '${order.status}' and cannot be verified`, 400);
    }

    const isValid = verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);

    if (!isValid) {
      await Order.findByIdAndUpdate(order._id, { status: 'failed', fulfillmentFailedAt: new Date() });
      await Transaction.findOneAndUpdate({ razorpay_order_id: razorpayOrderId }, { status: 'FAILED' });
      await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
        status: 'FAILED',
        response_payload: { error: 'Payment signature verification failed' },
      });
      logger.warn(`[Verify] INVALID signature for orderId=${order.orderId}`);
      return error(res, 'Payment signature verification failed. Payment not accepted.', 400);
    }

    // Fetch payment details with full audit logging
    if (fetchPaymentDetails) {
      const expectedPaise = Math.round(order.totalAmount * 100);
      const expectedCurrency = order.currency || 'INR';
      try {
        const { details: paymentDetails } = await fetchAndLogPaymentDetails(
          razorpayPaymentId, razorpayOrderId, auditLog._id
        );
        if (paymentDetails?.order_id && String(paymentDetails.order_id) !== String(razorpayOrderId)) {
          return error(res, 'Payment record does not match razorpayOrderId', 400);
        }
        if (typeof paymentDetails?.amount === 'number' && paymentDetails.amount !== expectedPaise) {
          return error(res, 'Payment amount mismatch', 400);
        }
        if (paymentDetails?.currency && String(paymentDetails.currency).toUpperCase() !== expectedCurrency.toUpperCase()) {
          return error(res, 'Payment currency mismatch', 400);
        }
      } catch (fetchErr) {
        logger.warn(`[Verify] Failed to fetch payment details: ${fetchErr?.message || fetchErr}`);
        return error(res, 'Unable to validate payment details from gateway', 503);
      }
    }

    const { order: lockedOrder, acquired } = await tryBeginFulfillment(order._id, {
      gatewayRefId: razorpayPaymentId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      verificationSource: 'legacy_frontend_verify',
    });

    if (!acquired) {
      if (lockedOrder?.status === 'success') {
        return success(res, {
          orderId: lockedOrder.orderId,
          status: 'success',
          alreadyProcessed: true,
          registrationIds: lockedOrder.registrationIds,
        }, 'Payment already verified');
      }

      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 20; i += 1) {
        const cur = await Order.findById(order._id).lean();
        if (!cur) break;
        if (cur.status === 'success') {
          return success(res, {
            orderId: cur.orderId,
            status: 'success',
            alreadyProcessed: true,
            registrationIds: cur.registrationIds,
          }, 'Payment already fulfilled');
        }
        if (['failed', 'cancelled'].includes(cur.status)) {
          return error(res, `Order fulfillment did not complete (status: '${cur.status}')`, 409);
        }
        await sleep(500);
      }

      return error(res, 'Payment verification is being processed. Please retry shortly.', 409);
    }

    logger.info(`[Verify] Verified: order=${order.orderId} paymentId=${razorpayPaymentId}`);

    await Order.findByIdAndUpdate(order._id, {
      $set: {
        gatewayResponseSnapshot: { razorpayOrderId, razorpayPaymentId, razorpaySignature, verifiedAt: new Date() },
        verifiedAt: new Date(),
      },
    });

    try {
      const updatedOrder = await Order.findById(order._id).lean();
      const reqUser = await User.findById(order.userId).select('name email').lean();
      if (!reqUser) return error(res, 'User not found for order', 404);

      const regIds = await fulfillPaidOrder(updatedOrder, reqUser);
      await linkRegistrationsToOrder(order._id, regIds);

      logger.info(`[Verify] Paid order ${order.orderId} fulfilled: ${regIds.length} registration(s)`);

      await Order.findByIdAndUpdate(order._id, {
        $set: {
          status: 'success',
          fulfillmentCompletedAt: new Date(),
          registrationCreated: true,
          ticketGenerated: true,
          emailTriggered: true,
          razorpayPaymentId,
          razorpaySignature,
        },
      });
      await Transaction.findOneAndUpdate(
        { razorpay_order_id: razorpayOrderId },
        {
          $set: {
            status: 'SUCCESS',
            razorpay_payment_id: razorpayPaymentId,
            razorpay_signature: razorpaySignature,
          },
        }
      );

      const responsePayload = {
        orderId: order.orderId,
        paymentId: razorpayPaymentId,
        status: 'success',
        registrationCount: regIds.length,
        verificationLogs: {
          paymentId: razorpayPaymentId,
          dbStatus: 'SUCCESS',
          razorpayStatus: 'captured',
          signatureVerified: true,
          timestamp: new Date(),
        },
      };

      await PaymentAuditLog.findByIdAndUpdate(auditLog._id, {
        status: 'SUCCESS',
        response_payload: responsePayload,
      });

      return success(res, responsePayload, 'Payment verified and registration complete');
    } catch (fulfillErr) {
      await Transaction.findOneAndUpdate({ razorpay_order_id: razorpayOrderId }, { status: 'FAILED' });
      await PaymentAuditLog.findByIdAndUpdate(auditLog._id, { status: 'FAILED', response_payload: { error: fulfillErr?.message } });
      await Order.findByIdAndUpdate(order._id, {
        $set: {
          status: 'failed',
          fulfillmentFailedAt: new Date(),
          fulfillmentError: fulfillErr?.message || 'Fulfillment failed',
        },
      });
      throw fulfillErr;
    }
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// WEBHOOK: Razorpay payment.captured (kept as secondary safety net)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Razorpay webhook endpoint (No authentication).
 * 
 * HARDENED LOGIC:
 * 1. Verifies HMAC signature.
 * 2. Immediately logs event to WebhookEvent and returns 200 OK to Razorpay.
 * 3. Processes fulfillment in the background (setImmediate).
 * 4. Handles: payment.captured, order.paid, payment.failed, payment.pending.
 */
export const handleRazorpayWebhook = async (req, res) => {
  const rawBodyBuffer = req.body;
  const signature = req.headers['x-razorpay-signature'];

  // 1. Signature Verification
  const isValid = verifyWebhookSignature(rawBodyBuffer, signature);
  if (!isValid) {
    logger.warn('[Webhook] Unauthorized webhook attempt: invalid signature');
    return res.status(403).json({ error: 'invalid_signature' });
  }

  // 2. Parse Payload
  let webhookBody;
  try {
    webhookBody = JSON.parse(rawBodyBuffer.toString('utf8'));
  } catch (err) {
    logger.warn(`[Webhook] Invalid JSON: ${err.message}`);
    return res.status(400).json({ error: 'invalid_json' });
  }

  const { event: eventType, payload } = webhookBody;
  const eventId = webhookBody.id || `evt_${Date.now()}`;

  // 3. Log Event for Idempotency
  let dbEvent;
  try {
    const paymentEntity = payload?.payment?.entity || payload?.order?.entity;
    const razorpayOrderId = paymentEntity?.order_id || paymentEntity?.id;
    const razorpayPaymentId = payload?.payment?.entity?.id || null;

    dbEvent = await WebhookEvent.create({
      eventId,
      eventType,
      payload: webhookBody,
      razorpayOrderId,
      razorpayPaymentId,
      status: 'received'
    });
  } catch (err) {
    if (err.code === 11000) {
      logger.info(`[Webhook] Duplicate event ignored: ${eventId}`);
      return res.status(200).json({ duplicate: true });
    }
    logger.error(`[Webhook] Failed to log event: ${err.message}`);
    return res.status(500).json({ error: 'db_error' });
  }

  // 4. Return 200 immediately to Razorpay to prevent retry timeouts
  res.status(200).json({ success: true, eventId: dbEvent._id });

  // 5. Background Processing
  setImmediate(async () => {
    try {
      await WebhookEvent.findByIdAndUpdate(dbEvent._id, { status: 'processing', processingStartedAt: new Date() });
      
      const paymentEntity = payload?.payment?.entity || payload?.order?.entity;
      const razorpayOrderId = paymentEntity?.order_id || (eventType === 'order.paid' ? paymentEntity?.id : null);
      
      if (!razorpayOrderId) {
        throw new Error(`Event ${eventType} missing order_id`);
      }

      const order = await Order.findOne({ razorpayOrderId });
      if (!order) {
        throw new Error(`Order not found for rzpOrderId=${razorpayOrderId}`);
      }

      switch (eventType) {
        case 'order.paid':
        case 'payment.captured':
          logger.info(`[Webhook] Processing ${eventType} for order ${order.orderId}`);
          await Order.findByIdAndUpdate(order._id, { $set: { razorpayPaymentId: payload?.payment?.entity?.id || order.razorpayPaymentId } });
          await ensureOrderFulfilled(order._id);
          break;

        case 'payment.failed': {
          // ── Guard A: in-memory fast-path ──────────────────────────────────
          if (['success', 'fulfilling'].includes(order.status)) {
            logger.warn(
              `[Webhook] payment.failed IGNORED — order ${order.orderId} already status="${order.status}" ` +
              `(razorpayOrderId=${razorpayOrderId})`
            );
            break;
          }

          // ── Guard D: verify via Razorpay API before marking failed ─────────
          // fetchPaymentsByOrderId returns an array of { id, order_id, amount,
          // currency, status, method, captured } (see razorpayProvider.js L170-178).
          try {
            const payments = await fetchPaymentsByOrderId(razorpayOrderId);
            const hasCaptured = Array.isArray(payments) && payments.some(p => p.status === 'captured');
            if (hasCaptured) {
              logger.warn(
                `[Webhook] payment.failed SUPPRESSED — Razorpay API shows a captured payment for ` +
                `order ${order.orderId}. Routing to ensureOrderFulfilled.`
              );
              await ensureOrderFulfilled(order._id);
              break;
            }
          } catch (apiErr) {
            // Non-fatal: fall through to atomic DB guard
            logger.warn(
              `[Webhook] payment.failed — fetchPaymentsByOrderId error (${apiErr.message}); ` +
              `falling through to atomic DB guard.`
            );
          }

          // ── Guard C: atomic DB write — only when NOT success/fulfilling ────
          const failResult = await Order.findOneAndUpdate(
            { _id: order._id, status: { $nin: ['success', 'fulfilling'] } },
            { $set: { status: 'failed', fulfillmentError: 'Payment failed at gateway' } },
            { new: true }
          );
          if (!failResult) {
            logger.warn(
              `[Webhook] payment.failed atomic guard blocked — order ${order.orderId} ` +
              `moved to success/fulfilling before write. No overwrite applied.`
            );
            break;
          }
          // Only update Transaction if the order was actually updated
          await Transaction.findOneAndUpdate(
            { razorpay_order_id: razorpayOrderId },
            { $set: { status: 'FAILED' } }
          );
          logger.warn(`[Webhook] payment.failed applied to order ${order.orderId}`);
          break;
        }

        case 'payment.pending': {
          // ── Guard B+C: atomic — cannot overwrite success/fulfilling ────────
          const pendResult = await Order.findOneAndUpdate(
            { _id: order._id, status: { $nin: ['success', 'fulfilling'] } },
            { $set: { status: 'pending_verification' } },
            { new: true }
          );
          if (!pendResult) {
            logger.info(
              `[Webhook] payment.pending atomic guard blocked — order ${order.orderId} ` +
              `already in success/fulfilling state. No overwrite applied.`
            );
          } else {
            logger.info(`[Webhook] payment.pending applied to order ${order.orderId}`);
          }
          break;
        }

        default:
          logger.info(`[Webhook] Unhandled event type: ${eventType}`);
      }

      await WebhookEvent.findByIdAndUpdate(dbEvent._id, { status: 'processed', processingCompletedAt: new Date() });

    } catch (err) {
      logger.error(`[Webhook Process Error] Event=${eventId}: ${err.message}`);
      await WebhookEvent.findByIdAndUpdate(dbEvent._id, { status: 'failed', error: err.message });
    }
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// Best-effort cancel / fail (frontend signals)
// ─────────────────────────────────────────────────────────────────────────────

export const cancelRazorpayOrder = async (req, res, next) => {
  try {
    const { orderMongoId } = req.params;
    if (!orderMongoId) return error(res, 'orderMongoId is required', 400);

    const order = await Order.findOneAndUpdate(
      { _id: orderMongoId, userId: req.user._id, status: { $in: ['pending', 'payment_initiated'] } },
      { $set: { status: 'cancelled' } },
      { new: true }
    );

    if (!order) return error(res, 'Order not found or cannot be cancelled', 409);

    return success(res, { orderId: order.orderId, status: 'cancelled' }, 'Order cancelled');
  } catch (err) {
    next(err);
  }
};

export const failRazorpayOrder = async (req, res, next) => {
  try {
    const { orderMongoId } = req.params;
    const { reason } = req.body || {};
    if (!orderMongoId) return error(res, 'orderMongoId is required', 400);

    const safeReason = typeof reason === 'string' ? reason.slice(0, 500) : null;

    const order = await Order.findOneAndUpdate(
      { _id: orderMongoId, userId: req.user._id, status: { $in: ['pending', 'payment_initiated'] } },
      {
        $set: {
          status: 'failed',
          fulfillmentFailedAt: new Date(),
          fulfillmentError: safeReason,
        },
      },
      { new: true }
    );

    if (!order) return error(res, 'Order not found or cannot be marked failed', 409);

    return success(res, { orderId: order.orderId, status: 'failed' }, 'Order marked failed');
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// Status / Orders
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/payment/status/:orderId
 * Authenticated. Returns the confirmed database status of an order.
 * Used by PaymentSuccessPage to show transaction details to the user.
 */
export const getPaymentStatus = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const isMongoId = mongoose.Types.ObjectId.isValid(orderId);
    
    // Safety check: ensure the order belongs to the requester
    const order = await Order.findOne(
      isMongoId
        ? { _id: orderId, userId: req.user._id }
        : { orderId, userId: req.user._id }
    )
      .select('orderId status totalAmount isFreeOrder currency registrationIds razorpayOrderId razorpayPaymentId createdAt')
      .lean();

    if (!order) return error(res, 'Order not found', 404);

    return success(res, {
      orderId: order.orderId,
      paymentId: order.razorpayPaymentId || '—',
      dbStatus: order.status.toUpperCase(),
      amount: order.totalAmount,
      timestamp: order.createdAt,
      order,
    }, 'Order status fetched');
  } catch (err) {
    next(err);
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .select('orderId status totalAmount isFreeOrder currency itemsSnapshot registrationIds razorpayPaymentId createdAt')
      .sort({ createdAt: -1 })
      .lean();

    return success(res, { orders }, 'Orders fetched');
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// Internal: fulfillPaidOrder
// ─────────────────────────────────────────────────────────────────────────────

async function fulfillPaidOrder(order, reqUser) {
  const userId = order.userId;
  const regIds = [];

  for (const item of order.itemsSnapshot) {
    const eventId = item.eventId;
    const event = getEventById(eventId);
    const eventTitle = item.eventTitle || event?.title || eventId;
    const registrationData = item.extraFields || {};

    if (item.registrationMode === 'team') {
      // [AUDIT FIX] Late-stage capacity re-check
      const currentCount = await Registration.countDocuments({ eventId, status: { $ne: 'cancelled' } });
      if (event && event.capacity > 0 && currentCount >= event.capacity) {
        logger.error(`[CRITICAL-AUDIT] Capacity exceeded for ${eventTitle} during fulfillment of order ${order.orderId}. Proceeding anyway because payment is captured.`);
      }

      const existingLeaderReg = await Registration.findOne({
        userId,
        eventId,
        status: { $ne: 'cancelled' },
      }).lean();

      // [RECOVERY] If the leader's registration is 'waitlisted'/'cancelled' at callback time
      // but payment is already captured, auto-confirm rather than blocking.
      // Throwing here would leave real money captured with no fulfillment.
      if (existingLeaderReg && ['waitlisted', 'cancelled'].includes(existingLeaderReg.status)) {
        if (ENABLE_SAFE_RECOVERY) {
          logger.warn(
            `[CRITICAL-AUDIT:Recovery] Leader registration ${existingLeaderReg._id} has ` +
            `status='${existingLeaderReg.status}' but payment is captured — auto-confirming. ` +
            `previousStatus=${existingLeaderReg.status} newStatus=confirmed ` +
            `orderId=${order.orderId} userId=${userId} event="${eventTitle}"`
          );
          // Fall through — the existing-reg branch below will set status='confirmed'.
        } else {
          const msg = `Fulfillment blocked: registration status for ${eventTitle} is now ${existingLeaderReg.status}`;
          logger.error(`[CRITICAL-AUDIT] ${msg} orderId=${order.orderId} userId=${userId}`);
          throw new Error(msg);
        }
      }

      let team;
      let leaderReg;

      if (existingLeaderReg) {
        leaderReg = existingLeaderReg;
        if (existingLeaderReg.teamId) {
          team = await Team.findById(existingLeaderReg.teamId).lean();
        } else {
          logger.info(`[HDFC-AUDIT] Creating recovery team for order ${order.orderId} leader ${userId}`);
          team = await Team.create({
            eventId,
            leaderId: userId,
            teamName: (item.teamName || 'My Team').trim(),
          });
          // Also link the leader as a team member if missing (Idempotent Check)
          const existingMem = await TeamMember.findOne({ teamId: team._id, userId });
          if (!existingMem) {
            await TeamMember.create({ teamId: team._id, userId, status: 'confirmed' });
          }
        }

        logger.info(`[HDFC-AUDIT] Updating existing leader registration ${leaderReg._id} for order ${order.orderId}`);
        await Registration.findByIdAndUpdate(leaderReg._id, {
          $set: {
            teamId: team._id,
            pricingSnapshot: item,
            registrationData,
            orderId: order._id,
            status: 'confirmed',
            memberCount: item.memberCount,
            referralCodeUsed: order.referralCodeUsed || null,
          },
        });
      } else {
        logger.info(`[HDFC-AUDIT] Creating new team and leader registration for order ${order.orderId}`);
        team = await Team.create({
          eventId,
          leaderId: userId,
          teamName: (item.teamName || 'My Team').trim(),
        });
        leaderReg = await Registration.create({
          userId,
          eventId,
          teamId: team._id,
          registrationMode: 'team',
          memberCount: item.memberCount,
          pricingSnapshot: item,
          registrationData,
          orderId: order._id,
          status: 'confirmed',
          referralCodeUsed: order.referralCodeUsed || null,
        });

        // Defensive check: only create TeamMember if it doesn't already exist from a parallel process/legacy record
        const existingMem = await TeamMember.findOne({ teamId: team._id, userId });
        if (!existingMem) {
          await TeamMember.create({ teamId: team._id, userId, status: 'confirmed' });
        }
      }

      if (!team || !leaderReg) {
        const errMsg = `Fulfillment failed: could not create/find team or leader registration for ${eventTitle}`;
        logger.error(`[HDFC-AUDIT] ${errMsg} userId=${userId} orderId=${order.orderId}`);
        throw new Error(errMsg);
      }

      regIds.push(leaderReg._id);

      const existingLeaderTicket = await Ticket.findOne({
        registrationId: leaderReg._id,
        status: { $ne: 'cancelled' },
      }).lean();
      if (!existingLeaderTicket) {
        logger.info(`[HDFC-AUDIT] Issuing leader ticket for order ${order.orderId} reg ${leaderReg._id}`);
        await issueTicket({
          userId,
          eventId,
          registrationId: leaderReg._id,
          teamId: team._id,
          userEmail: reqUser.email,
          userName: reqUser.name,
          eventName: eventTitle,
        }).catch((tErr) =>
          logger.warn(
            `[HDFC-AUDIT] Leader ticket issue failed — registration is confirmed, reconciler will retry. ` +
            `orderId=${order.orderId} reg=${leaderReg._id} err=${tErr.message}`
          )
        );
      }

      for (const memberId of (item.members || [])) {
        const existingMemReg = await Registration.findOne({
          userId: memberId,
          eventId,
          status: { $ne: 'cancelled' },
        }).lean();

        if (existingMemReg) {
          regIds.push(existingMemReg._id);
          logger.info(`[HDFC-AUDIT] Updating existing member registration ${existingMemReg._id} for member ${memberId}`);
          await Registration.findByIdAndUpdate(existingMemReg._id, {
            $set: {
              pricingSnapshot: item,
              registrationData,
              orderId: order._id,
              status: 'confirmed',
              memberCount: item.memberCount,
              referralCodeUsed: order.referralCodeUsed || null,
            },
          });

          // Idempotent TeamMember check for existing member
          const existingMemEntry = await TeamMember.findOne({ teamId: team._id, userId: memberId });
          if (!existingMemEntry) {
            await TeamMember.create({ teamId: team._id, userId: memberId, status: 'confirmed' });
          }

          const existingMemTicket = await Ticket.findOne({
            registrationId: existingMemReg._id,
            status: { $ne: 'cancelled' },
          }).lean();
          if (!existingMemTicket) {
            const memberUser = await User.findById(memberId).select('name email').lean();
            if (memberUser) {
              logger.info(`[HDFC-AUDIT] Issuing member ticket for member ${memberId} reg ${existingMemReg._id}`);
              await issueTicket({
                userId: memberId,
                eventId,
                registrationId: existingMemReg._id,
                teamId: existingMemReg.teamId || team._id,
                userEmail: memberUser.email,
                userName: memberUser.name,
                eventName: eventTitle,
              }).catch((tErr) =>
                logger.warn(
                  `[HDFC-AUDIT] Member ticket issue failed — registration is confirmed, reconciler will retry. ` +
                  `orderId=${order.orderId} memberId=${memberId} reg=${existingMemReg._id} err=${tErr.message}`
                )
              );
            }
          }
          continue;
        }

        logger.info(`[HDFC-AUDIT] Creating new member registration for member ${memberId} in order ${order.orderId}`);
        const memReg = await Registration.create({
          userId: memberId,
          eventId,
          teamId: team._id,
          registrationMode: 'team',
          memberCount: item.memberCount,
          pricingSnapshot: item,
          registrationData,
          orderId: order._id,
          status: 'confirmed',
          referralCodeUsed: order.referralCodeUsed || null,
        });
        
        // Idempotent TeamMember check
        const existingMemberEntry = await TeamMember.findOne({ teamId: team._id, userId: memberId });
        if (!existingMemberEntry) {
          await TeamMember.create({ teamId: team._id, userId: memberId, status: 'confirmed' });
        }
        regIds.push(memReg._id);

        const memberUser = await User.findById(memberId).select('name email').lean();
        if (memberUser) {
          logger.info(`[HDFC-AUDIT] Issuing member ticket for member ${memberId} reg ${memReg._id}`);
          await issueTicket({
            userId: memberId,
            eventId,
            registrationId: memReg._id,
            teamId: team._id,
            userEmail: memberUser.email,
            userName: memberUser.name,
            eventName: eventTitle,
          }).catch((tErr) =>
            logger.warn(
              `[HDFC-AUDIT] New member ticket issue failed — registration is confirmed, reconciler will retry. ` +
              `orderId=${order.orderId} memberId=${memberId} reg=${memReg._id} err=${tErr.message}`
            )
          );
        }
      }

      // [FIX] If per_team flat fee, confirm any remaining team members that weren't in the cart snapshot.
      // This handles cases where members were added via admin portal but didn't sync to the leader's cart.
      if (item.pricingMode === 'per_team') {
        const lingeringRegs = await Registration.find({
          teamId: team._id,
          eventId,
          status: { $in: ['pending', 'selected', 'waitlisted'] },
        }).lean();

        for (const r of lingeringRegs) {
          logger.info(`[HDFC-FIX] Auto-confirming lingering team registration ${r._id} for team ${team._id} (order ${order.orderId})`);
          await Registration.findByIdAndUpdate(r._id, {
            $set: {
              status: 'confirmed',
              orderId: order._id,
              pricingSnapshot: item,
            },
          });

          // Track in regIds so the post-fulfillment count validation includes these members.
          regIds.push(r._id);

          // Ensure ticket is issued for these late-joined/skipped members
          const existingTicket = await Ticket.findOne({ registrationId: r._id, status: { $ne: 'cancelled' } }).lean();
          if (!existingTicket) {
            const mUser = await User.findById(r.userId).select('name email').lean();
            if (mUser) {
              await issueTicket({
                userId: r.userId,
                eventId,
                registrationId: r._id,
                teamId: team._id,
                userEmail: mUser.email,
                userName: mUser.name,
                eventName: eventTitle,
              }).catch((tErr) =>
                logger.warn(
                  `[HDFC-FIX] Lingering member ticket issue failed — registration is confirmed, reconciler will retry. ` +
                  `orderId=${order.orderId} userId=${r.userId} reg=${r._id} err=${tErr.message}`
                )
              );
            }
          }
        }
      }

      // [FIX] Any confirmed registration on this team must have a ticket. Order snapshots can omit
      // member IDs (e.g. hackathon cart sync bug, stale frontend); DB registrations are authoritative.
      const allTeamRegs = await Registration.find({
        teamId: team._id,
        eventId,
        status: 'confirmed',
      }).lean();
      for (const r of allTeamRegs) {
        if (!regIds.some((id) => String(id) === String(r._id))) {
          regIds.push(r._id);
        }
        const existingTeamRegTicket = await Ticket.findOne({
          registrationId: r._id,
          status: { $ne: 'cancelled' },
        }).lean();
        if (!existingTeamRegTicket) {
          const regUser = await User.findById(r.userId).select('name email').lean();
          if (regUser) {
            logger.info(
              `[HDFC-FIX] Issuing missing team ticket reg=${r._id} user=${r.userId} team=${team._id} order=${order.orderId}`
            );
            await issueTicket({
              userId: r.userId,
              eventId,
              registrationId: r._id,
              teamId: team._id,
              userEmail: regUser.email,
              userName: regUser.name,
              eventName: eventTitle,
            });
          }
        }
      }
    } else {
      // [AUDIT FIX] Late-stage capacity re-check
      const currentCount = await Registration.countDocuments({ eventId, status: { $ne: 'cancelled' } });
      if (event && event.capacity > 0 && currentCount >= event.capacity) {
        logger.error(`[CRITICAL-AUDIT] Capacity exceeded for ${eventTitle} (solo) during fulfillment of order ${order.orderId}. Proceeding anyway because payment is captured.`);
      }

      const existingReg = await Registration.findOne({
        userId,
        eventId,
        status: { $ne: 'cancelled' },
      }).lean();

      // [RECOVERY] If the individual registration is 'waitlisted'/'cancelled' at callback time
      // but payment is already captured, auto-confirm rather than blocking.
      if (existingReg && ['waitlisted', 'cancelled'].includes(existingReg.status)) {
        if (ENABLE_SAFE_RECOVERY) {
          logger.warn(
            `[CRITICAL-AUDIT:Recovery] Individual registration ${existingReg._id} has ` +
            `status='${existingReg.status}' but payment is captured — auto-confirming. ` +
            `previousStatus=${existingReg.status} newStatus=confirmed ` +
            `orderId=${order.orderId} userId=${userId} event="${eventTitle}"`
          );
          // Fall through — the existing-reg branch below will set status='confirmed'.
        } else {
          const msg = `Fulfillment blocked: registration status for ${eventTitle} is now ${existingReg.status}`;
          logger.error(`[CRITICAL-AUDIT] ${msg} orderId=${order.orderId} userId=${userId}`);
          throw new Error(msg);
        }
      }

      let reg = existingReg;
      if (!reg) {
        reg = await Registration.create({
          userId,
          eventId,
          teamId: null,
          registrationMode: 'individual',
          memberCount: 1,
          pricingSnapshot: item,
          registrationData,
          orderId: order._id,
          status: 'confirmed',
          referralCodeUsed: order.referralCodeUsed || null,
        });
      } else {
        await Registration.findByIdAndUpdate(reg._id, {
          $set: {
            pricingSnapshot: item,
            registrationData,
            orderId: order._id,
            status: 'confirmed',
            memberCount: 1,
            referralCodeUsed: order.referralCodeUsed || null,
          },
        });
      }

      if (!reg) {
        throw new Error(`Fulfillment failed: could not create/find individual registration for ${eventTitle}`);
      }
      regIds.push(reg._id);

      const existingTicket = await Ticket.findOne({
        registrationId: reg._id,
        status: { $ne: 'cancelled' },
      }).lean();
      if (!existingTicket) {
        await issueTicket({
          userId,
          eventId,
          registrationId: reg._id,
          teamId: null,
          userEmail: reqUser.email,
          userName: reqUser.name,
          eventName: eventTitle,
        }).catch((tErr) =>
          logger.warn(
            `[HDFC-AUDIT] Individual ticket issue failed — registration is confirmed, reconciler will retry. ` +
            `orderId=${order.orderId} userId=${userId} reg=${reg._id} err=${tErr.message}`
          )
        );
      }
    }
  }

  return regIds;
}
