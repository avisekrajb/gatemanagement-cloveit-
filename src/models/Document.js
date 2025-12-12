const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  visitor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Visitor',
    required: true
  },
  documentType: {
    type: String,
    enum: ['citizenship', 'license', 'passport', 'other'],
    required: true
  },
  documentNumber: {
    type: String,
    required: true
  },
  documentImage: {
    type: String, // URL to uploaded image
    required: true
  },
  verified: {
    type: Boolean,
    default: false
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  metadata: mongoose.Schema.Types.Mixed,
  isBlacklisted: {
    type: Boolean,
    default: false
  },
  blacklistReason: String
}, { timestamps: true });

module.exports = mongoose.model('Document', documentSchema);