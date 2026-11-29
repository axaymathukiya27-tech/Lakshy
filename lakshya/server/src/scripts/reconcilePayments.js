/**
 * Lakshya 2026 – Payment Reconciliation Script
 * -------------------------------------------
 * Finds orders that are 'paid' but not fulfilled and forces fulfillment.
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import { ensureOrderFulfilled } from '../services/fulfillmentService.js';
import { fetchPaymentDetails, fetchPaymentsByOrderId } from '../services/payment/paymentGateway.service.js';
import logger from '../config/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the root server directory
dotenv.config({ path: path.join(__dirname, '../../.env') });

async function reconcile() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('Connected to MongoDB for reconciliation');

    // 1. Find orders stuck in 'fulfilling' or 'payment_initiated' or 'pending_verification'
    // that have a razorpayOrderId and are older than 10 minutes.
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    
    const orphanedOrders = await Order.find({
      status: { $in: ['fulfilling', 'payment_initiated', 'pending_verification', 'pending'] },
      razorpayOrderId: { $exists: true, $ne: null },
      createdAt: { $lt: tenMinutesAgo }
    });

    logger.info(`Found ${orphanedOrders.length} potentially orphaned orders.`);

    let fixedCount = 0;
    let failedCount = 0;

    for (const order of orphanedOrders) {
      try {
        logger.info(`Checking order ${order.orderId} (rzpOrderId: ${order.razorpayOrderId})...`);
        
        // We need a payment ID to verify status. 
        // If we don't have it, we might need to fetch by order_id from Razorpay.
        // For simplicity, let's assume we have razorpayPaymentId or fetch it.
        
        let paymentId = order.razorpayPaymentId;
        
        // If we don't have a payment ID, we must fetch payments associated with the order ID from Razorpay
        if (!paymentId) {
          logger.info(`No paymentId for ${order.orderId}, fetching from Razorpay via Order ID...`);
          const payments = await fetchPaymentsByOrderId(order.razorpayOrderId);
          logger.info(`Found ${payments.length} payment attempt(s) for order ${order.orderId}`);
          
          const successfulPayment = payments.find(p => p.status === 'captured' || p.status === 'authorized');
          if (successfulPayment) {
            paymentId = successfulPayment.id;
            // Persist it for future runs
            await Order.findByIdAndUpdate(order._id, { $set: { razorpayPaymentId: paymentId } });
          }
        }

        if (!paymentId) {
          logger.info(`No captured payment found for ${order.orderId} yet.`);
          continue;
        }

        const details = await fetchPaymentDetails(paymentId);
        logger.info(`Payment status for ${order.orderId}: '${details.status}' (PaymentID: ${paymentId})`);
        
        if (details.status === 'captured' || details.status === 'authorized') {
          if (details.status === 'authorized') {
             logger.info(`Payment is AUTHORIZED but not yet captured for ${order.orderId}. Proceeding with fulfillment as funds are held.`);
          }
          logger.info(`Fulfilling order ${order.orderId}...`);
          await ensureOrderFulfilled(order._id.toString());
          fixedCount++;
        } else {
          logger.info(`No actionable status for ${order.orderId}.`);
        }
      } catch (err) {
        logger.error(`Failed to reconcile order ${order.orderId}: ${err.message}`);
        failedCount++;
      }
    }

    logger.info(`Reconciliation finished: ${fixedCount} fixed, ${failedCount} failed.`);

    // ── Pass 2: Deep-verify ALL recent success orders ──────────────────────────
    // Some orders may have ticketGenerated=true incorrectly (set by a past bug
    // in the callback handler before the fix was deployed). The updated
    // ensureOrderFulfilled now counts actual tickets, so calling it on every
    // success order will:
    //   - Skip truly-fulfilled orders instantly (cheap indexed count)
    //   - Fill gaps for any order with missing member tickets
    //   - Never create duplicates (issueTicket is atomic + idempotent)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const successOrders = await Order.find({
      status: 'success',
      razorpayOrderId: { $exists: true, $ne: null },
      createdAt: { $gte: sevenDaysAgo },
    });

    logger.info(
      `[Reconciler:Pass2] Deep-verifying ${successOrders.length} success orders from last 7 days.`
    );

    let ticketFixedCount = 0;
    let ticketSkippedCount = 0;
    for (const order of successOrders) {
      try {
        const result = await ensureOrderFulfilled(order._id.toString());
        // If ticketGenerated was updated from false→true, count it as fixed.
        if (result && result.ticketGenerated && !order.ticketGenerated) {
          ticketFixedCount++;
          logger.info(
            `[Reconciler:Pass2] Fixed missing tickets for order ${order.orderId}.`
          );
        } else {
          ticketSkippedCount++;
        }
      } catch (err) {
        logger.error(
          `[Reconciler:Pass2] Failed to verify order ${order.orderId}: ${err.message}`
        );
      }
    }

    logger.info(
      `[Reconciler:Pass2] Complete: ${ticketFixedCount} fixed, ` +
      `${ticketSkippedCount} already OK, ${successOrders.length} total scanned.`
    );
    await mongoose.disconnect();
  } catch (err) {
    logger.error('Reconciliation script error:', err);
    process.exit(1);
  }
}

reconcile();
