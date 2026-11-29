import mongoose from 'mongoose';

const referralMappingSchema = new mongoose.Schema(
  {
    referralCode: {
      type: String,
      required: true,
      trim: true,
    },
    normalizedReferralCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    caName: {
      type: String,
      required: true,
      trim: true,
    },
    caEmail: {
      type: String,
      lowercase: true,
      trim: true,
    },
    caPhone: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    useCount: {
      type: Number,
      default: 0,
    },
  },
  { 
    timestamps: true,
    collection: 'referralcodemappings' // Explicitly map to the existing collection
  }
);

// Index for fast lookups
// normalizedReferralCode already has unique: true index declared on schema path

export default mongoose.model('ReferralMapping', referralMappingSchema);
