import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      default: null,
    },
    registrationData: {
      type: mongoose.Schema.Types.Mixed, // stores dynamic event form answers
      default: {},
    },
    referralCodeUsed: {
      type: String,
      trim: true,
      default: null,
    },
    // New fields for the pricing-aware registration system
    registrationMode: {
      type: String,
      enum: ['individual', 'team'],
      default: 'individual',
    },
    memberCount: {
      type: Number,
      default: 1,
    },
    // Snapshot of the pricing breakdown at time of registration (locked)
    pricingSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    // Link to the Order that created this registration (for paid events)
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled', 'pending', 'waitlisted'],
      default: 'confirmed',
    },
  },
  { timestamps: true }
);

// Prevent duplicate: one user cannot register for same event twice
registrationSchema.index({ userId: 1, eventId: 1 }, { unique: true });

export default mongoose.model('Registration', registrationSchema);
