const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['gate_operator', 'department_officer', 'admin', 'super_admin', 'security_supervisor'],
        default: 'gate_operator'
    },
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        default: null
    },
    gate: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Gate',
        default: null
    },
    phone: {
        type: String,
        trim: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Helper function to clean update fields
const cleanUpdateFields = (update) => {
    if (update.$set) {
        if (update.$set.department === '') {
            update.$set.department = null;
        }
        if (update.$set.gate === '') {
            update.$set.gate = null;
        }
        if (update.$set.phone === '') {
            delete update.$set.phone;
        }
        if (update.$set.createdBy === '') {
            update.$set.createdBy = null;
        }
    }
    return update;
};

// Pre-save middleware - clean data AND hash password
userSchema.pre('save', async function(next) {
    // Only hash password if it's modified (or new)
    if (this.isModified('password')) {
        // Check if password is already hashed (starts with $2a$ or $2b$)
        const isAlreadyHashed = this.password.startsWith('$2a$') || this.password.startsWith('$2b$');
        
        if (!isAlreadyHashed) {
            try {
                this.password = await bcrypt.hash(this.password, 10);
            } catch (error) {
                return next(error);
            }
        }
    }

    // Convert empty strings to null for ObjectId fields
    if (this.department === '') {
        this.department = null;
    }
    if (this.gate === '') {
        this.gate = null;
    }
    if (this.phone === '') {
        this.phone = undefined;
    }
    if (this.createdBy === '') {
        this.createdBy = null;
    }
    
    next();
});

// Pre-findOneAndUpdate middleware
userSchema.pre('findOneAndUpdate', async function(next) {
    const update = this.getUpdate();
    
    if (update.$set) {
        // Handle password update
        if (update.$set.password && !update.$set.password.startsWith('$2')) {
            try {
                update.$set.password = await bcrypt.hash(update.$set.password, 10);
            } catch (error) {
                return next(error);
            }
        }
        
        // Clean other fields
        cleanUpdateFields(update);
    }
    
    next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
    try {
        return await bcrypt.compare(candidatePassword, this.password);
    } catch (error) {
        throw new Error('Error comparing passwords');
    }
};

// Static method to create user with proper password handling
userSchema.statics.createUser = async function(userData) {
    // Check if password is already hashed
    const isPasswordHashed = userData.password && 
        (userData.password.startsWith('$2a$') || userData.password.startsWith('$2b$'));
    
    // If password is not hashed, hash it before saving
    if (userData.password && !isPasswordHashed) {
        userData.password = await bcrypt.hash(userData.password, 10);
    }
    
    // Clean ObjectId fields
    if (userData.department === '') userData.department = null;
    if (userData.gate === '') userData.gate = null;
    if (userData.phone === '') delete userData.phone;
    if (userData.createdBy === '') userData.createdBy = null;
    
    return this.create(userData);
};

// Static method to clean update fields (can be used elsewhere)
userSchema.statics.cleanUpdateFields = cleanUpdateFields;

module.exports = mongoose.model('User', userSchema);