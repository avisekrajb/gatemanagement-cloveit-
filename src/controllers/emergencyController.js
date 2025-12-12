const Visitor = require('../models/Visitor');
const Gate = require('../models/Gate');
const mongoose = require('mongoose');

// Helper function to check if string is a valid MongoDB ObjectId
const isValidObjectId = (id) => {
    if (!id) return false;
    if (typeof id !== 'string') return false;
    return mongoose.Types.ObjectId.isValid(id) && (String(new mongoose.Types.ObjectId(id)) === id);
};

// Helper function to get gate ObjectId
const getGateObjectId = async (gateIdentifier) => {
    // If it's already a valid ObjectId, return it
    if (isValidObjectId(gateIdentifier)) {
        return gateIdentifier;
    }
    
    // Try to find by gateNumber
    const gate = await Gate.findOne({ 
        $or: [
            { gateNumber: gateIdentifier },
            { name: { $regex: gateIdentifier, $options: 'i' } }
        ]
    });
    
    if (gate) {
        return gate._id;
    }
    
    throw new Error(`Gate "${gateIdentifier}" not found`);
};

// Get visitor details by ID or Visitor ID
exports.getVisitorById = async (req, res) => {
    try {
        const { visitorId } = req.params;
        
        if (!visitorId) {
            return res.status(400).json({
                success: false,
                error: 'Visitor ID is required'
            });
        }
        
        // Build search query based on whether it's an ObjectId or visitorId
        let searchQuery;
        if (isValidObjectId(visitorId)) {
            searchQuery = { _id: visitorId };
        } else {
            searchQuery = { visitorId: visitorId.trim() };
        }
        
        const visitor = await Visitor.findOne(searchQuery)
        .populate('gate', 'gateNumber name')
        .populate('department', 'name')
        .populate('checkInBy', 'name');
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found',
                found: false
            });
        }
        
        // Get visit history
        const visitHistory = await Visitor.find({
            $or: [
                { visitorId: visitor.visitorId },
                { name: visitor.name, phone: visitor.phone }
            ]
        })
        .sort({ entryTime: -1 })
        .limit(5)
        .select('visitorId entryTime exitTime status gate purpose department -_id');
        
        res.json({
            success: true,
            visitor: {
                id: visitor._id,
                visitorId: visitor.visitorId,
                name: visitor.name,
                phone: visitor.phone || '',
                citizenshipNo: visitor.citizenshipNo || '',
                address: visitor.address || '',
                department: visitor.department?.name || '',
                officerToMeet: visitor.officerToMeet || '',
                purpose: visitor.purpose || '',
                gate: visitor.gate,
                status: visitor.status,
                lastVisit: visitor.entryTime,
                isBlacklisted: visitor.isBlacklisted || false
            },
            visitHistory: visitHistory,
            totalVisits: visitHistory.length,
            found: true
        });
    } catch (error) {
        console.error('Error getting visitor details:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get visitor details',
            details: error.message
        });
    }
};

// Create emergency override
exports.createEmergencyOverride = async (req, res) => {
    try {
        const { 
            visitorName, 
            phone, 
            visitorId, // Optional: if provided, try to find existing visitor
            citizenshipNo,
            reason, 
            gateId, 
            notes,
            emergencyContactPerson, 
            emergencyContactPhone 
        } = req.body;
        
        if (!visitorName || !reason || !gateId) {
            return res.status(400).json({
                success: false,
                error: 'Visitor name, reason, and gate are required'
            });
        }

        let visitor;
        let isExistingVisitor = false;
        let foundVisitorDetails = null;
        
        // CASE 1: If visitorId is provided, try to find existing visitor
        if (visitorId && visitorId.trim() !== '') {
            let searchQuery;
            if (isValidObjectId(visitorId)) {
                searchQuery = { _id: visitorId.trim() };
            } else {
                searchQuery = { visitorId: visitorId.trim() };
            }
            
            const existingVisitor = await Visitor.findOne(searchQuery)
            .populate('gate', 'gateNumber name')
            .populate('department', 'name');
            
            if (existingVisitor) {
                visitor = existingVisitor;
                isExistingVisitor = true;
                
                // Store the found visitor details for response
                foundVisitorDetails = {
                    name: visitor.name,
                    phone: visitor.phone,
                    citizenshipNo: visitor.citizenshipNo,
                    address: visitor.address,
                    department: visitor.department?.name,
                    officerToMeet: visitor.officerToMeet,
                    purpose: visitor.purpose,
                    previousVisits: await Visitor.countDocuments({ 
                        $or: [
                            { visitorId: visitor.visitorId },
                            { name: visitor.name, phone: visitor.phone }
                        ]
                    })
                };
                
                // Update existing visitor for emergency
                visitor.visitType = 'emergency';
                visitor.status = 'emergency';
                visitor.emergencyReason = reason;
                visitor.emergencyAuthorizedBy = req.user.id;
                visitor.emergencyNotes = notes || visitor.emergencyNotes;
                visitor.emergencyContactPerson = emergencyContactPerson || visitor.emergencyContactPerson;
                visitor.emergencyContactPhone = emergencyContactPhone || visitor.emergencyContactPhone;
                
                // Update gate if different
                if (gateId && visitor.gate && gateId !== visitor.gate._id.toString()) {
                    visitor.gate = await getGateObjectId(gateId);
                } else if (!visitor.gate) {
                    visitor.gate = await getGateObjectId(gateId);
                }
                
                await visitor.save();
            }
        }
        
        // CASE 2: Create new emergency visitor (if no existing visitor found with the ID)
        if (!visitor) {
            // Get gate ObjectId
            const gateObjectId = await getGateObjectId(gateId);
            
            // Generate visitor ID for emergency
            const newVisitorId = `EMG${Date.now()}${Math.floor(Math.random() * 1000)}`;
            
            // Create visitor record for emergency
            visitor = await Visitor.create({
                visitorId: newVisitorId,
                name: visitorName.trim(),
                phone: phone ? phone.trim() : '',
                citizenshipNo: citizenshipNo ? citizenshipNo.trim() : '',
                visitType: 'emergency',
                gate: gateObjectId,
                checkInBy: req.user.id,
                status: 'emergency',
                emergencyReason: reason.trim(),
                emergencyAuthorizedBy: req.user.id,
                emergencyNotes: notes ? notes.trim() : '',
                emergencyContactPerson: emergencyContactPerson ? emergencyContactPerson.trim() : '',
                emergencyContactPhone: emergencyContactPhone ? emergencyContactPhone.trim() : '',
                purpose: 'EMERGENCY: ' + reason.trim(),
                officerToMeet: 'Emergency Access',
                address: '',
                entryTime: new Date()
            });
        }

        // Populate all data for response
        const populatedVisitor = await Visitor.findById(visitor._id)
            .populate('gate', 'gateNumber name location')
            .populate('checkInBy', 'name email role')
            .populate('emergencyAuthorizedBy', 'name email role')
            .populate('department', 'name');

        // Prepare response data
        const responseData = {
            id: populatedVisitor._id,
            visitorId: populatedVisitor.visitorId,
            name: populatedVisitor.name,
            phone: populatedVisitor.phone || '',
            citizenshipNo: populatedVisitor.citizenshipNo || '',
            gate: populatedVisitor.gate,
            status: populatedVisitor.status,
            emergencyReason: populatedVisitor.emergencyReason,
            authorizedBy: populatedVisitor.emergencyAuthorizedBy || populatedVisitor.checkInBy,
            entryTime: populatedVisitor.entryTime,
            emergencyContactPerson: populatedVisitor.emergencyContactPerson || '',
            emergencyContactPhone: populatedVisitor.emergencyContactPhone || '',
            notes: populatedVisitor.emergencyNotes || populatedVisitor.notes || '',
            isExistingVisitor: isExistingVisitor,
            foundVisitorDetails: foundVisitorDetails // Include auto-filled details
        };

        res.status(201).json({
            success: true,
            message: isExistingVisitor ? 
                '🚨 EXISTING VISITOR GRANTED EMERGENCY ACCESS' : 
                '🚨 NEW EMERGENCY VISITOR CREATED',
            visitor: responseData,
            autoFilledDetails: foundVisitorDetails,
            instructions: isExistingVisitor ? [
                '✅ Visitor found in system - details auto-filled',
                '🚨 Emergency access granted to existing visitor',
                `📊 Previous visits: ${foundVisitorDetails ? foundVisitorDetails.previousVisits : 1}`,
                '👮 Security team notified of emergency access'
            ] : [
                '🆕 New emergency visitor record created',
                '🚨 Emergency access granted',
                '👮 Security team notified',
                '📝 Please verify documents post-entry if possible'
            ]
        });
    } catch (error) {
        console.error('Error creating emergency override:', error);
        
        // Handle specific validation errors
        if (error.name === 'ValidationError') {
            const errors = Object.keys(error.errors).map(key => ({
                field: key,
                message: error.errors[key].message,
                value: error.errors[key].value
            }));
            
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors
            });
        }
        
        // Handle duplicate visitorId
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                error: 'Visitor ID already exists. Please try again.'
            });
        }
        
        res.status(500).json({ 
            success: false,
            error: 'Failed to create emergency override',
            details: error.message 
        });
    }
};

// Get all emergency overrides
exports.getEmergencyOverrides = async (req, res) => {
    try {
        // Get visitors with emergency type or emergency status
        const emergencies = await Visitor.find({
            $or: [
                { visitType: 'emergency' },
                { status: 'emergency' },
                { emergencyReason: { $exists: true, $ne: '' } }
            ]
        })
        .populate('gate', 'gateNumber name location')
        .populate('checkInBy', 'name email role')
        .populate('emergencyAuthorizedBy', 'name email role')
        .populate('checkOutBy', 'name email')
        .populate('department', 'name')
        .sort({ entryTime: -1 })
        .limit(100);
        
        // Format the response
        const formattedEmergencies = emergencies.map(emergency => ({
            _id: emergency._id,
            visitor: {
                name: emergency.name,
                visitorId: emergency.visitorId,
                phone: emergency.phone || '',
                citizenshipNo: emergency.citizenshipNo || '',
                department: emergency.department?.name || ''
            },
            reason: emergency.emergencyReason || emergency.purpose,
            authorizedBy: emergency.emergencyAuthorizedBy || emergency.checkInBy,
            gate: emergency.gate,
            status: emergency.status,
            timestamp: emergency.entryTime || emergency.createdAt,
            notes: emergency.emergencyNotes || emergency.notes || '',
            emergencyContactPerson: emergency.emergencyContactPerson || '',
            emergencyContactPhone: emergency.emergencyContactPhone || '',
            createdAt: emergency.createdAt,
            department: emergency.department?.name || ''
        }));
        
        res.json({
            success: true,
            count: formattedEmergencies.length,
            overrides: formattedEmergencies
        });
    } catch (error) {
        console.error('Error fetching emergency overrides:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch emergency overrides',
            details: error.message 
        });
    }
};

// Search for existing visitor
exports.searchVisitor = async (req, res) => {
    try {
        const { search } = req.query;
        
        if (!search) {
            return res.status(400).json({
                success: false,
                error: 'Search query is required'
            });
        }
        
        const visitors = await Visitor.find({
            $or: [
                { visitorId: { $regex: search, $options: 'i' } },
                { name: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } },
                { citizenshipNo: { $regex: search, $options: 'i' } }
            ]
        })
        .populate('gate', 'gateNumber name')
        .populate('department', 'name')
        .limit(20)
        .sort({ entryTime: -1 });
        
        res.json({
            success: true,
            visitors: visitors.map(v => ({
                id: v._id,
                visitorId: v.visitorId,
                name: v.name,
                phone: v.phone || '',
                citizenshipNo: v.citizenshipNo || '',
                address: v.address || '',
                lastVisit: v.entryTime,
                gate: v.gate,
                department: v.department?.name || '',
                status: v.status,
                isBlacklisted: v.isBlacklisted || false
            }))
        });
    } catch (error) {
        console.error('Error searching visitor:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to search visitor',
            details: error.message
        });
    }
};

// Get single emergency override by ID
exports.getEmergencyOverrideById = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if id is a valid ObjectId
        let query;
        if (isValidObjectId(id)) {
            query = { _id: id };
        } else {
            query = { visitorId: id };
        }
        
        const emergency = await Visitor.findOne({
            ...query,
            $or: [
                { visitType: 'emergency' },
                { status: 'emergency' },
                { emergencyReason: { $exists: true, $ne: '' } }
            ]
        })
        .populate('gate', 'gateNumber name location')
        .populate('checkInBy', 'name email role')
        .populate('emergencyAuthorizedBy', 'name email role')
        .populate('checkOutBy', 'name email')
        .populate('department', 'name');
        
        if (!emergency) {
            return res.status(404).json({
                success: false,
                error: 'Emergency override not found'
            });
        }
        
        const response = {
            _id: emergency._id,
            visitor: {
                name: emergency.name,
                visitorId: emergency.visitorId,
                phone: emergency.phone || '',
                citizenshipNo: emergency.citizenshipNo || '',
                department: emergency.department?.name || ''
            },
            reason: emergency.emergencyReason || emergency.purpose,
            authorizedBy: emergency.emergencyAuthorizedBy || emergency.checkInBy,
            gate: emergency.gate,
            status: emergency.status,
            timestamp: emergency.entryTime || emergency.createdAt,
            notes: emergency.emergencyNotes || emergency.notes || '',
            emergencyContactPerson: emergency.emergencyContactPerson || '',
            emergencyContactPhone: emergency.emergencyContactPhone || '',
            department: emergency.department?.name || ''
        };
        
        res.json({
            success: true,
            override: response
        });
    } catch (error) {
        console.error('Error fetching emergency override:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch emergency override',
            details: error.message
        });
    }
};

// Check-out emergency visitor
exports.checkoutEmergencyVisitor = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const { checkoutNotes } = req.body;
        
        // Build search query based on whether it's an ObjectId or visitorId
        let searchQuery;
        if (isValidObjectId(visitorId)) {
            searchQuery = { _id: visitorId };
        } else {
            searchQuery = { visitorId: visitorId };
        }
        
        const visitor = await Visitor.findOne({
            ...searchQuery,
            $or: [
                { visitType: 'emergency' },
                { status: 'emergency' },
                { emergencyReason: { $exists: true, $ne: '' } }
            ]
        });
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Emergency visitor not found'
            });
        }
        
        if (visitor.status === 'checked_out') {
            return res.status(400).json({
                success: false,
                error: 'Visitor has already been checked out'
            });
        }
        
        // Update visitor for checkout
        visitor.status = 'checked_out';
        visitor.exitTime = new Date();
        visitor.checkOutBy = req.user.id;
        visitor.notes = checkoutNotes || visitor.notes || 'Emergency checkout completed';
        await visitor.save();
        
        res.json({
            success: true,
            message: 'Emergency visitor checked out successfully',
            visitor: {
                visitorId: visitor.visitorId,
                name: visitor.name,
                entryTime: visitor.entryTime,
                exitTime: visitor.exitTime,
                duration: Math.round((visitor.exitTime - visitor.entryTime) / 60000) + ' minutes'
            }
        });
    } catch (error) {
        console.error('Error checking out emergency visitor:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to check out emergency visitor',
            details: error.message
        });
    }
};