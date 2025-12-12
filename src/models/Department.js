const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    code: {
        type: String,
        required: true,
        unique: true
    },
    description: String,
    officers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    services: [{
        name: String,
        description: String
    }],
    isActive: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Department', departmentSchema);