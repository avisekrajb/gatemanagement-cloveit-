const mongoose = require('mongoose');

const blacklistSchema = new mongoose.Schema({
  documentNumber: {
    type: String,
    required: true,
    unique: true
  },
  documentType: {
    type: String,
    enum: ['citizenship', 'license', 'passport', 'other'],
    required: true
  },
  name: String,
  reason: {
    type: String,
    required: true
  },
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  notes: String,
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Blacklist', blacklistSchema);