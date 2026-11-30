import mongoose from 'mongoose';

const ACADEMIC_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate', 'Other'];

const interestRegistrationSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 15,
    },
    institution: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    branch: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    academicYear: {
      type: String,
      enum: ['', ...ACADEMIC_YEARS],
      default: '',
    },
    consent: {
      type: Boolean,
      required: true,
      validate: {
        validator: (v) => v === true,
        message: 'Explicit consent is required',
      },
    },
    consentAt: {
      type: Date,
      required: true,
    },
    source: {
      reality: {
        type: String,
        enum: ['above', 'below'],
        default: 'above',
      },
    },
  },
  {
    timestamps: true,
    collection: 'interestregistrations',
  }
);

interestRegistrationSchema.index({ email: 1 }, { unique: true });
interestRegistrationSchema.index({ createdAt: -1 });
interestRegistrationSchema.index({ institution: 1, academicYear: 1 });

export const InterestRegistration = mongoose.model('InterestRegistration', interestRegistrationSchema);
export { ACADEMIC_YEARS };
