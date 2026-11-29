import Order from '../models/Order.js';
import { ensureOrderFulfilled } from '../services/fulfillmentService.js';
import { success, error } from '../utils/response.js';
import logger from '../config/logger.js';

/**
 * GET /api/admin/payments/orphaned
 * Lists orders that are likely paid but haven't been fulfilled on our side.
 */
export const getOrphanedPayments = async (req, res, next) => {
  try {
    const orphaned = await Order.find({
      status: { $in: ['fulfilling', 'payment_initiated', 'pending_verification', 'pending'] },
      razorpayOrderId: { $exists: true, $ne: null }
    })
    .sort({ createdAt: -1 })
    .lean();

    return success(res, { 
      count: orphaned.length,
      orders: orphaned 
    }, 'Orphaned payments fetched');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/admin/payments/reconcile/:orderMongoId
 * Manually forces fulfillment on a specific order.
 */
export const manualReconcile = async (req, res, next) => {
  try {
    const { orderMongoId } = req.params;
    
    logger.info(`[Admin] Manual reconciliation requested by ${req.user.email} for order ${orderMongoId}`);
    
    const order = await ensureOrderFulfilled(orderMongoId);
    
    return success(res, { 
      orderId: order.orderId,
      status: order.status 
    }, 'Order successfully reconciled and fulfilled');
  } catch (err) {
    logger.error(`[Admin] Manual reconciliation failed: ${err.message}`);
    return error(res, `Reconciliation failed: ${err.message}`, 400);
  }
};
