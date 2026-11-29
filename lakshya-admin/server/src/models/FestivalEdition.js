const mongoose = require('mongoose');

const EDITION_STATUSES = ['DRAFT', 'READY', 'ACTIVE', 'CLOSED', 'ARCHIVED'];

const stagedEventSchema = new mongoose.Schema(
  {
    sourceEventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    category: { type: String, trim: true, default: 'general' },
    eventType: { type: String, enum: ['solo', 'team'], default: 'solo' },
    capacity: { type: Number, default: 100, min: 1 },
    registrationFee: { type: Number, default: 0, min: 0 },
    isPaid: { type: Boolean, default: false },
    teamSizeMin: { type: Number, default: 1, min: 1 },
    teamSizeMax: { type: Number, default: 1, min: 1 },
    venue: { type: String, trim: true, default: '' },
    eventDate: { type: Date, default: null },
    registrationDeadline: { type: Date, default: null },
    pricingReviewed: { type: Boolean, default: false },
    extraFields: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { _id: true }
);

const festivalEditionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    editionLabel: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    festivalStartDate: { type: Date, default: null },
    festivalEndDate: { type: Date, default: null },
    registrationStartDate: { type: Date, default: null },
    registrationEndDate: { type: Date, default: null },
    timezone: { type: String, trim: true, default: 'Asia/Kolkata' },
    venue: {
      name: { type: String, trim: true, default: 'L. D. College of Engineering' },
      city: { type: String, trim: true, default: 'Ahmedabad, Gujarat' },
    },
    status: {
      type: String,
      enum: EDITION_STATUSES,
      default: 'DRAFT',
      index: true,
    },
    isActiveOperational: {
      type: Boolean,
      default: false,
    },
    branding: {
      primaryTheme: { type: String, default: 'titanium-ice' },
      bannerImage: { type: String, default: '/assets/ldce1.jpg' },
    },
    sourceEditionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FestivalEdition',
      default: null,
    },
    cloneIdempotencyKey: {
      type: String,
      default: undefined,
    },
    stagedEvents: {
      type: [stagedEventSchema],
      default: [],
    },
    configVersion: {
      type: Number,
      default: 1,
    },
    readinessSnapshot: {
      evaluatedAt: { type: Date, default: null },
      configVersion: { type: Number, default: 0 },
      canActivate: { type: Boolean, default: false },
      blockersCount: { type: Number, default: 0 },
      warningsCount: { type: Number, default: 0 },
      checks: { type: [mongoose.Schema.Types.Mixed], default: [] },
    },
    lifecycleTimestamps: {
      readyAt: { type: Date, default: null },
      activatedAt: { type: Date, default: null },
      closedAt: { type: Date, default: null },
      archivedAt: { type: Date, default: null },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'festival_editions' }
);

// Guarantees at most one active operational edition at the database level
festivalEditionSchema.index(
  { isActiveOperational: 1 },
  { unique: true, partialFilterExpression: { isActiveOperational: true } }
);
festivalEditionSchema.index(
  { cloneIdempotencyKey: 1 },
  { unique: true, sparse: true }
);

festivalEditionSchema.statics.STATUSES = EDITION_STATUSES;

module.exports = mongoose.model('FestivalEdition', festivalEditionSchema);

