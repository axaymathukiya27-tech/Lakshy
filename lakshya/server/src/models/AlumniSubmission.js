import mongoose from 'mongoose';

const alumniSubmissionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  branch: {
    type: String,
    required: true,
  },
  yearOfPassing: {
    type: Number,
    required: true,
  },
  qualification: {
    type: String,
    required: true,
    enum: ['BE', 'ME', 'MCA'],
  },
  companyName: {
    type: String,
    required: true,
  },
  designation: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
  },
  contactNumber: {
    type: String,
    required: true,
    trim: true,
  },
  engagementRoles: {
    type: [String],
    required: true,
    enum: ['Visitor', 'Judge', 'Speaker', 'Donor', 'Sponsor'],
  },
  guestDetails: {
    preferredDay: String,
    preferredTime: String,
  },
  judgeDetails: {
    domain: String,
    priorExperience: String,
    selectedEvents: [String],
  },
  speakerDetails: {
    domain: String,
    preferredTimeSlot: String,
  },
  donorDetails: {
  },
  sponsorDetails: {
  },
  priority: {
    type: Boolean,
    default: false,
  },
}, { timestamps: { createdAt: 'submittedAt', updatedAt: false } });

export const AlumniSubmission = mongoose.model('AlumniSubmission', alumniSubmissionSchema);
