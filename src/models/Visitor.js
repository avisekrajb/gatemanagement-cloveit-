const mongoose = require('mongoose');

const visitorSchema = new mongoose.Schema({
    // Unique identifier for visitor
    visitorId: {
        type: String,
        unique: true,
        required: true,
        default: function() {
            const timestamp = Date.now();
            const random = Math.floor(Math.random() * 10000);
            if (this.visitType === 'emergency') {
                return `EMG${timestamp}${random}`;
            } else if (this.visitType === 'pre_approved') {
                return `PRE${timestamp}${random}`;
            } else {
                return `VIS${timestamp}${random}`;
            }
        }
    },

    // Visitor information
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true
    },
    address: {
        type: String,
        trim: true,
        default: 'Not specified'
    },
    phone: {
        type: String,
        required: [true, 'Phone number is required'],
        trim: true
    },
    citizenshipNo: {
        type: String,
        trim: true,
        default: 'Not provided'
    },

    // Visit information
    purpose: {
        type: String,
        trim: true,
        default: 'General visit'
    },
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department'
    },
    officerToMeet: {
        type: String,
        trim: true,
        default: 'Not specified'
    },
    gate: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Gate'
    },

    // Time tracking
    entryTime: {
        type: Date
    },
    exitTime: {
        type: Date
    },

    // Status management
    status: {
        type: String,
        enum: ['in_progress', 'completed', 'overdue', 'pre_approved', 'pending_approval', 'rejected', 'cancelled', 'emergency'],
        default: 'in_progress'
    },

    // Document and QR code
    documentImage: {
        type: String
    },
    qrCode: {
        type: String
    },

    // Visit type
    visitType: {
        type: String,
        enum: ['walkin', 'pre_approved', 'emergency'],
        default: 'walkin'
    },
    visitDate: {
        type: Date,
        default: Date.now
    },

    // Pre-approval fields
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    rejectedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    approvalNotes: {
        type: String,
        trim: true
    },
    rejectionNotes: {
        type: String,
        trim: true
    },
    approvalDate: {
        type: Date
    },
    rejectionDate: {
        type: Date
    },

    // Creation and check-in/out tracking
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    checkInBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    checkOutBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    // General notes
    notes: {
        type: String,
        trim: true
    },

    // Security fields
    isBlacklisted: {
        type: Boolean,
        default: false
    },
    blacklistReason: {
        type: String,
        trim: true
    },
    blacklistedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    blacklistDate: {
        type: Date
    },

    // Emergency specific fields
    emergencyReason: {
        type: String,
        trim: true
    },
    emergencyAuthorizedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    emergencyNotes: {
        type: String,
        trim: true
    },
    emergencyContactPerson: {
        type: String,
        trim: true
    },
    emergencyContactPhone: {
        type: String,
        trim: true
    },
    emergencyStatus: {
        type: String,
        enum: ['pending', 'active', 'escalated', 'resolved', 'closed', 'under_investigation'],
        default: 'active'
    },
    emergencyStatusUpdatedAt: {
        type: Date
    },
    emergencyStatusUpdatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    // Visitor type classification
    visitorType: {
        type: String,
        enum: ['citizen', 'vendor', 'contractor', 'ngo', 'police', 'government', 'other'],
        default: 'citizen'
    },

    // Service category
    serviceCategory: {
        type: String,
        enum: ['tax', 'revenue', 'engineering', 'ward', 'health', 'education', 'other']
    },

    // Vehicle information
    vehicleNumber: {
        type: String,
        trim: true
    },
    vehicleType: {
        type: String,
        enum: ['car', 'bike', 'cycle', 'commercial', 'other'],
        trim: true
    },

    // Multiple items/belongings
    belongings: [{
        itemName: {
            type: String,
            required: true,
            trim: true
        },
        quantity: {
            type: Number,
            default: 1
        },
        description: {
            type: String,
            trim: true
        },
        checkedInAt: {
            type: Date,
            default: Date.now
        },
        checkedOutAt: {
            type: Date
        },
        verified: {
            type: Boolean,
            default: false
        }
    }],

    // Routing history for multi-department visits
    routingHistory: [{
        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department'
        },
        entryTime: {
            type: Date,
            default: Date.now
        },
        exitTime: {
            type: Date
        },
        serviceCompleted: {
            type: Boolean,
            default: false
        },
        notes: {
            type: String,
            trim: true
        },
        routedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }],

    // Escort information
    escortRequired: {
        type: Boolean,
        default: false
    },
    escortName: {
        type: String,
        trim: true
    },
    escortDepartment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department'
    },
    escortPhone: {
        type: String,
        trim: true
    },

    // Time management
    expectedDuration: {
        type: Number, // in minutes
        default: 60
    },
    expectedExitTime: {
        type: Date
    },

    // Visit recurrence for regular visitors
    isRecurring: {
        type: Boolean,
        default: false
    },
    recurrencePattern: {
        type: String,
        enum: ['daily', 'weekly', 'monthly', 'custom']
    },
    recurrenceEndDate: {
        type: Date
    },

    // Safety and compliance
    safetyBriefingProvided: {
        type: Boolean,
        default: false
    },
    briefingProvidedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    briefingDate: {
        type: Date
    },

    // Digital signature or consent
    digitalSignature: {
        type: String // base64 encoded signature or path to signature file
    },
    termsAccepted: {
        type: Boolean,
        default: false
    },
    termsAcceptedAt: {
        type: Date
    },

    // Additional photos
    visitorPhoto: {
        type: String // path to visitor photo
    },
    additionalDocuments: [{
        documentType: {
            type: String,
            trim: true
        },
        documentPath: {
            type: String,
            required: true
        },
        uploadedAt: {
            type: Date,
            default: Date.now
        }
    }],

    // Visitor verification
    idVerified: {
        type: Boolean,
        default: false
    },
    idVerifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    idVerifiedAt: {
        type: Date
    },

    // Visitor category for reporting
    visitorCategory: {
        type: String,
        enum: ['individual', 'group', 'delegation', 'official'],
        default: 'individual'
    },

    // Number of accompanying persons
    accompanyingPersons: {
        type: Number,
        default: 0
    },

    // Visitor temperature (for health screening)
    temperature: {
        type: Number
    },
    healthDeclaration: {
        type: Boolean,
        default: false
    },

    // Appointment reference
    appointmentReference: {
        type: String,
        trim: true
    },

    // Feedback
    feedback: {
        rating: {
            type: Number,
            min: 1,
            max: 5
        },
        comments: {
            type: String,
            trim: true
        },
        submittedAt: {
            type: Date
        }
    },

    // Audit trail
    lastModifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    modificationHistory: [{
        field: {
            type: String,
            required: true
        },
        oldValue: {
            type: mongoose.Schema.Types.Mixed
        },
        newValue: {
            type: mongoose.Schema.Types.Mixed
        },
        modifiedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        modifiedAt: {
            type: Date,
            default: Date.now
        },
        reason: {
            type: String,
            trim: true
        }
    }]
}, { 
    timestamps: true 
});

// ================== INDEXES ==================
visitorSchema.index({ visitorId: 1 }, { unique: true });
visitorSchema.index({ status: 1 });
visitorSchema.index({ entryTime: -1 });
visitorSchema.index({ department: 1 });
visitorSchema.index({ gate: 1 });
visitorSchema.index({ visitType: 1 });
visitorSchema.index({ isBlacklisted: 1 });
visitorSchema.index({ emergencyStatus: 1 });
visitorSchema.index({ emergencyStatusUpdatedAt: -1 });
visitorSchema.index({ visitorType: 1 });
visitorSchema.index({ serviceCategory: 1 });
visitorSchema.index({ phone: 1 });
visitorSchema.index({ citizenshipNo: 1 });
visitorSchema.index({ approvedBy: 1 });
visitorSchema.index({ createdBy: 1 });
visitorSchema.index({ visitDate: 1 });
visitorSchema.index({ expectedExitTime: 1 });
visitorSchema.index({ 'routingHistory.department': 1 });
visitorSchema.index({ 'routingHistory.entryTime': -1 });
visitorSchema.index({ checkInBy: 1 });
visitorSchema.index({ checkOutBy: 1 });
visitorSchema.index({ isRecurring: 1 });
visitorSchema.index({ appointmentReference: 1 });

// ================== PRE-SAVE MIDDLEWARE ==================
visitorSchema.pre('save', function(next) {
    // Generate visitor ID if not present
    if (!this.visitorId) {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 1000);
        if (this.visitType === 'emergency') {
            this.visitorId = `EMG${timestamp}${random}`;
        } else if (this.visitType === 'pre_approved') {
            this.visitorId = `PRE${timestamp}${random}`;
        } else {
            this.visitorId = `VIS${timestamp}${random}`;
        }
    }
    
    // Set default emergency status for emergency visits
    if (this.visitType === 'emergency' && !this.emergencyStatus) {
        this.emergencyStatus = 'active';
    }
    
    // Track emergency status updates
    if (this.isModified('emergencyStatus')) {
        this.emergencyStatusUpdatedAt = new Date();
    }
    
    // Calculate expected exit time based on expected duration
    if (this.isModified('expectedDuration') && this.entryTime && !this.expectedExitTime) {
        this.expectedExitTime = new Date(this.entryTime.getTime() + (this.expectedDuration * 60000));
    }
    
    // Auto-update status for pre-approved visits
    if (this.visitType === 'pre_approved' && !this.status) {
        this.status = 'pending_approval';
    }
    
    // Set entry time if not set for in_progress status
    if (this.status === 'in_progress' && !this.entryTime) {
        this.entryTime = new Date();
    }
    
    // Auto-set checkInBy for non-pre_approved visits
    if (this.status === 'in_progress' && this.visitType !== 'pre_approved' && !this.checkInBy && this.isNew) {
        this.checkInBy = this.createdBy;
    }
    
    // Update overdue status
    if (this.status === 'in_progress' && this.entryTime) {
        const eightHours = 8 * 60 * 60 * 1000;
        if (new Date() - this.entryTime > eightHours) {
            this.status = 'overdue';
        }
    }
    
    // Set default values for address and citizenshipNo if empty
    if (!this.address || this.address.trim() === '') {
        this.address = 'Not specified';
    }
    
    if (!this.citizenshipNo || this.citizenshipNo.trim() === '') {
        if (this.visitType === 'emergency') {
            this.citizenshipNo = 'Emergency access - ID not verified';
        } else {
            this.citizenshipNo = 'Not provided';
        }
    }
    
    next();
});

// ================== VIRTUAL PROPERTIES ==================

// Virtual for visit duration (in minutes)
visitorSchema.virtual('duration').get(function() {
    if (!this.entryTime) return 0;
    const exitTime = this.exitTime || new Date();
    const duration = exitTime - this.entryTime;
    return Math.round(duration / (1000 * 60)); // Convert to minutes
});

// Virtual for emergency status duration (in minutes)
visitorSchema.virtual('emergencyStatusDuration').get(function() {
    if (this.visitType !== 'emergency' || !this.emergencyStatusUpdatedAt) return 0;
    const duration = new Date() - this.emergencyStatusUpdatedAt;
    return Math.round(duration / (1000 * 60)); // Convert to minutes
});

// Virtual for current department (based on routing history)
visitorSchema.virtual('currentDepartment').get(function() {
    if (!this.routingHistory || this.routingHistory.length === 0) {
        return this.department;
    }
    
    const activeRoute = this.routingHistory.find(route => !route.exitTime);
    return activeRoute ? activeRoute.department : this.department;
});

// Virtual for overdue status check
visitorSchema.virtual('isOverdue').get(function() {
    if (this.exitTime || this.status === 'completed' || this.status === 'rejected' || this.status === 'cancelled') return false;
    
    if (this.expectedExitTime) {
        return new Date() > this.expectedExitTime;
    }
    
    // Default: overdue if visit exceeds 8 hours
    if (!this.entryTime) return false;
    const eightHours = 8 * 60 * 60 * 1000;
    return new Date() - this.entryTime > eightHours;
});

// Virtual for active belongings
visitorSchema.virtual('activeBelongings').get(function() {
    if (!this.belongings) return [];
    return this.belongings.filter(item => !item.checkedOutAt);
});

// Virtual for visit duration in hours
visitorSchema.virtual('durationHours').get(function() {
    if (!this.entryTime) return 0;
    const exitTime = this.exitTime || new Date();
    const duration = exitTime - this.entryTime;
    return (duration / (1000 * 60 * 60)).toFixed(2); // Convert to hours
});

// ================== INSTANCE METHODS ==================

// Method to check if visitor is currently checked in
visitorSchema.methods.isCheckedIn = function() {
    return this.entryTime && !this.exitTime && this.status === 'in_progress';
};

// Method to check if visitor is an active emergency
visitorSchema.methods.isActiveEmergency = function() {
    return this.visitType === 'emergency' && 
           ['pending', 'active', 'escalated', 'under_investigation'].includes(this.emergencyStatus);
};

// Method to check if visitor is pre-approved
visitorSchema.methods.isPreApproved = function() {
    return this.visitType === 'pre_approved' && this.status === 'pre_approved';
};

// Method to check if visitor is pending approval
visitorSchema.methods.isPendingApproval = function() {
    return this.visitType === 'pre_approved' && this.status === 'pending_approval';
};

// Method to approve visitor
visitorSchema.methods.approve = function(approvedByUserId, notes = '') {
    if (this.visitType !== 'pre_approved') {
        throw new Error('Only pre-approved visits can be approved');
    }
    
    if (this.status !== 'pending_approval') {
        throw new Error('Visitor is not pending approval');
    }
    
    this.status = 'pre_approved';
    this.approvedBy = approvedByUserId;
    this.approvalNotes = notes;
    this.approvalDate = new Date();
    
    return this.save();
};

// Method to reject visitor
visitorSchema.methods.reject = function(rejectedByUserId, notes = '') {
    if (this.visitType !== 'pre_approved') {
        throw new Error('Only pre-approved visits can be rejected');
    }
    
    if (this.status !== 'pending_approval') {
        throw new Error('Visitor is not pending approval');
    }
    
    this.status = 'rejected';
    this.rejectedBy = rejectedByUserId;
    this.rejectionNotes = notes;
    this.rejectionDate = new Date();
    
    return this.save();
};

// Method to mark visitor as checked out
visitorSchema.methods.checkOut = function(checkOutByUserId, notes = '') {
    if (this.exitTime) {
        throw new Error('Visitor already checked out');
    }
    
    this.exitTime = new Date();
    this.status = 'completed';
    this.checkOutBy = checkOutByUserId;
    
    // Add checkout notes
    if (notes) {
        if (this.notes) {
            this.notes += `\nCheckout: ${notes}`;
        } else {
            this.notes = `Checkout: ${notes}`;
        }
    }
    
    // If it's an emergency visit, update emergency status to closed
    if (this.visitType === 'emergency' && this.isActiveEmergency()) {
        this.emergencyStatus = 'closed';
        this.emergencyStatusUpdatedAt = new Date();
    }
    
    // Mark all active routing history entries as completed
    if (this.routingHistory && this.routingHistory.length > 0) {
        this.routingHistory.forEach(route => {
            if (!route.exitTime) {
                route.exitTime = new Date();
                route.serviceCompleted = true;
            }
        });
    }
    
    // Check out all belongings
    if (this.belongings && this.belongings.length > 0) {
        this.belongings.forEach(item => {
            if (!item.checkedOutAt) {
                item.checkedOutAt = new Date();
            }
        });
    }
    
    return this.save();
};

// Method to update emergency status
visitorSchema.methods.updateEmergencyStatus = function(status, updatedByUserId, notes = '') {
    if (this.visitType !== 'emergency') {
        throw new Error('Only emergency visits can have emergency status updates');
    }
    
    if (!['pending', 'active', 'escalated', 'resolved', 'closed', 'under_investigation'].includes(status)) {
        throw new Error('Invalid emergency status');
    }
    
    this.emergencyStatus = status;
    this.emergencyStatusUpdatedAt = new Date();
    this.emergencyStatusUpdatedBy = updatedByUserId;
    
    if (notes) {
        this.emergencyNotes = notes;
    }
    
    return this.save();
};

// Method to add route to routing history
visitorSchema.methods.addRoute = function(departmentId, routedByUserId, notes = '') {
    if (!departmentId) {
        throw new Error('Department ID is required');
    }
    
    // Close any active routes
    if (this.routingHistory && this.routingHistory.length > 0) {
        this.routingHistory.forEach(route => {
            if (!route.exitTime) {
                route.exitTime = new Date();
                route.serviceCompleted = true;
                if (notes) route.notes = notes;
            }
        });
    }
    
    // Add new route
    const newRoute = {
        department: departmentId,
        entryTime: new Date(),
        routedBy: routedByUserId,
        notes: notes
    };
    
    if (!this.routingHistory) {
        this.routingHistory = [];
    }
    
    this.routingHistory.push(newRoute);
    
    // Update current department
    this.department = departmentId;
    
    return this.save();
};

// Method to complete current route
visitorSchema.methods.completeCurrentRoute = function(notes = '') {
    if (!this.routingHistory || this.routingHistory.length === 0) {
        throw new Error('No active route to complete');
    }
    
    const activeRoute = this.routingHistory.find(route => !route.exitTime);
    
    if (!activeRoute) {
        throw new Error('No active route found');
    }
    
    activeRoute.exitTime = new Date();
    activeRoute.serviceCompleted = true;
    if (notes) activeRoute.notes = notes;
    
    return this.save();
};

// Method to add belongings
visitorSchema.methods.addBelongings = function(belongings) {
    if (!this.belongings) {
        this.belongings = [];
    }
    
    const newBelongings = belongings.map(item => ({
        ...item,
        checkedInAt: new Date()
    }));
    
    this.belongings.push(...newBelongings);
    
    return this.save();
};

// Method to check out belongings
visitorSchema.methods.checkOutBelongings = function(belongingIndexes) {
    if (!this.belongings || this.belongings.length === 0) {
        throw new Error('No belongings to check out');
    }
    
    belongingIndexes.forEach(index => {
        if (index >= 0 && index < this.belongings.length) {
            this.belongings[index].checkedOutAt = new Date();
            this.belongings[index].verified = true;
        }
    });
    
    return this.save();
};

// Method to blacklist visitor
visitorSchema.methods.blacklist = function(reason, blacklistedByUserId) {
    this.isBlacklisted = true;
    this.blacklistReason = reason;
    this.blacklistedBy = blacklistedByUserId;
    this.blacklistDate = new Date();
    
    return this.save();
};

// Method to remove from blacklist
visitorSchema.methods.removeFromBlacklist = function() {
    this.isBlacklisted = false;
    this.blacklistReason = null;
    this.blacklistedBy = null;
    this.blacklistDate = null;
    
    return this.save();
};

// Method to verify ID
visitorSchema.methods.verifyId = function(verifiedByUserId) {
    this.idVerified = true;
    this.idVerifiedBy = verifiedByUserId;
    this.idVerifiedAt = new Date();
    
    return this.save();
};

// Method to add to modification history
visitorSchema.methods.addModificationHistory = function(field, oldValue, newValue, modifiedByUserId, reason = '') {
    if (!this.modificationHistory) {
        this.modificationHistory = [];
    }
    
    this.modificationHistory.push({
        field,
        oldValue,
        newValue,
        modifiedBy: modifiedByUserId,
        modifiedAt: new Date(),
        reason
    });
    
    this.lastModifiedBy = modifiedByUserId;
    
    return this.save();
};

// Method to submit feedback
visitorSchema.methods.submitFeedback = function(rating, comments) {
    if (rating < 1 || rating > 5) {
        throw new Error('Rating must be between 1 and 5');
    }
    
    this.feedback = {
        rating,
        comments,
        submittedAt: new Date()
    };
    
    return this.save();
};

// ================== STATIC METHODS ==================

// Static method to find active visitors
visitorSchema.statics.findActiveVisitors = function() {
    return this.find({ 
        exitTime: { $exists: false },
        status: 'in_progress'
    })
    .populate('department gate checkInBy routingHistory.department createdBy')
    .sort({ entryTime: -1 });
};

// Static method to find visitors pending approval
visitorSchema.statics.findPendingApproval = function() {
    return this.find({
        visitType: 'pre_approved',
        status: 'pending_approval'
    })
    .populate('department gate createdBy')
    .sort({ createdAt: -1 });
};

// Static method to find pre-approved visitors
visitorSchema.statics.findPreApprovedVisitors = function() {
    return this.find({
        visitType: 'pre_approved',
        status: 'pre_approved'
    })
    .populate('department gate approvedBy createdBy')
    .sort({ approvalDate: -1 });
};

// Static method to find emergency visitors
visitorSchema.statics.findEmergencyVisitors = function(startDate, endDate) {
    const query = { visitType: 'emergency' };
    
    if (startDate && endDate) {
        query.entryTime = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.find(query)
        .populate('department gate checkInBy emergencyStatusUpdatedBy')
        .sort({ entryTime: -1 });
};

// Static method to find active emergencies
visitorSchema.statics.findActiveEmergencies = function() {
    return this.find({
        visitType: 'emergency',
        emergencyStatus: { $in: ['pending', 'active', 'escalated', 'under_investigation'] },
        exitTime: { $exists: false }
    })
    .populate('department gate checkInBy emergencyStatusUpdatedBy')
    .sort({ emergencyStatusUpdatedAt: -1 });
};

// Static method to find emergencies by status
visitorSchema.statics.findEmergenciesByStatus = function(status) {
    if (!['pending', 'active', 'escalated', 'resolved', 'closed', 'under_investigation'].includes(status)) {
        throw new Error('Invalid emergency status');
    }
    
    return this.find({
        visitType: 'emergency',
        emergencyStatus: status
    })
    .populate('department gate checkInBy')
    .sort({ emergencyStatusUpdatedAt: -1 });
};

// Static method to find visitors with active routing
visitorSchema.statics.findVisitorsWithActiveRouting = function() {
    return this.find({
        exitTime: { $exists: false },
        status: 'in_progress',
        'routingHistory.exitTime': { $exists: false }
    })
    .populate('department gate routingHistory.department checkInBy')
    .sort({ entryTime: -1 });
};

// Static method to find overdue visitors
visitorSchema.statics.findOverdueVisitors = function() {
    const eightHoursAgo = new Date(Date.now() - (8 * 60 * 60 * 1000));
    
    return this.find({
        exitTime: { $exists: false },
        status: 'in_progress',
        entryTime: { $lt: eightHoursAgo }
    })
    .populate('department gate checkInBy')
    .sort({ entryTime: -1 });
};

// Static method to find blacklisted visitors
visitorSchema.statics.findBlacklistedVisitors = function() {
    return this.find({
        isBlacklisted: true
    })
    .populate('department gate blacklistedBy')
    .sort({ blacklistDate: -1 });
};

// Static method to find visitors by phone number
visitorSchema.statics.findByPhone = function(phone) {
    return this.find({ phone })
        .populate('department gate')
        .sort({ entryTime: -1 })
        .limit(20);
};

// Static method to find visitors by citizenship number
visitorSchema.statics.findByCitizenshipNo = function(citizenshipNo) {
    return this.find({ citizenshipNo })
        .populate('department gate')
        .sort({ entryTime: -1 })
        .limit(20);
};

// Static method to find visitors by department
visitorSchema.statics.findByDepartment = function(departmentId, startDate, endDate) {
    const query = { department: departmentId };
    
    if (startDate && endDate) {
        query.entryTime = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.find(query)
        .populate('gate checkInBy')
        .sort({ entryTime: -1 });
};

// Static method to find visitors by gate
visitorSchema.statics.findByGate = function(gateId, startDate, endDate) {
    const query = { gate: gateId };
    
    if (startDate && endDate) {
        query.entryTime = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.find(query)
        .populate('department checkInBy')
        .sort({ entryTime: -1 });
};

// Static method to find visitors by createdBy
visitorSchema.statics.findByCreatedBy = function(userId, startDate, endDate) {
    const query = { createdBy: userId };
    
    if (startDate && endDate) {
        query.createdAt = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.find(query)
        .populate('department gate')
        .sort({ createdAt: -1 });
};

// Static method to find visitors by status
visitorSchema.statics.findByStatus = function(status, startDate, endDate) {
    const query = { status };
    
    if (startDate && endDate) {
        query.entryTime = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.find(query)
        .populate('department gate checkInBy')
        .sort({ entryTime: -1 });
};

// Static method to find visitors by visit type
visitorSchema.statics.findByVisitType = function(visitType, startDate, endDate) {
    const query = { visitType };
    
    if (startDate && endDate) {
        query.entryTime = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.find(query)
        .populate('department gate checkInBy')
        .sort({ entryTime: -1 });
};

// ================== STATISTICS METHODS ==================

// Static method to get emergency statistics
visitorSchema.statics.getEmergencyStats = function(startDate, endDate) {
    const matchStage = { visitType: 'emergency' };
    
    if (startDate && endDate) {
        matchStage.entryTime = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: '$emergencyStatus',
                count: { $sum: 1 },
                avgDuration: { $avg: '$duration' }
            }
        },
        {
            $project: {
                status: '$_id',
                count: 1,
                avgDuration: { $round: ['$avgDuration', 2] },
                _id: 0
            }
        }
    ]);
};

// Static method to get visitor statistics by type
visitorSchema.statics.getVisitorTypeStats = function(startDate, endDate) {
    const matchStage = {};
    
    if (startDate && endDate) {
        matchStage.entryTime = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: '$visitorType',
                count: { $sum: 1 },
                avgDuration: { $avg: '$duration' }
            }
        },
        {
            $project: {
                visitorType: '$_id',
                count: 1,
                avgDuration: { $round: ['$avgDuration', 2] },
                _id: 0
            }
        },
        { $sort: { count: -1 } }
    ]);
};

// Static method to get service category statistics
visitorSchema.statics.getServiceCategoryStats = function(startDate, endDate) {
    const matchStage = { serviceCategory: { $exists: true, $ne: null } };
    
    if (startDate && endDate) {
        matchStage.entryTime = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: '$serviceCategory',
                count: { $sum: 1 },
                avgDuration: { $avg: '$duration' }
            }
        },
        {
            $project: {
                serviceCategory: '$_id',
                count: 1,
                avgDuration: { $round: ['$avgDuration', 2] },
                _id: 0
            }
        },
        { $sort: { count: -1 } }
    ]);
};

// Static method to get daily visitor statistics
visitorSchema.statics.getDailyStats = function(date) {
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    
    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);
    
    return this.aggregate([
        {
            $match: {
                entryTime: {
                    $gte: startDate,
                    $lte: endDate
                }
            }
        },
        {
            $group: {
                _id: null,
                totalVisitors: { $sum: 1 },
                completedVisits: {
                    $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
                },
                activeVisits: {
                    $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] }
                },
                preApprovedVisits: {
                    $sum: { $cond: [{ $eq: ['$visitType', 'pre_approved'] }, 1, 0] }
                },
                emergencyVisits: {
                    $sum: { $cond: [{ $eq: ['$visitType', 'emergency'] }, 1, 0] }
                },
                avgVisitDuration: { $avg: '$duration' }
            }
        },
        {
            $project: {
                _id: 0,
                totalVisitors: 1,
                completedVisits: 1,
                activeVisits: 1,
                preApprovedVisits: 1,
                emergencyVisits: 1,
                avgVisitDuration: { $round: ['$avgVisitDuration', 2] }
            }
        }
    ]);
};

// Static method to get gate wise statistics
visitorSchema.statics.getGateWiseStats = function(startDate, endDate) {
    const matchStage = {};
    
    if (startDate && endDate) {
        matchStage.entryTime = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: '$gate',
                count: { $sum: 1 },
                avgDuration: { $avg: '$duration' }
            }
        },
        {
            $lookup: {
                from: 'gates',
                localField: '_id',
                foreignField: '_id',
                as: 'gateDetails'
            }
        },
        {
            $unwind: '$gateDetails'
        },
        {
            $project: {
                gateName: '$gateDetails.name',
                gateNumber: '$gateDetails.gateNumber',
                count: 1,
                avgDuration: { $round: ['$avgDuration', 2] }
            }
        },
        { $sort: { count: -1 } }
    ]);
};

// Static method to get department wise statistics
visitorSchema.statics.getDepartmentWiseStats = function(startDate, endDate) {
    const matchStage = { department: { $exists: true, $ne: null } };
    
    if (startDate && endDate) {
        matchStage.entryTime = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: '$department',
                count: { $sum: 1 },
                avgDuration: { $avg: '$duration' }
            }
        },
        {
            $lookup: {
                from: 'departments',
                localField: '_id',
                foreignField: '_id',
                as: 'departmentDetails'
            }
        },
        {
            $unwind: '$departmentDetails'
        },
        {
            $project: {
                departmentName: '$departmentDetails.name',
                departmentCode: '$departmentDetails.code',
                count: 1,
                avgDuration: { $round: ['$avgDuration', 2] }
            }
        },
        { $sort: { count: -1 } }
    ]);
};

// Static method to get visit type statistics
visitorSchema.statics.getVisitTypeStats = function(startDate, endDate) {
    const matchStage = {};
    
    if (startDate && endDate) {
        matchStage.entryTime = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: '$visitType',
                count: { $sum: 1 },
                avgDuration: { $avg: '$duration' }
            }
        },
        {
            $project: {
                visitType: '$_id',
                count: 1,
                avgDuration: { $round: ['$avgDuration', 2] },
                _id: 0
            }
        },
        { $sort: { count: -1 } }
    ]);
};

// Static method to get pre-approval statistics
visitorSchema.statics.getPreApprovalStats = function(startDate, endDate) {
    const matchStage = { visitType: 'pre_approved' };
    
    if (startDate && endDate) {
        matchStage.createdAt = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }
    
    return this.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 },
                avgApprovalTime: {
                    $avg: {
                        $cond: [
                            { $and: [{ $ne: ['$approvalDate', null] }, { $ne: ['$createdAt', null] }] },
                            { $subtract: ['$approvalDate', '$createdAt'] },
                            null
                        ]
                    }
                }
            }
        },
        {
            $project: {
                status: '$_id',
                count: 1,
                avgApprovalHours: {
                    $cond: [
                        { $ne: ['$avgApprovalTime', null] },
                        { $divide: ['$avgApprovalTime', 1000 * 60 * 60] }, // Convert to hours
                        null
                    ]
                },
                _id: 0
            }
        }
    ]);
};

module.exports = mongoose.model('Visitor', visitorSchema);