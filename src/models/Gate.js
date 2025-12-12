const mongoose = require('mongoose');

const gateSchema = new mongoose.Schema({
    gateNumber: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    location: String,
    gateType: {
        type: String,
        enum: ['main', 'parking', 'service', 'emergency'],
        default: 'main'
    },
    operators: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    isActive: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Gate', gateSchema);