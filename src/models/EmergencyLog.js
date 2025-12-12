const mongoose = require('mongoose');

const emergencyLogSchema = new mongoose.Schema({
    emergencyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Visitor',
        required: true
    },
    action: {
        type: String,
        enum: ['CREATED', 'STATUS_UPDATE', 'ESCALATED', 'RESOLVED', 'CLOSED', 'NOTE_ADDED'],
        required: true
    },
    fromStatus: String,
    toStatus: String,
    performedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    notes: String,
    metadata: mongoose.Schema.Types.Mixed,
    timestamp: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

module.exports = mongoose.model('EmergencyLog', emergencyLogSchema);