import mongoose from 'mongoose';

/**
 * PaymentAuditLog — HDFC CollectNow Audit Compliance
 * ---------------------------------------------------------------
 * Every payment verification attempt is logged here.
 * Fields `fetch_payment_details_request` and `fetch_payment_details_response`
 * are specifically required by HDFC for audit submission.
 *
 * Stored at: MongoDB collection `paymentauditlogs`
 *
 * Sample query to retrieve logs for HDFC:
 *   db.paymentauditlogs.find({ order_id: "order_xxx" }).pretty()
 */
const paymentAuditLogSchema = new mongoose.Schema(
  {
    log_id: {
      type: String,
      unique: true,
      required: true,
    },
    // Razorpay gateway order_id (e.g. "order_Pxxx")
    order_id: {
      type: String,
      required: true,
      index: true,
    },
    // Internal Lakshya order ID (e.g. "LKY-abc-123")
    internal_order_id: {
      type: String,
      default: null,
      index: true,
    },
    // Razorpay payment_id (e.g. "pay_Pxxx")
    payment_id: {
      type: String,
      default: null,
      index: true,
    },
    // Raw callback/verify request payload
    request_payload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    // Final response or result
    response_payload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    // ── Fetch Payment Details API Logs (HDFC audit requirement) ──────────────
    // These two fields must be shared with HDFC for audit verification.
    fetch_payment_details_request: {
      // Outgoing request to Razorpay Fetch Payment Details API
      // { payment_id, razorpay_order_id, timestamp, endpoint }
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    fetch_payment_details_response: {
      // Response from Razorpay Fetch Payment Details API
      // { id, order_id, amount, currency, status, timestamp }
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    // ──────────────────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILED', 'ERROR', 'PENDING'],
      default: 'PENDING',
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

export default mongoose.model('PaymentAuditLog', paymentAuditLogSchema);
