import mongoose from 'mongoose';

const referralCodeSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Referral code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [100, 'Referral code cannot exceed 100 characters'],
    },
    discountType: {
      type: String,
      enum: ['percentage', 'flat'],
      default: 'flat',
    },
    discountValue: {
      type: Number,
      required: true,
      default: 50,
      min: [0, 'Discount value cannot be negative'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    currentUses: {
      type: Number,
      default: 0,
    },
    maxUses: {
      type: Number,
      default: 100, // Reasonable default to prevent infinite abuse
    },
    creatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // Admin created codes might not have a specific creator user
    },
  },
  { timestamps: true }
);

// Basic validation to ensure maxUses is logically applied
referralCodeSchema.pre('save', function (next) {
  if (this.currentUses >= this.maxUses) {
    this.isActive = false;
  }
  next();
});

export default mongoose.model('ReferralCode', referralCodeSchema);
