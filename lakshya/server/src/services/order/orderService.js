/**
 * Lakshya 2026 – Order Service
 * ---------------------------------------------------------------
 * Manages the lifecycle of an Order document.
 * This is the source of truth for what has been paid / registered.
 */

import crypto from 'crypto';
import Order from '../../models/Order.js';
import logger from '../../config/logger.js';

/**
 * Generate a short, unique, human-readable order ID.
 * Format: LKY-<timestamp5>-<random4>
 */
function generateOrderId() {
  const ts = Date.now().toString(36).toUpperCase().slice(-5);
  const rnd = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `LKY-${ts}-${rnd}`;
}

/**
 * Create a new Order in 'pending' state.
 *
 * @param {string|ObjectId}  userId
 * @param {Array}            validatedItems  – from calculateCartTotal().items
 * @param {Object}           opts
 * @param {string}           [opts.gatewayName]
 * @param {string}           [opts.referralCode]
 * @returns {Promise<Order>}
 */
export async function createPendingOrder(userId, validatedItems, opts = {}) {
  const totalAmount = validatedItems.reduce((s, i) => s + i.subtotal, 0);
  const isFreeOrder = totalAmount === 0;

  const order = await Order.create({
    orderId: generateOrderId(),
    userId,
    itemsSnapshot: validatedItems,
    totalAmount,
    isFreeOrder,
    currency: 'INR',
    status: 'pending',
    gatewayName: opts.gatewayName || null,
    referralCodeUsed: opts.referralCode || null,
  });

  logger.info(`Order created: ${order.orderId} user=${userId} total=${totalAmount} free=${isFreeOrder}`);
  return order;
}

/**
 * Transition order to payment_initiated and attach attempt metadata.
 */
export async function lockOrderForPayment(orderId, gatewayName) {
  const order = await Order.findById(orderId);
  if (!order) throw new Error(`Order not found: ${orderId}`);
  if (order.status !== 'pending') {
    throw new Error(`Order ${order.orderId} is in status '${order.status}', cannot initiate payment`);
  }

  order.status = 'payment_initiated';
  order.gatewayName = gatewayName;
  await order.save();

  logger.info(`Order ${order.orderId} locked for payment via ${gatewayName}`);
  return order;
}

/**
 * Acquire an idempotent lock for fulfillment.
 *
 * Sets `status='fulfilling'` only if the order is still in a pre-fulfillment
 * state (pending or payment_initiated).
 *
 * Returns the order plus a boolean indicating whether the lock was acquired.
 */
export async function tryBeginFulfillment(mongoId, gatewayDetails = {}) {
  const {
    gatewayRefId = null,
    razorpayOrderId = null,
    razorpayPaymentId = null,
    razorpaySignature = null,
    verificationSource = null,
  } = gatewayDetails;

  const match = {
    _id: mongoId,
    // Allow lock acquisition even if the user best-effort cancelled.
    // The gateway (webhook) remains source-of-truth for successful captures.
    status: { $in: ['pending', 'payment_initiated', 'cancelled', 'failed'] },
    fulfillmentStartedAt: null,
  };

  const update = {
    $set: {
      status: 'fulfilling',
      fulfillmentStartedAt: new Date(),
      gatewayRefId: gatewayRefId ?? undefined,
      razorpayOrderId: razorpayOrderId ?? undefined,
      razorpayPaymentId: razorpayPaymentId ?? undefined,
      razorpaySignature: razorpaySignature ?? undefined,
      verificationSource,
    },
    $setOnInsert: {},
  };

  const order = await Order.findOneAndUpdate(match, update, { new: true }).lean();
  if (order) {
    return { order, acquired: true };
  }

  // If lock couldn't be acquired, return current order snapshot for idempotency logic.
  const current = await Order.findById(mongoId).lean();
  return { order: current, acquired: false };
}

/**
 * Idempotent-safe update from a gateway callback.
 * If already in a terminal state (success/failed/cancelled/refunded), no-op.
 */
export async function updateOrderFromCallback(mongoId, { status, gatewayRefId, rawResponse }) {
  const order = await Order.findById(mongoId);
  if (!order) throw new Error(`Order not found: ${mongoId}`);

  const terminalStates = ['success', 'failed', 'cancelled', 'refunded'];
  if (terminalStates.includes(order.status)) {
    logger.warn(`Order ${order.orderId} already in terminal state '${order.status}', ignoring callback`);
    return { order, alreadyProcessed: true };
  }

  const allowedTransitions = {
    success: ['pending', 'payment_initiated'],
    failed: ['pending', 'payment_initiated'],
    cancelled: ['pending', 'payment_initiated'],
    refunded: ['success'],
  };

  const allowed = allowedTransitions[status] || [];
  if (!allowed.includes(order.status)) {
    logger.warn(`Order ${order.orderId}: invalid transition from '${order.status}' to '${status}'`);
    // Still update but preserve current state
    return { order, alreadyProcessed: false };
  }

  order.status = status;
  if (gatewayRefId) order.gatewayRefId = gatewayRefId;
  if (rawResponse) order.gatewayResponseSnapshot = rawResponse;
  await order.save();

  logger.info(`Order ${order.orderId} status → '${status}' (refId=${gatewayRefId})`);
  return { order, alreadyProcessed: false };
}

/**
 * Attach registration IDs to an order (called after registrations are created).
 */
export async function linkRegistrationsToOrder(mongoId, registrationIds) {
  await Order.findByIdAndUpdate(mongoId, {
    $addToSet: { registrationIds: { $each: registrationIds } },
  });
}

/**
 * Get order by orderId string (not Mongo _id).
 */
export async function getOrderByOrderId(orderId) {
  return Order.findOne({ orderId }).lean();
}
