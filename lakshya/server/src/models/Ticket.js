import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      required: true,
      unique: true,
    },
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
    registrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Registration',
      default: null,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      default: null,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
    qrData: {
      type: String, // base64 PNG data URL
      required: true,
    },
    status: {
      type: String,
      enum: ['valid', 'active', 'used', 'cancelled'],
      default: 'valid',
    },
  },
  { timestamps: true }
);

ticketSchema.index({ userId: 1 });

export default mongoose.model('Ticket', ticketSchema);
