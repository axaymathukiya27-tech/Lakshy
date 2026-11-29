import mongoose from 'mongoose';

const paymentAttemptSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    provider: {
      type: String,
      required: true,  // e.g. 'qfix_like' | 'mock'
    },
    // Snapshot of the payload that was prepared/sent to the gateway
    payloadSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    status: {
      type: String,
      enum: ['initiated', 'pending', 'success', 'failed'],
      default: 'initiated',
    },
    gatewayRefId: {
      type: String,
      default: null,
    },
    // Raw response received from the gateway callback
    rawResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('PaymentAttempt', paymentAttemptSchema);
