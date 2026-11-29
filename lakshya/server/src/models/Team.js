import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    leaderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    teamName: {
      type: String,
      required: [true, 'Team name is required'],
      trim: true,
      maxlength: [80, 'Team name too long'],
    },
    status: {
      type: String,
      enum: ['forming', 'confirmed', 'cancelled'],
      default: 'forming',
    },
    inviteFence: {
      type: Number,
      default: 0,
    },
    confirmedMemberCount: {
      type: Number,
      default: 0,
    },
    inviteLock: {
      ownerId: { type: String },
      expiresAt: { type: Date },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Team', teamSchema);
