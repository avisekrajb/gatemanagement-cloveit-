// models/Archive.js
const mongoose = require('mongoose');

const archiveSchema = new mongoose.Schema({
  originalId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  collectionName: {
    type: String,
    required: true,
    enum: ['Visitor', 'User', 'Department', 'Gate']
  },
  originalData: mongoose.Schema.Types.Mixed,
  archivedAt: {
    type: Date,
    default: Date.now
  },
  archivedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  retentionPeriod: {
    type: Number, // in years
    default: 5
  },
  archiveUntil: Date,
  metadata: {
    visitorId: String,
    name: String,
    department: String,
    visitDate: Date
  }
}, { timestamps: true });

// Indexes
archiveSchema.index({ originalId: 1, collectionName: 1 });
archiveSchema.index({ archivedAt: -1 });
archiveSchema.index({ archiveUntil: 1 });

module.exports = mongoose.model('Archive', archiveSchema);