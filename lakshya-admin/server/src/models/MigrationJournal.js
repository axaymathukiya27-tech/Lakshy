const mongoose = require('mongoose');

const migrationJournalSchema = new mongoose.Schema(
  {
    migrationId: { type: String, required: true, unique: true, index: true },
    schemaVersion: { type: String, required: true, default: '05c.1' },
    targetEditionId: { type: mongoose.Schema.Types.ObjectId, ref: 'FestivalEdition', required: true },
    status: {
      type: String,
      enum: ['IN_PROGRESS', 'COMPLETED', 'FAILED', 'ROLLED_BACK'],
      default: 'IN_PROGRESS',
      index: true,
    },
    manifestSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    appliedRecords: {
      type: [
        {
          collectionName: { type: String, required: true },
          documentId: { type: mongoose.Schema.Types.ObjectId, required: true },
          previousEditionId: { type: mongoose.Schema.Types.ObjectId, default: null },
          migratedAt: { type: Date, default: Date.now },
          _id: false,
        },
      ],
      default: [],
    },
    summary: { type: mongoose.Schema.Types.Mixed, default: {} },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
    rolledBackAt: { type: Date, default: null },
    error: { type: String, default: null },
  },
  { timestamps: true, collection: 'migration_journals' }
);

module.exports = mongoose.model('MigrationJournal', migrationJournalSchema);

