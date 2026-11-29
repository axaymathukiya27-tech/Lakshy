import mongoose from 'mongoose';


// ─── Order Item Snapshot ──────────────────────────────────────────────────────
const orderItemSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true },
    eventTitle: { type: String, required: true },
    slug: { type: String },
    registrationMode: { type: String, enum: ['individual', 'team'], required: true },
    memberCount: { type: Number, required: true },
    pricingMode: { type: String, required: true },
    unitAmount: { type: Number, required: true },
    subtotal: { type: Number, required: true },
    isEarlyBirdApplied: { type: Boolean, default: false },
    currency: { type: String, default: 'INR' },
    // Raw members array as confirmed at checkout time
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    teamName: { type: String, default: null },
    extraFields: { type: mongoose.Schema.Types.Mixed, default: {} },
    referralCode: { type: String, default: null },
  },
  { _id: false }
);

// ─── Order ────────────────────────────────────────────────────────────────────
const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    itemsSnapshot: {
      type: [orderItemSchema],
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    isFreeOrder: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: [
        'pending',            // order created, payment not yet initiated
        'payment_initiated',  // payload sent to gateway
        'fulfilling',         // verified/captured; registrations/tickets being created
        'success',            // payment confirmed
        'failed',             // payment failed
        'cancelled',          // user or admin cancelled
        'refunded',           // refunded after success
      ],
      default: 'pending',
    },
    gatewayName: {
      type: String,
      default: null,  // 'razorpay' | 'mock' | 'none'
    },
    gatewayRefId: {
      type: String,
      default: null,  // legacy field — use razorpayPaymentId for Razorpay
    },
    gatewayResponseSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    // ── Razorpay-specific fields ───────────────────────────────────────────────
    razorpayOrderId: {
      type: String,
      default: null,
      index: true,    // looked up in verify endpoint
    },
    razorpayPaymentId: {
      type: String,
      default: null,
    },
    razorpaySignature: {
      type: String,
      default: null,
    },
    // Registration IDs created after successful payment (or for free orders)
    registrationIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Registration' }],
    referralCodeUsed: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },

    // ── Fulfillment idempotency + audit ────────────────────────────────────
    fulfillmentStartedAt: { type: Date, default: null },
    fulfillmentCompletedAt: { type: Date, default: null },
    fulfillmentFailedAt: { type: Date, default: null },
    fulfillmentError: { type: String, default: null },
    verifiedAt: { type: Date, default: null },
    verificationSource: {
      type: String,
      default: null, // 'razorpay_webhook' | 'frontend_verify'
    },

    // Flags for step-level auditability and re-entrancy.
    registrationCreated: { type: Boolean, default: false },
    ticketGenerated: { type: Boolean, default: false },
    emailTriggered: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent duplicate processing
orderSchema.index({ gatewayRefId: 1 }, { sparse: true });

export default mongoose.model('Order', orderSchema);
