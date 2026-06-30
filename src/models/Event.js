const mongoose = require('mongoose');

// Each document represents one tracked user event, along with its
// AI-generated embedding vector (used later for semantic search).
const eventSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: [true, 'userId is required'],
      index: true, // speeds up "events per user" and "similar users" queries
    },
    event: {
      type: String,
      required: [true, 'event description is required'],
      index: true, // speeds up filtering analytics by event type
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed, // flexible — accepts any JSON shape
      default: {},
    },
    embedding: {
      type: [Number], // array of floats representing the semantic vector
      default: [],
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true, // speeds up date-range filters in analytics
    },
  },
  {
    timestamps: true, // adds createdAt/updatedAt automatically (audit trail)
  }
);

// Compound index: most analytics/lookup queries filter by userId AND
// sort/filter by time, so a compound index serves both at once instead
// of MongoDB needing two separate index scans.
eventSchema.index({ userId: 1, timestamp: -1 });

module.exports = mongoose.model('Event', eventSchema);
