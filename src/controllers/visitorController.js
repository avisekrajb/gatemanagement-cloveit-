const Visitor = require('../models/Visitor');
const User = require('../models/User');
const Department = require('../models/Department');
const Gate = require('../models/Gate');
const QRCode = require('qrcode');
const mongoose = require('mongoose');
const EmailService = require('../utils/emailService');

// Helper function to generate visitor ID
const generateVisitorId = (visitType = 'walkin') => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    if (visitType === 'emergency') {
        return `EMG${timestamp}${random}`;
    } else if (visitType === 'pre_approved') {
        return `PRE${timestamp}${random}`;
    } else {
        return `VIS${timestamp}${random}`;
    }
};

// ================== VISITOR REGISTRATION ==================

// 1. Register Visitor
exports.registerVisitor = async (req, res) => {
    try {
        const { 
            name, 
            address, 
            phone, 
            citizenshipNo, 
            purpose, 
            department, 
            officerToMeet, 
            visitType = 'walkin',
            visitorType = 'citizen',
            serviceCategory,
            vehicleNumber,
            vehicleType,
            expectedDuration,
            notes
        } = req.body;
        
        // Validate required fields
        if (!name || !phone || !citizenshipNo || !department || !officerToMeet || !purpose) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: name, phone, citizenshipNo, department, officerToMeet, purpose'
            });
        }
        
        // Get user's gate
        const gate = req.user.gate || req.body.gate;
        if (!gate) {
            return res.status(400).json({
                success: false,
                error: 'Gate is required for visitor registration'
            });
        }
        
        // Generate visitor ID
        const visitorId = generateVisitorId(visitType);
        
        // Generate QR Code
        const qrData = JSON.stringify({
            visitorId,
            name,
            phone,
            entryTime: new Date()
        });
        
        const qrCode = await QRCode.toDataURL(qrData);
        
        // Create visitor
        const visitorData = {
            visitorId,
            name,
            address: address || 'Not specified',
            phone,
            citizenshipNo,
            purpose,
            department,
            officerToMeet,
            visitType,
            gate,
            qrCode,
            checkInBy: req.user.id,
            status: 'in_progress',
            visitorType,
            notes: notes || ''
        };
        
        // Add optional fields
        if (serviceCategory) visitorData.serviceCategory = serviceCategory;
        if (vehicleNumber) visitorData.vehicleNumber = vehicleNumber;
        if (vehicleType) visitorData.vehicleType = vehicleType;
        if (expectedDuration) visitorData.expectedDuration = expectedDuration;
        
        const visitor = await Visitor.create(visitorData);

        // Populate for response
        const populatedVisitor = await Visitor.findById(visitor._id)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email');
        
        // Send check-in notification
        try {
            const departmentObj = await Department.findById(department);
            if (departmentObj) {
                const officers = await User.find({ 
                    department: departmentObj._id, 
                    role: 'department_officer',
                    isActive: true 
                });
                
                officers.forEach(officer => {
                    EmailService.sendCheckInNotification(populatedVisitor, officer.email, officer.name);
                });
            }
        } catch (emailError) {
            console.error('Failed to send check-in email:', emailError);
        }
        
        res.status(201).json({
            success: true,
            visitor: populatedVisitor,
            message: 'Visitor registered successfully'
        });
    } catch (error) {
        console.error('Error registering visitor:', error);
        
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                error: 'Validation error',
                details: Object.values(error.errors).map(err => err.message)
            });
        }
        
        res.status(500).json({ 
            success: false,
            error: 'Failed to register visitor',
            details: error.message
        });
    }
};

// ================== GET VISITORS ==================

// 2. Get All Visitors (with filters)
exports.getAllVisitors = async (req, res) => {
    try {
        const { 
            status, 
            date, 
            gate, 
            department, 
            limit = 50, 
            page = 1,
            sort = '-entryTime'
        } = req.query;
        
        let filter = {};
        
        // Apply filters
        if (status) filter.status = status;
        if (date) {
            const startDate = new Date(date);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(date);
            endDate.setHours(23, 59, 59, 999);
            filter.entryTime = { $gte: startDate, $lte: endDate };
        }
        if (gate) filter.gate = gate;
        if (department) filter.department = department;
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        const [visitors, total] = await Promise.all([
            Visitor.find(filter)
                .populate('department', 'name code')
                .populate('gate', 'gateNumber name')
                .populate('checkInBy', 'name email')
                .populate('checkOutBy', 'name email')
                .sort(sort)
                .skip(skip)
                .limit(parseInt(limit)),
            Visitor.countDocuments(filter)
        ]);
        
        res.json({
            success: true,
            count: visitors.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
            visitors
        });
    } catch (error) {
        console.error('Error fetching visitors:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch visitors',
            details: error.message
        });
    }
};

// 3. Get Visitor by ID
exports.getVisitorById = async (req, res) => {
    try {
        const visitor = await Visitor.findOne({ visitorId: req.params.id })
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .populate('checkOutBy', 'name email')
            .populate('approvedBy', 'name email')
            .populate('createdBy', 'name email')
            .populate('routingHistory.department', 'name code');
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }
        
        res.json({
            success: true,
            visitor
        });
    } catch (error) {
        console.error('Error fetching visitor:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch visitor',
            details: error.message
        });
    }
};

// 4. Search Visitors
exports.searchVisitors = async (req, res) => {
    try {
        const { query } = req.query;
        
        if (!query) {
            return res.status(400).json({
                success: false,
                error: 'Search query required'
            });
        }
        
        const visitors = await Visitor.find({
            $or: [
                { visitorId: { $regex: query, $options: 'i' } },
                { name: { $regex: query, $options: 'i' } },
                { phone: { $regex: query, $options: 'i' } },
                { citizenshipNo: { $regex: query, $options: 'i' } }
            ]
        })
        .populate('department', 'name code')
        .populate('gate', 'gateNumber name')
        .sort({ entryTime: -1 })
        .limit(20);
        
        res.json({
            success: true,
            visitors
        });
    } catch (error) {
        console.error('Error searching visitors:', error);
        res.status(500).json({ 
            success: false,
            error: 'Search failed',
            details: error.message
        });
    }
};

// 5. Get Visitors by Gate
exports.getVisitorsByGate = async (req, res) => {
    try {
        const { gateId } = req.params;
        const { date, status, limit = 100 } = req.query;
        
        let filter = { gate: gateId };
        
        if (status) filter.status = status;
        if (date) {
            const startDate = new Date(date);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(date);
            endDate.setHours(23, 59, 59, 999);
            filter.entryTime = { $gte: startDate, $lte: endDate };
        }
        
        const visitors = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .sort({ entryTime: -1 })
            .limit(parseInt(limit));
        
        res.json({
            success: true,
            count: visitors.length,
            visitors
        });
    } catch (error) {
        console.error('Error fetching gate visitors:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch gate visitors',
            details: error.message
        });
    }
};
// Add this function to visitorController.js
// Remove duplicate getDashboardStats functions - keep only this one
exports.getDashboardStats = async (req, res) => {
  try {
    console.log('📊 getDashboardStats called with timeframe:', req.query.timeframe);
    console.log('👤 User:', req.user?.id, 'Role:', req.user?.role);
    
    const { timeframe = 'today' } = req.query;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    console.log('📅 Date range:', today, 'to', tomorrow);
    
    let filter = { entryTime: { $gte: today, $lt: tomorrow } };
    
    // Handle different timeframes
    if (timeframe === 'week') {
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      filter.entryTime = { $gte: weekAgo, $lt: tomorrow };
    } else if (timeframe === 'month') {
      const monthAgo = new Date(today);
      monthAgo.setDate(monthAgo.getDate() - 30);
      filter.entryTime = { $gte: monthAgo, $lt: tomorrow };
    }
    
    console.log('🔍 Filter for visitors:', JSON.stringify(filter));
    
    // Role-based filtering
    if (req.user.role === 'gate_operator' && req.user.gate) {
      filter.gate = req.user.gate._id || req.user.gate;
      console.log('🎯 Filtered by gate:', filter.gate);
    } else if (req.user.role === 'department_officer' && req.user.department) {
      filter.department = req.user.department._id || req.user.department;
      console.log('🎯 Filtered by department:', filter.department);
    }
    
    // Get visitor counts
    const visitors = await Visitor.find(filter);
    console.log('👥 Visitors found:', visitors.length);
    
    if (visitors.length > 0) {
      console.log('📋 Sample visitor:', {
        id: visitors[0].visitorId,
        name: visitors[0].name,
        status: visitors[0].status,
        entryTime: visitors[0].entryTime
      });
    }
    
    // Get system counts
    const totalGates = await Gate.countDocuments({ isActive: true });
    const totalDepartments = await Department.countDocuments({ isActive: true });
    
    console.log('🚪 Total gates:', totalGates);
    console.log('🏢 Total departments:', totalDepartments);
    
    // Calculate overdue visitors (more than 6 hours)
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
    console.log('⏰ Six hours ago:', sixHoursAgo);
    
    const overdueVisitors = visitors.filter(v => 
      v.status === 'in_progress' && new Date(v.entryTime) < sixHoursAgo
    );
    console.log('⚠️ Overdue visitors:', overdueVisitors.length);
    
    // Calculate active emergencies
    const activeEmergencies = await Visitor.countDocuments({
      visitType: 'emergency',
      emergencyStatus: { $in: ['pending', 'active', 'escalated', 'under_investigation'] },
      entryTime: { $gte: today, $lt: tomorrow }
    });
    console.log('🚨 Active emergencies:', activeEmergencies);
    
    // Calculate pending pre-approvals
    const pendingApprovals = await Visitor.countDocuments({
      status: 'pending_approval',
      visitType: 'pre_approved'
    });
    console.log('📝 Pending approvals:', pendingApprovals);
    
    const stats = {
      totalVisitors: visitors.length,
      activeVisitors: visitors.filter(v => v.status === 'in_progress').length,
      completedVisitors: visitors.filter(v => v.status === 'completed').length,
      overdueVisitors: overdueVisitors.length,
      pendingApprovals,
      totalGates,
      totalDepartments,
      activeEmergencies
    };
    
    console.log('📈 Final stats to send:', stats);
    
    res.json({
      success: true,
      stats,
      debug: {
        timeframe,
        filterApplied: filter,
        visitorsCount: visitors.length,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('❌ Error in getDashboardStats:', error);
    console.error('❌ Error stack:', error.stack);
    
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch dashboard statistics',
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};


exports.getDashboardStats = async (req, res) => {
  try {
    console.log('📊 getDashboardStats called with timeframe:', req.query.timeframe);
    console.log('👤 User:', req.user?.id, 'Role:', req.user?.role);
    
    const { timeframe = 'today' } = req.query;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    console.log('📅 Date range:', today, 'to', tomorrow);
    
    let filter = { entryTime: { $gte: today, $lt: tomorrow } };
    
    // Handle different timeframes
    if (timeframe === 'week') {
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      filter.entryTime = { $gte: weekAgo, $lt: tomorrow };
    } else if (timeframe === 'month') {
      const monthAgo = new Date(today);
      monthAgo.setDate(monthAgo.getDate() - 30);
      filter.entryTime = { $gte: monthAgo, $lt: tomorrow };
    }
    
    console.log('🔍 Filter for visitors:', JSON.stringify(filter));
    
    // Role-based filtering
    if (req.user.role === 'gate_operator' && req.user.gate) {
      filter.gate = req.user.gate._id || req.user.gate;
      console.log('🎯 Filtered by gate:', filter.gate);
    } else if (req.user.role === 'department_officer' && req.user.department) {
      filter.department = req.user.department._id || req.user.department;
      console.log('🎯 Filtered by department:', filter.department);
    }
    
    // Get visitor counts
    const visitors = await Visitor.find(filter);
    console.log('👥 Visitors found:', visitors.length);
    
    if (visitors.length > 0) {
      console.log('📋 Sample visitor:', {
        id: visitors[0].visitorId,
        name: visitors[0].name,
        status: visitors[0].status,
        entryTime: visitors[0].entryTime
      });
    }
    
    // Get system counts
    const totalGates = await Gate.countDocuments({ isActive: true });
    const totalDepartments = await Department.countDocuments({ isActive: true });
    
    console.log('🚪 Total gates:', totalGates);
    console.log('🏢 Total departments:', totalDepartments);
    
    // Calculate overdue visitors (more than 6 hours)
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
    console.log('⏰ Six hours ago:', sixHoursAgo);
    
    const overdueVisitors = visitors.filter(v => 
      v.status === 'in_progress' && new Date(v.entryTime) < sixHoursAgo
    );
    console.log('⚠️ Overdue visitors:', overdueVisitors.length);
    
    // Calculate active emergencies
    const activeEmergencies = await Visitor.countDocuments({
      visitType: 'emergency',
      emergencyStatus: { $in: ['pending', 'active', 'escalated', 'under_investigation'] },
      entryTime: { $gte: today, $lt: tomorrow }
    });
    console.log('🚨 Active emergencies:', activeEmergencies);
    
    // Calculate pending pre-approvals
    const pendingApprovals = await Visitor.countDocuments({
      status: 'pending_approval',
      visitType: 'pre_approved'
    });
    console.log('📝 Pending approvals:', pendingApprovals);
    
    const stats = {
      totalVisitors: visitors.length,
      activeVisitors: visitors.filter(v => v.status === 'in_progress').length,
      completedVisitors: visitors.filter(v => v.status === 'completed').length,
      overdueVisitors: overdueVisitors.length,
      pendingApprovals,
      totalGates,
      totalDepartments,
      activeEmergencies
    };
    
    console.log('📈 Final stats to send:', stats);
    
    res.json({
      success: true,
      stats,
      debug: {
        timeframe,
        filterApplied: filter,
        visitorsCount: visitors.length,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('❌ Error in getDashboardStats:', error);
    console.error('❌ Error stack:', error.stack);
    
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch dashboard statistics',
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};
// 6. Get Department Visitors
exports.getDepartmentVisitors = async (req, res) => {
    try {
        const { departmentId } = req.params;
        const { date, status, limit = 100 } = req.query;
        
        let filter = { department: departmentId };
        
        if (status) filter.status = status;
        if (date) {
            const startDate = new Date(date);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(date);
            endDate.setHours(23, 59, 59, 999);
            filter.entryTime = { $gte: startDate, $lte: endDate };
        }
        
        const visitors = await Visitor.find(filter)
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .sort({ entryTime: -1 })
            .limit(parseInt(limit));
        
        res.json({
            success: true,
            count: visitors.length,
            visitors
        });
    } catch (error) {
        console.error('Error fetching department visitors:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch department visitors',
            details: error.message
        });
    }
};

// 7. Get Visitors by Status
exports.getVisitorsByStatus = async (req, res) => {
    try {
        const { status } = req.params;
        const { date, limit = 100 } = req.query;
        
        let filter = { status };
        
        if (date) {
            const startDate = new Date(date);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(date);
            endDate.setHours(23, 59, 59, 999);
            filter.entryTime = { $gte: startDate, $lte: endDate };
        }
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const visitors = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .sort({ entryTime: -1 })
            .limit(parseInt(limit));
        
        res.json({
            success: true,
            count: visitors.length,
            visitors
        });
    } catch (error) {
        console.error('Error fetching visitors by status:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch visitors',
            details: error.message
        });
    }
};

// 8. Get Overdue Visitors
exports.getOverdueVisitors = async (req, res) => {
    try {
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        
        let filter = {
            status: 'in_progress',
            entryTime: { $lt: sixHoursAgo }
        };
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const overdueVisitors = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .sort({ entryTime: 1 })
            .limit(50);
        
        res.json({
            success: true,
            count: overdueVisitors.length,
            overdueVisitors
        });
    } catch (error) {
        console.error('Error fetching overdue visitors:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch overdue visitors',
            details: error.message
        });
    }
};

// ================== CHECK-IN/OUT OPERATIONS ==================

// 9. Visitor Check-In
exports.checkInVisitor = async (req, res) => {
    try {
        const { visitorId } = req.params;
        
        const visitor = await Visitor.findOne({ visitorId });
        
        if (!visitor) {
            return res.status(404).json({ 
                success: false,
                error: 'Visitor not found' 
            });
        }
        
        if (visitor.status === 'completed' || visitor.exitTime) {
            return res.status(400).json({
                success: false,
                error: 'Visitor has already checked out'
            });
        }
        
        if (visitor.status === 'in_progress') {
            return res.status(400).json({
                success: false,
                error: 'Visitor is already checked in'
            });
        }
        
        // Set check-in data
        visitor.entryTime = new Date();
        visitor.status = 'in_progress';
        visitor.checkInBy = req.user.id;
        
        // If it's a pre-approved visitor, set gate from user
        if (visitor.visitType === 'pre_approved' && req.user.gate) {
            visitor.gate = req.user.gate._id || req.user.gate;
        }
        
        await visitor.save();
        
        // Populate for response
        const updatedVisitor = await Visitor.findById(visitor._id)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email');
        
        res.json({
            success: true,
            visitor: updatedVisitor,
            message: 'Visitor checked in successfully'
        });
    } catch (error) {
        console.error('Error checking in visitor:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to check in visitor',
            details: error.message
        });
    }
};

// 10. Visitor Check-Out
exports.checkOutVisitor = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const { notes } = req.body;
        
        const visitor = await Visitor.findOne({ visitorId });
        
        if (!visitor) {
            return res.status(404).json({ 
                success: false,
                error: 'Visitor not found' 
            });
        }
        
        if (visitor.exitTime) {
            return res.status(400).json({
                success: false,
                error: 'Visitor has already checked out'
            });
        }
        
        if (visitor.status !== 'in_progress') {
            return res.status(400).json({
                success: false,
                error: 'Visitor is not checked in'
            });
        }
        
        // Check out visitor
        visitor.exitTime = new Date();
        visitor.status = 'completed';
        visitor.checkOutBy = req.user.id;
        
        // Add checkout notes
        if (notes) {
            visitor.notes = visitor.notes ? `${visitor.notes}\nCheckout: ${notes}` : `Checkout: ${notes}`;
        }
        
        // For emergency visitors, close emergency status
        if (visitor.visitType === 'emergency') {
            visitor.emergencyStatus = 'closed';
            visitor.emergencyStatusUpdatedAt = new Date();
        }
        
        // Complete active routing
        if (visitor.routingHistory && visitor.routingHistory.length > 0) {
            visitor.routingHistory.forEach(route => {
                if (!route.exitTime) {
                    route.exitTime = new Date();
                    route.serviceCompleted = true;
                }
            });
        }
        
        await visitor.save();
        
        // Populate for response
        const updatedVisitor = await Visitor.findById(visitor._id)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .populate('checkOutBy', 'name email');
        
        res.json({
            success: true,
            visitor: updatedVisitor,
            message: 'Visitor checked out successfully'
        });
    } catch (error) {
        console.error('Error checking out visitor:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to check out visitor',
            details: error.message
        });
    }
};

// 11. Update Visitor
exports.updateVisitor = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const updateData = req.body;
        
        // Remove fields that shouldn't be updated
        delete updateData.visitorId;
        delete updateData._id;
        delete updateData.createdAt;
        delete updateData.updatedAt;
        
        const visitor = await Visitor.findOneAndUpdate(
            { visitorId },
            updateData,
            { new: true, runValidators: true }
        );
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }
        
        // Populate for response
        const updatedVisitor = await Visitor.findById(visitor._id)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email');
        
        res.json({
            success: true,
            visitor: updatedVisitor,
            message: 'Visitor updated successfully'
        });
    } catch (error) {
        console.error('Error updating visitor:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to update visitor',
            details: error.message
        });
    }
};

// ================== PRE-APPROVAL ==================

// 12. Create Pre-Approval Request
exports.createPreApprovedRequest = async (req, res) => {
    try {
        const { 
            name, 
            address = '', 
            phone, 
            citizenshipNo, 
            purpose, 
            department, 
            officerToMeet,
            visitDate,
            notes,
            visitorType = 'citizen',
            serviceCategory,
            expectedDuration,
            vehicleNumber,
            vehicleType
        } = req.body;
        
        // Validate required fields
        if (!name || !phone || !citizenshipNo || !department || !officerToMeet || !purpose) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: name, phone, citizenshipNo, department, officerToMeet, purpose'
            });
        }

        // Validate department exists
        const departmentExists = await Department.findById(department);
        if (!departmentExists) {
            return res.status(400).json({
                success: false,
                error: 'Department not found'
            });
        }

        // Generate visitor ID
        const visitorId = generateVisitorId('pre_approved');
        
        // Create pre-approved visitor data
        const visitorData = {
            visitorId,
            name,
            address: address.trim() || 'Not specified',
            phone,
            citizenshipNo,
            purpose,
            department,
            officerToMeet,
            visitDate: visitDate ? new Date(visitDate) : new Date(),
            visitType: 'pre_approved',
            status: 'pending_approval',
            createdBy: req.user.id,
            notes: notes || ''
        };

        // Add optional fields
        if (visitorType) visitorData.visitorType = visitorType;
        if (serviceCategory) visitorData.serviceCategory = serviceCategory;
        if (expectedDuration) visitorData.expectedDuration = expectedDuration;
        if (vehicleNumber) visitorData.vehicleNumber = vehicleNumber;
        if (vehicleType) visitorData.vehicleType = vehicleType;
        
        const visitor = await Visitor.create(visitorData);

        // Populate for response
        const populatedVisitor = await Visitor.findById(visitor._id)
            .populate('department', 'name code')
            .populate('createdBy', 'name email');

        // Send notification to department officers
        try {
            const officers = await User.find({ 
                department: department, 
                role: 'department_officer',
                isActive: true 
            });
            
            if (officers.length > 0) {
                const emailPromises = officers.map(officer => 
                    EmailService.sendPreApprovalRequest(
                        populatedVisitor, 
                        officer.email, 
                        officer.name
                    )
                );
                await Promise.all(emailPromises);
            }
            
            // Notify the creator
            if (req.user.email) {
                await EmailService.sendPreApprovalConfirmation(
                    populatedVisitor,
                    req.user.email,
                    req.user.name
                );
            }
        } catch (emailError) {
            console.error('Failed to send pre-approval email:', emailError);
        }
        
        res.status(201).json({
            success: true,
            visitor: populatedVisitor,
            message: 'Pre-approval request submitted successfully'
        });
    } catch (error) {
        console.error('Error creating pre-approval:', error);
        
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                error: 'Validation error',
                details: errors
            });
        }
        
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                error: 'Duplicate entry found'
            });
        }
        
        res.status(500).json({ 
            success: false,
            error: 'Failed to create pre-approval request',
            details: error.message
        });
    }
};

// 13. Handle Pre-Approval (Approve/Reject)
exports.handlePreApproval = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const { action, notes } = req.body;
        
        if (!action || !['approve', 'reject'].includes(action)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid action. Use "approve" or "reject"'
            });
        }
        
        const visitor = await Visitor.findOne({ visitorId });
        
        if (!visitor) {
            return res.status(404).json({ 
                success: false,
                error: 'Visitor not found' 
            });
        }
        
        if (visitor.status !== 'pending_approval') {
            return res.status(400).json({
                success: false,
                error: `Visitor is not in pending approval status. Current status: ${visitor.status}`
            });
        }
        
        if (action === 'approve') {
            visitor.status = 'pre_approved';
            visitor.approvedBy = req.user.id;
            visitor.approvalNotes = notes || '';
            visitor.approvalDate = new Date();
            
            // Generate QR code
            try {
                const qrData = JSON.stringify({
                    visitorId: visitor.visitorId,
                    name: visitor.name,
                    phone: visitor.phone,
                    department: visitor.department,
                    officer: visitor.officerToMeet,
                    approvedTime: new Date(),
                    type: 'pre_approved'
                });
                
                const qrCode = await QRCode.toDataURL(qrData);
                visitor.qrCode = qrCode;
            } catch (qrError) {
                console.error('QR code generation failed:', qrError);
            }
            
            // Send approval email
            try {
                const creator = await User.findById(visitor.createdBy);
                if (creator && creator.email) {
                    await EmailService.sendPreApprovalStatus(
                        visitor, 
                        'approved', 
                        creator.email, 
                        creator.name,
                        notes
                    );
                }
            } catch (emailError) {
                console.error('Failed to send approval email:', emailError);
            }
            
        } else if (action === 'reject') {
            visitor.status = 'rejected';
            visitor.rejectionNotes = notes || 'Request rejected';
            visitor.rejectedBy = req.user.id;
            visitor.rejectionDate = new Date();
            
            // Send rejection email
            try {
                const creator = await User.findById(visitor.createdBy);
                if (creator && creator.email) {
                    await EmailService.sendPreApprovalStatus(
                        visitor, 
                        'rejected', 
                        creator.email, 
                        creator.name,
                        notes
                    );
                }
            } catch (emailError) {
                console.error('Failed to send rejection email:', emailError);
            }
        }
        
        await visitor.save();
        
        // Populate for response
        const updatedVisitor = await Visitor.findById(visitor._id)
            .populate('department', 'name code')
            .populate('approvedBy', 'name email')
            .populate('rejectedBy', 'name email')
            .populate('createdBy', 'name email');
        
        res.json({
            success: true,
            visitor: updatedVisitor,
            message: `Pre-approval request ${action}d successfully`
        });
    } catch (error) {
        console.error('Error handling pre-approval:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to handle pre-approval',
            details: error.message
        });
    }
};

// 14. Get Pending Pre-Approvals
exports.getPendingPreApprovals = async (req, res) => {
    try {
        let filter = { 
            status: 'pending_approval',
            visitType: 'pre_approved'
        };
        
        // Department officers only see their department's requests
        if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const pendingRequests = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 })
            .limit(100);
        
        res.json({
            success: true,
            count: pendingRequests.length,
            pendingRequests
        });
    } catch (error) {
        console.error('Error fetching pending approvals:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch pending approvals',
            details: error.message
        });
    }
};

// 15. Get Pre-Approved Visitors
exports.getPreApprovedVisitors = async (req, res) => {
    try {
        let filter = { 
            status: 'pre_approved',
            visitType: 'pre_approved'
        };
        
        // Department officers only see their department's
        if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const preApproved = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('createdBy', 'name email')
            .populate('approvedBy', 'name email')
            .sort({ approvalDate: -1 })
            .limit(100);
        
        res.json({
            success: true,
            count: preApproved.length,
            preApprovedVisitors: preApproved
        });
    } catch (error) {
        console.error('Error fetching pre-approved visitors:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch pre-approved visitors',
            details: error.message
        });
    }
};

// 16. Check In Pre-Approved Visitor
exports.checkInPreApprovedVisitor = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const { gateId } = req.body;
        
        if (!gateId) {
            return res.status(400).json({
                success: false,
                error: 'Gate ID is required for check-in'
            });
        }
        
        const visitor = await Visitor.findOne({ visitorId });
        
        if (!visitor) {
            return res.status(404).json({ 
                success: false,
                error: 'Visitor not found' 
            });
        }
        
        if (visitor.status !== 'pre_approved') {
            return res.status(400).json({
                success: false,
                error: 'Only pre-approved visitors can be checked in using this method'
            });
        }
        
        if (visitor.exitTime) {
            return res.status(400).json({
                success: false,
                error: 'Visitor has already checked out'
            });
        }
        
        // Check if gate exists
        const gate = await Gate.findById(gateId);
        if (!gate) {
            return res.status(400).json({
                success: false,
                error: 'Gate not found'
            });
        }
        
        // Update visitor for check-in
        visitor.gate = gateId;
        visitor.checkInBy = req.user.id;
        visitor.entryTime = new Date();
        visitor.status = 'in_progress';
        
        await visitor.save();
        
        // Populate for response
        const updatedVisitor = await Visitor.findById(visitor._id)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .populate('approvedBy', 'name email');
        
        res.json({
            success: true,
            visitor: updatedVisitor,
            message: 'Pre-approved visitor checked in successfully'
        });
    } catch (error) {
        console.error('Error checking in pre-approved visitor:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to check in pre-approved visitor',
            details: error.message
        });
    }
};

// 17. Get Pre-Approval Statistics
exports.getPreApprovalStats = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        
        let filter = { visitType: 'pre_approved' };
        
        if (startDate && endDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            filter.createdAt = { $gte: start, $lte: end };
        }
        
        // Department officers only see their department's stats
        if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const stats = await Visitor.aggregate([
            { $match: filter },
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
                            { $divide: ['$avgApprovalTime', 1000 * 60 * 60] },
                            null
                        ]
                    },
                    _id: 0
                }
            }
        ]);
        
        // Get total counts
        const total = stats.reduce((sum, stat) => sum + stat.count, 0);
        
        res.json({
            success: true,
            total,
            stats
        });
    } catch (error) {
        console.error('Error fetching pre-approval stats:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch pre-approval statistics',
            details: error.message
        });
    }
};

// ================== ADDITIONAL FEATURES ==================

// 18. Manage Blacklist
exports.manageBlacklist = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const { isBlacklisted, blacklistReason } = req.body;
        
        const visitor = await Visitor.findOne({ visitorId });
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }
        
        visitor.isBlacklisted = isBlacklisted;
        if (blacklistReason) {
            visitor.blacklistReason = blacklistReason;
        }
        
        await visitor.save();
        
        res.json({
            success: true,
            visitor,
            message: isBlacklisted ? 'Visitor added to blacklist' : 'Visitor removed from blacklist'
        });
    } catch (error) {
        console.error('Error managing blacklist:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to update blacklist status',
            details: error.message
        });
    }
};

// 19. Add Visitor Note
exports.addVisitorNote = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const { note } = req.body;
        
        if (!note) {
            return res.status(400).json({
                success: false,
                error: 'Note is required'
            });
        }
        
        const visitor = await Visitor.findOne({ visitorId });
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }
        
        // Add note to visitor's notes field
        const currentNotes = visitor.notes || '';
        const newNote = `${new Date().toLocaleString()} - ${req.user.name}: ${note}`;
        visitor.notes = currentNotes ? `${currentNotes}\n${newNote}` : newNote;
        
        await visitor.save();
        
        res.json({
            success: true,
            visitor,
            message: 'Note added successfully'
        });
    } catch (error) {
        console.error('Error adding note:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to add note',
            details: error.message
        });
    }
};

// 20. Get Blacklisted Visitors
exports.getBlacklistedVisitors = async (req, res) => {
    try {
        const blacklistedVisitors = await Visitor.find({ isBlacklisted: true })
            .populate('gate', 'gateNumber name')
            .populate('department', 'name code')
            .sort({ blacklistDate: -1 })
            .limit(100);
        
        res.json({
            success: true,
            count: blacklistedVisitors.length,
            blacklistedVisitors
        });
    } catch (error) {
        console.error('Error fetching blacklisted visitors:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch blacklisted visitors',
            details: error.message
        });
    }
};

// 21. Generate QR Code
exports.generateQRCode = async (req, res) => {
    try {
        const { visitorId } = req.params;
        
        const visitor = await Visitor.findOne({ visitorId });
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }
        
        const qrData = JSON.stringify({
            visitorId: visitor.visitorId,
            name: visitor.name,
            status: visitor.status,
            entryTime: visitor.entryTime,
            department: visitor.department
        });
        
        const qrCode = await QRCode.toDataURL(qrData);
        
        // Update visitor with new QR code
        visitor.qrCode = qrCode;
        await visitor.save();
        
        res.json({
            success: true,
            qrCode,
            message: 'QR code generated successfully'
        });
    } catch (error) {
        console.error('Error generating QR code:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to generate QR code',
            details: error.message
        });
    }
};

// 22. Validate QR Code
exports.validateQRCode = async (req, res) => {
    try {
        const { qrData } = req.body;
        
        if (!qrData) {
            return res.status(400).json({
                success: false,
                error: 'QR data is required'
            });
        }
        
        let parsedData;
        try {
            parsedData = JSON.parse(qrData);
        } catch (parseError) {
            return res.status(400).json({
                success: false,
                error: 'Invalid QR code data'
            });
        }
        
        const visitor = await Visitor.findOne({ visitorId: parsedData.visitorId })
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name');
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }
        
        // Check if visitor is blacklisted
        if (visitor.isBlacklisted) {
            return res.json({
                success: false,
                error: 'Visitor is blacklisted',
                visitor,
                isBlacklisted: true
            });
        }
        
        res.json({
            success: true,
            visitor,
            isValid: true,
            message: 'QR code validated successfully'
        });
    } catch (error) {
        console.error('Error validating QR code:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to validate QR code',
            details: error.message
        });
    }
};
// ================== GATE REPORTS & STATISTICS ==================

// Get detailed gate statistics with attractive data
exports.getGateTodayStats = async (req, res) => {
    try {
        console.log('📊 getGateTodayStats called for gate:', req.params.gateId);
        console.log('👤 User:', req.user?.name, 'Role:', req.user?.role);
        
        const { gateId } = req.params;
        const { startDate, endDate } = req.query;
        
        // Validate gate
        const gate = await Gate.findById(gateId);
        if (!gate) {
            return res.status(404).json({
                success: false,
                error: 'Gate not found'
            });
        }
        
        // Check authorization
        if (req.user.role === 'gate_operator' && req.user.gate.toString() !== gateId) {
            return res.status(403).json({
                success: false,
                error: 'You are not authorized to view this gate\'s statistics'
            });
        }
        
        // Set date range
        let dateFilter = {};
        if (startDate && endDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            dateFilter = { $gte: start, $lte: end };
        } else {
            // Default: today
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            dateFilter = { $gte: today, $lt: tomorrow };
        }
        
        console.log('📅 Date filter:', dateFilter);
        
        // Build main filter
        const filter = {
            gate: gateId,
            entryTime: dateFilter
        };
        
        // Get all visitors for the gate in date range
        const visitors = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name location')
            .populate('checkInBy', 'name email')
            .populate('checkOutBy', 'name email');
        
        console.log('👥 Visitors found:', visitors.length);
        
        // Calculate statistics
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        const now = new Date();
        
        // Calculate durations for completed visits
        let totalDurationMinutes = 0;
        let completedCount = 0;
        
        const detailedStats = visitors.map(visitor => {
            const entryTime = new Date(visitor.entryTime);
            const exitTime = visitor.exitTime ? new Date(visitor.exitTime) : now;
            const durationMinutes = Math.round((exitTime - entryTime) / (1000 * 60));
            
            if (visitor.status === 'completed') {
                totalDurationMinutes += durationMinutes;
                completedCount++;
            }
            
            return {
                ...visitor.toObject(),
                durationMinutes,
                isOverdue: visitor.status === 'in_progress' && entryTime < sixHoursAgo
            };
        });
        
        // Basic statistics
        const basicStats = {
            total: visitors.length,
            inProgress: visitors.filter(v => v.status === 'in_progress').length,
            completed: visitors.filter(v => v.status === 'completed').length,
            pendingApproval: visitors.filter(v => v.status === 'pending_approval').length,
            preApproved: visitors.filter(v => v.visitType === 'pre_approved').length,
            walkin: visitors.filter(v => v.visitType === 'walkin').length,
            emergency: visitors.filter(v => v.visitType === 'emergency').length,
            overdue: visitors.filter(v => 
                v.status === 'in_progress' && new Date(v.entryTime) < sixHoursAgo
            ).length
        };
        
        // Advanced statistics
        const advancedStats = {
            avgVisitDuration: completedCount > 0 
                ? Math.round(totalDurationMinutes / completedCount) 
                : 0,
            completionRate: visitors.length > 0 
                ? Math.round((basicStats.completed / visitors.length) * 100) 
                : 0,
            peakHour: calculatePeakHour(detailedStats),
            busiestDepartment: calculateBusiestDepartment(detailedStats),
            visitTrend: calculateHourlyTrend(detailedStats)
        };
        
        // Recent active visitors (last 10)
        const recentActive = detailedStats
            .filter(v => v.status === 'in_progress')
            .sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime))
            .slice(0, 10)
            .map(v => ({
                visitorId: v.visitorId,
                name: v.name,
                department: v.department?.name || 'Unknown',
                entryTime: v.entryTime,
                duration: formatDuration(v.durationMinutes),
                isOverdue: v.isOverdue
            }));
        
        // Daily trend (last 7 days)
        const dailyTrend = await calculateDailyTrend(gateId);
        
        // Department distribution
        const departmentDistribution = calculateDepartmentDistribution(detailedStats);
        
        // Visit type distribution
        const visitTypeDistribution = {
            pre_approved: basicStats.preApproved,
            walkin: basicStats.walkin,
            emergency: basicStats.emergency
        };
        
        // Response data
        const response = {
            success: true,
            gate: {
                id: gate._id,
                name: gate.name,
                gateNumber: gate.gateNumber,
                location: gate.location,
                description: gate.description,
                isActive: gate.isActive
            },
            dateRange: {
                start: dateFilter.$gte || dateFilter.$gte,
                end: dateFilter.$lte || dateFilter.$lt
            },
            statistics: {
                basic: basicStats,
                advanced: advancedStats
            },
            distributions: {
                department: departmentDistribution,
                visitType: visitTypeDistribution,
                status: {
                    completed: basicStats.completed,
                    inProgress: basicStats.inProgress,
                    pending: basicStats.pendingApproval
                }
            },
            trends: {
                daily: dailyTrend,
                hourly: advancedStats.visitTrend
            },
            recentActiveVisitors: recentActive,
            summary: {
                totalVisitors: basicStats.total,
                activeNow: basicStats.inProgress,
                completedToday: basicStats.completed,
                overdueNow: basicStats.overdue,
                avgDuration: `${advancedStats.avgVisitDuration} min`,
                completionRate: `${advancedStats.completionRate}%`
            }
        };
        
        console.log('✅ Gate stats generated successfully');
        
        res.json(response);
        
    } catch (error) {
        console.error('❌ Error in getGateTodayStats:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch gate statistics',
            details: error.message,
            timestamp: new Date().toISOString()
        });
    }
};

// Helper functions for statistics
const calculatePeakHour = (visitors) => {
    if (visitors.length === 0) return null;
    
    const hours = Array(24).fill(0);
    visitors.forEach(visitor => {
        const hour = new Date(visitor.entryTime).getHours();
        hours[hour]++;
    });
    
    const maxVisits = Math.max(...hours);
    const peakHour = hours.indexOf(maxVisits);
    
    return {
        hour: peakHour,
        visits: maxVisits,
        formatted: `${peakHour}:00 - ${peakHour + 1}:00`
    };
};

const calculateBusiestDepartment = (visitors) => {
    if (visitors.length === 0) return null;
    
    const deptCounts = {};
    visitors.forEach(visitor => {
        const deptName = visitor.department?.name || 'Unknown';
        deptCounts[deptName] = (deptCounts[deptName] || 0) + 1;
    });
    
    const busiest = Object.entries(deptCounts)
        .sort(([,a], [,b]) => b - a)[0];
    
    return {
        department: busiest[0],
        visits: busiest[1],
        percentage: Math.round((busiest[1] / visitors.length) * 100)
    };
};

const calculateHourlyTrend = (visitors) => {
    const hourly = Array(24).fill(0);
    visitors.forEach(visitor => {
        const hour = new Date(visitor.entryTime).getHours();
        hourly[hour]++;
    });
    
    return hourly.map((count, hour) => ({
        hour: `${hour}:00`,
        count,
        percentage: visitors.length > 0 ? Math.round((count / visitors.length) * 100) : 0
    }));
};

const calculateDailyTrend = async (gateId) => {
    const trends = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);
        
        const nextDay = new Date(date);
        nextDay.setDate(nextDay.getDate() + 1);
        
        const count = await Visitor.countDocuments({
            gate: gateId,
            entryTime: { $gte: date, $lt: nextDay }
        });
        
        trends.push({
            date: date.toISOString().split('T')[0],
            day: date.toLocaleDateString('en-US', { weekday: 'short' }),
            count,
            formattedDate: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        });
    }
    
    return trends;
};

const calculateDepartmentDistribution = (visitors) => {
    const distribution = {};
    visitors.forEach(visitor => {
        const deptName = visitor.department?.name || 'Unknown';
        if (!distribution[deptName]) {
            distribution[deptName] = {
                department: deptName,
                count: 0,
                active: 0,
                completed: 0
            };
        }
        distribution[deptName].count++;
        if (visitor.status === 'in_progress') distribution[deptName].active++;
        if (visitor.status === 'completed') distribution[deptName].completed++;
    });
    
    return Object.values(distribution)
        .sort((a, b) => b.count - a.count)
        .map(dept => ({
            ...dept,
            percentage: Math.round((dept.count / visitors.length) * 100)
        }));
};

const formatDuration = (minutes) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
};

// Get comprehensive gate report
exports.getGateReport = async (req, res) => {
    try {
        const { gateId } = req.params;
        const { startDate, endDate, reportType = 'detailed' } = req.query;
        
        // Validate dates
        if (!startDate || !endDate) {
            return res.status(400).json({
                success: false,
                error: 'Start date and end date are required'
            });
        }
        
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        
        // Get gate info
        const gate = await Gate.findById(gateId)
            .populate('operators', 'name email role');
        
        if (!gate) {
            return res.status(404).json({
                success: false,
                error: 'Gate not found'
            });
        }
        
        // Get visitors
        const visitors = await Visitor.find({
            gate: gateId,
            entryTime: { $gte: start, $lte: end }
        })
        .populate('department', 'name code')
        .populate('gate', 'gateNumber name')
        .populate('checkInBy', 'name email')
        .populate('checkOutBy', 'name email')
        .sort({ entryTime: -1 });
        
        // Generate report based on type
        let report;
        switch(reportType) {
            case 'summary':
                report = generateSummaryReport(visitors, gate, start, end);
                break;
            case 'detailed':
                report = generateDetailedReport(visitors, gate, start, end);
                break;
            case 'analytics':
                report = generateAnalyticsReport(visitors, gate, start, end);
                break;
            default:
                report = generateSummaryReport(visitors, gate, start, end);
        }
        
        res.json({
            success: true,
            report
        });
        
    } catch (error) {
        console.error('Error generating gate report:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to generate gate report'
        });
    }
};

const generateSummaryReport = (visitors, gate, start, end) => {
    const stats = calculateVisitorStats(visitors);
    
    return {
        reportType: 'summary',
        gateInfo: {
            name: gate.name,
            gateNumber: gate.gateNumber,
            location: gate.location,
            operators: gate.operators.length
        },
        period: {
            start: start.toISOString().split('T')[0],
            end: end.toISOString().split('T')[0],
            days: Math.ceil((end - start) / (1000 * 60 * 60 * 24))
        },
        summary: {
            totalVisitors: stats.total,
            activeNow: stats.inProgress,
            completed: stats.completed,
            completionRate: `${stats.completionRate}%`,
            avgDuration: `${stats.avgDuration}m`,
            peakHour: stats.peakHour
        },
        distributions: {
            byType: {
                preApproved: stats.preApproved,
                walkin: stats.walkin,
                emergency: stats.emergency
            },
            byStatus: {
                inProgress: stats.inProgress,
                completed: stats.completed,
                pending: stats.pendingApproval
            }
        },
        topDepartments: stats.topDepartments.slice(0, 5),
        generatedAt: new Date().toISOString()
    };
};

const generateDetailedReport = (visitors, gate, start, end) => {
    const stats = calculateVisitorStats(visitors);
    
    return {
        reportType: 'detailed',
        gateInfo: {
            id: gate._id,
            name: gate.name,
            gateNumber: gate.gateNumber,
            location: gate.location,
            description: gate.description,
            operators: gate.operators.map(op => ({
                name: op.name,
                email: op.email,
                role: op.role
            }))
        },
        period: {
            start: start.toISOString(),
            end: end.toISOString(),
            days: Math.ceil((end - start) / (1000 * 60 * 60 * 24))
        },
        statistics: stats,
        dailyBreakdown: calculateDailyBreakdown(visitors, start, end),
        hourlyAnalysis: calculateHourlyAnalysis(visitors),
        departmentAnalysis: calculateDepartmentAnalysis(visitors),
        visitorList: visitors.slice(0, 50).map(v => ({
            visitorId: v.visitorId,
            name: v.name,
            phone: v.phone,
            department: v.department?.name,
            purpose: v.purpose,
            status: v.status,
            visitType: v.visitType,
            entryTime: v.entryTime,
            exitTime: v.exitTime,
            duration: v.exitTime 
                ? formatDuration(Math.round((new Date(v.exitTime) - new Date(v.entryTime)) / (1000 * 60)))
                : 'Active'
        })),
        generatedAt: new Date().toISOString(),
        generatedBy: 'System'
    };
};

const generateAnalyticsReport = (visitors, gate, start, end) => {
    const stats = calculateVisitorStats(visitors);
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    
    return {
        reportType: 'analytics',
        gateInfo: {
            name: gate.name,
            gateNumber: gate.gateNumber
        },
        period: {
            start: start.toISOString().split('T')[0],
            end: end.toISOString().split('T')[0],
            days
        },
        performanceMetrics: {
            totalVisitors: stats.total,
            avgDailyVisitors: Math.round(stats.total / days),
            completionRate: `${stats.completionRate}%`,
            avgVisitDuration: `${stats.avgDuration}m`,
            efficiencyScore: calculateEfficiencyScore(stats)
        },
        trends: {
            dailyTrend: calculateDailyTrendData(visitors, start, end),
            hourlyPattern: calculateHourlyPattern(visitors),
            weeklyPattern: calculateWeeklyPattern(visitors)
        },
        insights: generateInsights(stats, visitors, days),
        recommendations: generateRecommendations(stats),
        charts: {
            dailyVisitors: getChartDataDaily(visitors, start, end),
            departmentDistribution: getChartDataDepartments(visitors),
            visitTypeDistribution: getChartDataVisitTypes(visitors),
            hourlyDistribution: getChartDataHourly(visitors)
        },
        generatedAt: new Date().toISOString()
    };
};

const calculateVisitorStats = (visitors) => {
    const total = visitors.length;
    const completed = visitors.filter(v => v.status === 'completed').length;
    const inProgress = visitors.filter(v => v.status === 'in_progress').length;
    const pendingApproval = visitors.filter(v => v.status === 'pending_approval').length;
    
    // Calculate durations
    let totalDuration = 0;
    const completedVisits = visitors.filter(v => v.status === 'completed' && v.entryTime && v.exitTime);
    completedVisits.forEach(v => {
        totalDuration += (new Date(v.exitTime) - new Date(v.entryTime)) / (1000 * 60); // minutes
    });
    
    // Visit types
    const preApproved = visitors.filter(v => v.visitType === 'pre_approved').length;
    const walkin = visitors.filter(v => v.visitType === 'walkin').length;
    const emergency = visitors.filter(v => v.visitType === 'emergency').length;
    
    // Overdue
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
    const overdue = visitors.filter(v => 
        v.status === 'in_progress' && new Date(v.entryTime) < sixHoursAgo
    ).length;
    
    // Department stats
    const deptMap = {};
    visitors.forEach(v => {
        const deptName = v.department?.name || 'Unknown';
        if (!deptMap[deptName]) {
            deptMap[deptName] = { department: deptName, count: 0, active: 0, completed: 0 };
        }
        deptMap[deptName].count++;
        if (v.status === 'in_progress') deptMap[deptName].active++;
        if (v.status === 'completed') deptMap[deptName].completed++;
    });
    
    const topDepartments = Object.values(deptMap)
        .sort((a, b) => b.count - a.count)
        .map(dept => ({
            ...dept,
            percentage: Math.round((dept.count / total) * 100)
        }));
    
    // Peak hour
    const hourlyCounts = Array(24).fill(0);
    visitors.forEach(v => {
        const hour = new Date(v.entryTime).getHours();
        hourlyCounts[hour]++;
    });
    const maxCount = Math.max(...hourlyCounts);
    const peakHour = hourlyCounts.indexOf(maxCount);
    
    return {
        total,
        completed,
        inProgress,
        pendingApproval,
        preApproved,
        walkin,
        emergency,
        overdue,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        avgDuration: completedVisits.length > 0 ? Math.round(totalDuration / completedVisits.length) : 0,
        topDepartments,
        peakHour: {
            hour: peakHour,
            time: `${peakHour}:00 - ${peakHour + 1}:00`,
            count: maxCount
        }
    };
};
// ================== REPORTS & STATISTICS ==================

// 23. Get Daily Report
exports.getDailyReport = async (req, res) => {
    try {
        const { date = new Date().toISOString().split('T')[0] } = req.query;
        
        const startDate = new Date(date);
        startDate.setHours(0, 0, 0, 0);
        const endDate = new Date(date);
        endDate.setHours(23, 59, 59, 999);
        
        const filter = {
            entryTime: { $gte: startDate, $lte: endDate }
        };
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const [visitors, stats] = await Promise.all([
            Visitor.find(filter)
                .populate('department', 'name code')
                .populate('gate', 'gateNumber name')
                .populate('checkInBy', 'name email')
                .sort({ entryTime: -1 }),
            Visitor.aggregate([
                { $match: filter },
                { 
                    $group: {
                        _id: '$status',
                        count: { $sum: 1 }
                    }
                }
            ])
        ]);
        
        const report = {
            date,
            totalVisitors: visitors.length,
            visitors,
            statistics: stats.reduce((acc, stat) => {
                acc[stat._id] = stat.count;
                return acc;
            }, {}),
            generatedAt: new Date()
        };
        
        res.json({
            success: true,
            report
        });
    } catch (error) {
        console.error('Error generating daily report:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to generate daily report',
            details: error.message
        });
    }
};

// 24. Get Visitor Statistics
exports.getVisitorStatistics = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        
        let filter = {};
        
        if (startDate && endDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            filter.entryTime = { $gte: start, $lte: end };
        }
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const stats = await Visitor.aggregate([
            { $match: filter },
            {
                $facet: {
                    statusStats: [
                        { $group: { _id: '$status', count: { $sum: 1 } } }
                    ],
                    departmentStats: [
                        { $group: { _id: '$department', count: { $sum: 1 } } }
                    ],
                    gateStats: [
                        { $group: { _id: '$gate', count: { $sum: 1 } } }
                    ],
                    dailyTrend: [
                        { 
                            $group: {
                                _id: { 
                                    $dateToString: { format: "%Y-%m-%d", date: "$entryTime" } 
                                },
                                count: { $sum: 1 }
                            }
                        },
                        { $sort: { _id: -1 } },
                        { $limit: 7 }
                    ],
                    totals: [
                        { 
                            $group: {
                                _id: null,
                                total: { $sum: 1 },
                                avgDuration: { 
                                    $avg: { 
                                        $subtract: ["$exitTime", "$entryTime"] 
                                    } 
                                }
                            }
                        }
                    ]
                }
            }
        ]);
        
        res.json({
            success: true,
            statistics: stats[0]
        });
    } catch (error) {
        console.error('Error fetching statistics:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch statistics',
            details: error.message
        });
    }
};

// 25. Export Visitors Data
exports.exportVisitorsData = async (req, res) => {
    try {
        const { startDate, endDate, format = 'csv' } = req.query;
        
        let filter = {};
        
        if (startDate && endDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            filter.entryTime = { $gte: start, $lte: end };
        }
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const visitors = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .populate('checkOutBy', 'name email')
            .sort({ entryTime: -1 });
        
        if (format === 'csv') {
            // Generate CSV
            const headers = [
                'Visitor ID',
                'Name',
                'Phone',
                'Citizenship No',
                'Department',
                'Officer to Meet',
                'Entry Time',
                'Exit Time',
                'Status',
                'Gate',
                'Purpose'
            ];
            
            const csvRows = visitors.map(visitor => [
                visitor.visitorId,
                visitor.name,
                visitor.phone,
                visitor.citizenshipNo,
                visitor.department?.name || '',
                visitor.officerToMeet,
                visitor.entryTime ? new Date(visitor.entryTime).toISOString() : '',
                visitor.exitTime ? new Date(visitor.exitTime).toISOString() : '',
                visitor.status,
                visitor.gate?.gateNumber || '',
                visitor.purpose
            ]);
            
            const csvContent = [
                headers.join(','),
                ...csvRows.map(row => row.map(cell => `"${cell}"`).join(','))
            ].join('\n');
            
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=visitors_${Date.now()}.csv`);
            return res.send(csvContent);
        } else {
            // Return JSON
            res.json({
                success: true,
                count: visitors.length,
                visitors
            });
        }
    } catch (error) {
        console.error('Error exporting data:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to export data',
            details: error.message
        });
    }
};

// 26. Send Daily Email Report
exports.sendDailyEmailReport = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        // Get today's statistics
        const visitors = await Visitor.find({
            entryTime: { $gte: today, $lt: tomorrow }
        });
        
        const reportData = {
            totalVisitors: visitors.length,
            inProgress: visitors.filter(v => v.status === 'in_progress').length,
            completed: visitors.filter(v => v.status === 'completed').length,
            preApproved: visitors.filter(v => v.visitType === 'pre_approved').length,
            walkin: visitors.filter(v => v.visitType === 'walkin').length,
            overdue: visitors.filter(v => {
                if (v.status !== 'in_progress') return false;
                const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
                return new Date(v.entryTime) < sixHoursAgo;
            }).length,
            date: today.toLocaleDateString()
        };
        
        // Get admin emails
        const admins = await User.find({ 
            role: { $in: ['admin', 'super_admin'] },
            isActive: true 
        });
        
        const adminEmails = admins.map(admin => admin.email);
        
        // Send email
        const result = await EmailService.sendDailyReport(reportData, adminEmails);
        
        res.json({
            success: true,
            message: 'Daily report email sent',
            reportData,
            emailResult: result
        });
    } catch (error) {
        console.error('Error sending daily report email:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to send daily report email',
            details: error.message
        });
    }
};

// 27. Get Gate Today Stats
exports.getGateTodayStats = async (req, res) => {
    try {
        const { gateId } = req.params;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const visitors = await Visitor.find({
            gate: gateId,
            entryTime: { $gte: today, $lt: tomorrow }
        });
        
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        const stats = {
            total: visitors.length,
            inProgress: visitors.filter(v => v.status === 'in_progress').length,
            completed: visitors.filter(v => v.status === 'completed').length,
            overdue: visitors.filter(v => 
                v.status === 'in_progress' && new Date(v.entryTime) < sixHoursAgo
            ).length,
            preApproved: visitors.filter(v => v.visitType === 'pre_approved').length,
            walkin: visitors.filter(v => v.visitType === 'walkin').length,
            emergency: visitors.filter(v => v.visitType === 'emergency').length
        };
        
        res.json({
            success: true,
            stats
        });
    } catch (error) {
        console.error('Error fetching gate stats:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch gate statistics',
            details: error.message
        });
    }
};

// ================== EMERGENCY VISITOR ROUTES ==================

// 28. Register Emergency Visitor
exports.registerEmergencyVisitor = async (req, res) => {
    try {
        const { name, phone, emergencyReason, emergencyContactPerson, emergencyContactPhone, notes } = req.body;
        
        if (!name || !phone || !emergencyReason) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: name, phone, and emergency reason are required'
            });
        }
        
        // Get user's gate
        const gate = req.user.gate || req.body.gate;
        if (!gate) {
            return res.status(400).json({
                success: false,
                error: 'Gate is required for emergency registration'
            });
        }
        
        // Generate visitor ID for emergency
        const visitorId = `EMG${Date.now()}${Math.floor(Math.random() * 1000)}`;
        
        // Generate QR code
        const qrData = JSON.stringify({
            visitorId,
            name,
            phone,
            emergencyReason,
            entryTime: new Date()
        });
        
        const qrCode = await QRCode.toDataURL(qrData);
        
        const visitor = await Visitor.create({
            visitorId,
            name,
            phone,
            gate: gate._id || gate,
            visitType: 'emergency',
            status: 'in_progress',
            emergencyReason,
            emergencyContactPerson,
            emergencyContactPhone,
            emergencyNotes: notes || '',
            emergencyStatus: 'active',
            checkInBy: req.user.id,
            qrCode,
            purpose: `Emergency: ${emergencyReason}`,
            officerToMeet: 'Emergency Response Team',
            department: req.body.department || null,
            address: 'Not specified - Emergency access',
            citizenshipNo: 'Emergency access - ID not verified'
        });
        
        const populatedVisitor = await Visitor.findById(visitor._id)
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .populate('department', 'name code');
        
        res.status(201).json({
            success: true,
            visitor: populatedVisitor,
            message: 'Emergency visitor registered successfully'
        });
    } catch (error) {
        console.error('Error registering emergency visitor:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to register emergency visitor',
            details: error.message
        });
    }
};

// 29. Update Emergency Status
exports.updateEmergencyStatus = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const { status, notes } = req.body;
        
        if (!status || !['pending', 'active', 'escalated', 'resolved', 'closed', 'under_investigation'].includes(status)) {
            return res.status(400).json({
                success: false,
                error: 'Valid emergency status is required'
            });
        }
        
        const visitor = await Visitor.findOne({ visitorId });
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }
        
        if (visitor.visitType !== 'emergency') {
            return res.status(400).json({
                success: false,
                error: 'Only emergency visitors can have emergency status updates'
            });
        }
        
        visitor.emergencyStatus = status;
        visitor.emergencyStatusUpdatedAt = new Date();
        visitor.emergencyStatusUpdatedBy = req.user.id;
        
        if (notes) {
            visitor.emergencyNotes = notes;
        }
        
        await visitor.save();
        
        const updatedVisitor = await Visitor.findById(visitor._id)
            .populate('gate', 'gateNumber name')
            .populate('emergencyStatusUpdatedBy', 'name email')
            .populate('checkInBy', 'name email');
        
        res.json({
            success: true,
            visitor: updatedVisitor,
            message: `Emergency status updated to ${status}`
        });
    } catch (error) {
        console.error('Error updating emergency status:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to update emergency status',
            details: error.message
        });
    }
};

// 30. Get Active Emergencies
exports.getActiveEmergencies = async (req, res) => {
    try {
        const activeEmergencies = await Visitor.find({
            visitType: 'emergency',
            emergencyStatus: { $in: ['pending', 'active', 'escalated', 'under_investigation'] }
        })
        .populate('gate', 'gateNumber name')
        .populate('checkInBy', 'name email')
        .populate('emergencyStatusUpdatedBy', 'name email')
        .sort({ emergencyStatusUpdatedAt: -1 })
        .limit(50);
        
        res.json({
            success: true,
            count: activeEmergencies.length,
            activeEmergencies
        });
    } catch (error) {
        console.error('Error fetching active emergencies:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch active emergencies',
            details: error.message
        });
    }
};

// ================== DASHBOARD STATISTICS ==================

// 31. Get Dashboard Statistics
exports.getDashboardStats = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        
        let filter = { entryTime: { $gte: today, $lt: tomorrow } };
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const visitors = await Visitor.find(filter);
        
        const stats = {
            total: visitors.length,
            inProgress: visitors.filter(v => v.status === 'in_progress').length,
            completed: visitors.filter(v => v.status === 'completed').length,
            overdue: visitors.filter(v => 
                v.status === 'in_progress' && new Date(v.entryTime) < sixHoursAgo
            ).length,
            preApproved: visitors.filter(v => v.visitType === 'pre_approved').length,
            walkin: visitors.filter(v => v.visitType === 'walkin').length,
            emergency: visitors.filter(v => v.visitType === 'emergency').length,
            pendingApproval: visitors.filter(v => v.status === 'pending_approval').length
        };
        
        // Get active emergencies count
        const activeEmergencies = await Visitor.countDocuments({
            visitType: 'emergency',
            emergencyStatus: { $in: ['pending', 'active', 'escalated', 'under_investigation'] },
            entryTime: { $gte: today, $lt: tomorrow }
        });
        
        stats.activeEmergencies = activeEmergencies;
        
        res.json({
            success: true,
            stats
        });
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch dashboard statistics',
            details: error.message
        });
    }
};

// ================== ROUTING HISTORY ==================

// 32. Add Routing History
exports.addRoutingHistory = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const { departmentId, notes } = req.body;
        
        if (!departmentId) {
            return res.status(400).json({
                success: false,
                error: 'Department ID is required'
            });
        }
        
        const visitor = await Visitor.findOne({ visitorId });
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }
        
        if (visitor.status !== 'in_progress') {
            return res.status(400).json({
                success: false,
                error: 'Only visitors in progress can be routed'
            });
        }
        
        // Add to routing history
        const routingEntry = {
            department: departmentId,
            entryTime: new Date(),
            routedBy: req.user.id,
            notes: notes || ''
        };
        
        if (!visitor.routingHistory) {
            visitor.routingHistory = [routingEntry];
        } else {
            // Complete previous routing if any
            visitor.routingHistory.forEach(route => {
                if (!route.exitTime) {
                    route.exitTime = new Date();
                    route.serviceCompleted = true;
                }
            });
            visitor.routingHistory.push(routingEntry);
        }
        
        // Update current department
        visitor.department = departmentId;
        
        await visitor.save();
        
        const updatedVisitor = await Visitor.findById(visitor._id)
            .populate('department', 'name code')
            .populate('routingHistory.department', 'name code')
            .populate('routingHistory.routedBy', 'name email');
        
        res.json({
            success: true,
            visitor: updatedVisitor,
            message: 'Visitor routed to new department'
        });
    } catch (error) {
        console.error('Error adding routing history:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to add routing history',
            details: error.message
        });
    }
};

// 33. Complete Current Route
exports.completeCurrentRoute = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const { notes } = req.body;
        
        const visitor = await Visitor.findOne({ visitorId });
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }
        
        if (!visitor.routingHistory || visitor.routingHistory.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No routing history found'
            });
        }
        
        // Find active route
        const activeRoute = visitor.routingHistory.find(route => !route.exitTime);
        
        if (!activeRoute) {
            return res.status(400).json({
                success: false,
                error: 'No active route found'
            });
        }
        
        activeRoute.exitTime = new Date();
        activeRoute.serviceCompleted = true;
        if (notes) activeRoute.notes = notes;
        
        await visitor.save();
        
        const updatedVisitor = await Visitor.findById(visitor._id)
            .populate('department', 'name code')
            .populate('routingHistory.department', 'name code');
        
        res.json({
            success: true,
            visitor: updatedVisitor,
            message: 'Current route completed'
        });
    } catch (error) {
        console.error('Error completing route:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to complete route',
            details: error.message
        });
    }
};
// Update the searchVisitors function to be more precise
exports.searchVisitors = async (req, res) => {
    try {
        const { query, exactMatch = false } = req.query;
        
        if (!query || query.trim().length < 3) {
            return res.status(400).json({
                success: false,
                error: 'Search query must be at least 3 characters'
            });
        }
        
        const searchQuery = query.trim();
        
        // Build search conditions for precise matching
        let searchConditions = [];
        
        // Exact match search (for Visitor ID, Phone, Citizenship No)
        if (exactMatch || searchQuery.length >= 6) {
            searchConditions.push(
                { visitorId: searchQuery },
                { phone: searchQuery },
                { citizenshipNo: searchQuery }
            );
        }
        
        // Partial match for names (case-insensitive, whole word matching)
        const nameWords = searchQuery.split(' ').filter(word => word.length > 1);
        if (nameWords.length > 0) {
            // Match any of the name words
            const nameConditions = nameWords.map(word => ({
                name: { $regex: `\\b${word}\\b`, $options: 'i' }
            }));
            searchConditions.push(...nameConditions);
        }
        
        // If no conditions created, use generic search
        if (searchConditions.length === 0) {
            searchConditions.push(
                { visitorId: { $regex: searchQuery, $options: 'i' } },
                { name: { $regex: searchQuery, $options: 'i' } },
                { phone: { $regex: searchQuery, $options: 'i' } }
            );
        }
        
        // Create the final filter
        let filter = {
            $or: searchConditions
        };
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id;
        }
        
        const visitors = await Visitor.find(filter)
            .populate('department', 'name')
            .populate('gate', 'gateNumber')
            .sort({ entryTime: -1 })
            .limit(20);
        
        // Calculate match scores for relevance sorting
        const scoredVisitors = visitors.map(visitor => {
            let score = 0;
            
            // Exact matches get highest score
            if (visitor.visitorId === searchQuery) score += 100;
            if (visitor.phone === searchQuery) score += 90;
            if (visitor.citizenshipNo === searchQuery) score += 80;
            
            // Name matching
            const visitorName = visitor.name.toLowerCase();
            const searchName = searchQuery.toLowerCase();
            
            if (visitorName === searchName) {
                score += 70;
            } else if (visitorName.includes(searchName)) {
                score += 50;
            } else if (searchName.includes(visitorName)) {
                score += 30;
            } else {
                // Check for word-by-word matching
                const searchWords = searchName.split(' ');
                const visitorWords = visitorName.split(' ');
                
                const matchingWords = searchWords.filter(word => 
                    visitorWords.some(vWord => vWord.includes(word) || word.includes(vWord))
                );
                
                if (matchingWords.length > 0) {
                    score += (matchingWords.length / searchWords.length) * 40;
                }
            }
            
            // Recent visitors get bonus
            const daysOld = (new Date() - new Date(visitor.entryTime)) / (1000 * 60 * 60 * 24);
            if (daysOld < 1) score += 10; // Today
            else if (daysOld < 7) score += 5; // This week
            
            return {
                ...visitor.toObject(),
                matchScore: score
            };
        });
        
        // Sort by match score
        scoredVisitors.sort((a, b) => b.matchScore - a.matchScore);
        
        // Filter out very low scores (less than 20)
        const relevantVisitors = scoredVisitors.filter(v => v.matchScore >= 20);
        
        res.json({
            success: true,
            query: searchQuery,
            visitors: relevantVisitors,
            totalFound: relevantVisitors.length,
            hasExactMatch: relevantVisitors.some(v => 
                v.visitorId === searchQuery || 
                v.phone === searchQuery || 
                v.citizenshipNo === searchQuery
            )
        });
    } catch (error) {
        console.error('Error searching visitors:', error);
        res.status(500).json({ 
            success: false,
            error: 'Search failed' 
        });
    }
};

// New function: Quick search for check-in/out
exports.quickSearch = async (req, res) => {
    try {
        const { query } = req.query;
        
        if (!query || query.trim().length < 3) {
            return res.status(400).json({
                success: false,
                error: 'Search query must be at least 3 characters'
            });
        }
        
        const searchQuery = query.trim();
        
        // Only search for active visitors (not checked out)
        const filter = {
            $and: [
                {
                    $or: [
                        { visitorId: searchQuery },
                        { phone: searchQuery },
                        { name: { $regex: `^${searchQuery}`, $options: 'i' } }
                    ]
                },
                { status: 'in_progress' }
            ]
        };
        
        const visitor = await Visitor.findOne(filter)
            .populate('department', 'name')
            .populate('gate', 'gateNumber');
        
        if (!visitor) {
            return res.json({
                success: true,
                found: false,
                message: 'No active visitor found with matching criteria'
            });
        }
        
        res.json({
            success: true,
            found: true,
            visitor,
            message: 'Visitor found'
        });
    } catch (error) {
        console.error('Error in quick search:', error);
        res.status(500).json({ 
            success: false,
            error: 'Search failed' 
        });
    }
};
// 34. Get Visitor Report by Type
// 34. Get Visitor Report by Type (Fixed Version)
exports.getVisitorReport = async (req, res) => {
    try {
        const { startDate, endDate, reportType = 'daily', department, gate } = req.query;
        
        if (!startDate || !endDate) {
            return res.status(400).json({
                success: false,
                error: 'Start date and end date are required'
            });
        }
        
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        
        let filter = {
            entryTime: { $gte: start, $lte: end }
        };
        
        // Add optional filters
        if (department) filter.department = department;
        if (gate) filter.gate = gate;
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const visitors = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .populate('checkOutBy', 'name email')
            .sort({ entryTime: -1 });
        
        // Process based on report type
        let report;
        
        switch (reportType) {
            case 'daily':
                // Group by day
                const dailyStats = {};
                visitors.forEach(visitor => {
                    const date = visitor.entryTime.toISOString().split('T')[0];
                    if (!dailyStats[date]) {
                        dailyStats[date] = {
                            date,
                            total: 0,
                            inProgress: 0,
                            completed: 0,
                            preApproved: 0,
                            walkin: 0,
                            emergency: 0,
                            visitors: []
                        };
                    }
                    dailyStats[date].total++;
                    dailyStats[date].visitors.push({
                        visitorId: visitor.visitorId,
                        name: visitor.name,
                        department: visitor.department?.name,
                        status: visitor.status,
                        visitType: visitor.visitType
                    });
                    
                    if (visitor.status === 'in_progress') dailyStats[date].inProgress++;
                    if (visitor.status === 'completed') dailyStats[date].completed++;
                    if (visitor.visitType === 'pre_approved') dailyStats[date].preApproved++;
                    if (visitor.visitType === 'walkin') dailyStats[date].walkin++;
                    if (visitor.visitType === 'emergency') dailyStats[date].emergency++;
                });
                
                report = {
                    reportType: 'daily',
                    startDate: startDate,
                    endDate: endDate,
                    totalVisitors: visitors.length,
                    dailyStats: Object.values(dailyStats).sort((a, b) => new Date(b.date) - new Date(a.date)),
                    generatedAt: new Date(),
                    generatedBy: req.user.name
                };
                break;
                
            case 'department':
                // Group by department
                const departmentStats = {};
                visitors.forEach(visitor => {
                    const deptName = visitor.department?.name || 'Unknown';
                    if (!departmentStats[deptName]) {
                        departmentStats[deptName] = {
                            department: deptName,
                            total: 0,
                            inProgress: 0,
                            completed: 0,
                            avgDuration: 0,
                            durations: []
                        };
                    }
                    departmentStats[deptName].total++;
                    
                    // Calculate duration if visitor has checked out
                    if (visitor.exitTime && visitor.entryTime) {
                        const duration = (new Date(visitor.exitTime) - new Date(visitor.entryTime)) / (1000 * 60 * 60); // hours
                        departmentStats[deptName].durations.push(duration);
                    }
                    
                    if (visitor.status === 'in_progress') departmentStats[deptName].inProgress++;
                    if (visitor.status === 'completed') departmentStats[deptName].completed++;
                });
                
                // Calculate average duration
                Object.keys(departmentStats).forEach(dept => {
                    const stats = departmentStats[dept];
                    if (stats.durations.length > 0) {
                        stats.avgDuration = stats.durations.reduce((a, b) => a + b, 0) / stats.durations.length;
                    }
                    delete stats.durations;
                });
                
                report = {
                    reportType: 'department',
                    startDate: startDate,
                    endDate: endDate,
                    totalVisitors: visitors.length,
                    departmentStats: Object.values(departmentStats).sort((a, b) => b.total - a.total),
                    generatedAt: new Date(),
                    generatedBy: req.user.name
                };
                break;
                
            case 'gate':
                // Group by gate
                const gateStats = {};
                visitors.forEach(visitor => {
                    const gateName = visitor.gate?.gateNumber || 'Unknown';
                    if (!gateStats[gateName]) {
                        gateStats[gateName] = {
                            gate: gateName,
                            total: 0,
                            inProgress: 0,
                            completed: 0,
                            overdue: 0
                        };
                    }
                    gateStats[gateName].total++;
                    
                    if (visitor.status === 'in_progress') {
                        gateStats[gateName].inProgress++;
                        // Check if overdue
                        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
                        if (new Date(visitor.entryTime) < sixHoursAgo) {
                            gateStats[gateName].overdue++;
                        }
                    }
                    if (visitor.status === 'completed') gateStats[gateName].completed++;
                });
                
                report = {
                    reportType: 'gate',
                    startDate: startDate,
                    endDate: endDate,
                    totalVisitors: visitors.length,
                    gateStats: Object.values(gateStats).sort((a, b) => b.total - a.total),
                    generatedAt: new Date(),
                    generatedBy: req.user.name
                };
                break;
                
            case 'status':
                // Group by status
                const statusStats = {};
                visitors.forEach(visitor => {
                    const status = visitor.status;
                    if (!statusStats[status]) {
                        statusStats[status] = {
                            status: status,
                            count: 0,
                            visitors: []
                        };
                    }
                    statusStats[status].count++;
                    statusStats[status].visitors.push({
                        visitorId: visitor.visitorId,
                        name: visitor.name,
                        entryTime: visitor.entryTime,
                        department: visitor.department?.name
                    });
                });
                
                report = {
                    reportType: 'status',
                    startDate: startDate,
                    endDate: endDate,
                    totalVisitors: visitors.length,
                    statusStats: Object.values(statusStats),
                    generatedAt: new Date(),
                    generatedBy: req.user.name
                };
                break;
                
            default:
                // Default detailed report
                report = {
                    reportType: 'detailed',
                    startDate: startDate,
                    endDate: endDate,
                    totalVisitors: visitors.length,
                    summary: {
                        inProgress: visitors.filter(v => v.status === 'in_progress').length,
                        completed: visitors.filter(v => v.status === 'completed').length,
                        preApproved: visitors.filter(v => v.visitType === 'pre_approved').length,
                        walkin: visitors.filter(v => v.visitType === 'walkin').length,
                        emergency: visitors.filter(v => v.visitType === 'emergency').length
                    },
                    visitors: visitors.map(v => ({
                        visitorId: v.visitorId,
                        name: v.name,
                        phone: v.phone,
                        department: v.department?.name,
                        gate: v.gate?.gateNumber,
                        status: v.status,
                        visitType: v.visitType,
                        entryTime: v.entryTime,
                        exitTime: v.exitTime,
                        duration: v.exitTime ? 
                            ((new Date(v.exitTime) - new Date(v.entryTime)) / (1000 * 60 * 60)).toFixed(2) + ' hours' : 
                            'Still in progress'
                    })),
                    generatedAt: new Date(),
                    generatedBy: req.user.name
                };
        }
        
        // Disable cache for this response
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        res.set('Pragma', 'no-cache');
        res.set('Expires', '0');
        
        res.json({
            success: true,
            report
        });
    } catch (error) {
        console.error('Error generating report:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to generate report',
            details: error.message
        });
    }
};
// Get Overdue Visitors
exports.getOverdueVisitors = async (req, res) => {
    try {
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        
        let filter = {
            status: 'in_progress',
            entryTime: { $lt: sixHoursAgo }
        };
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const overdueVisitors = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .sort({ entryTime: 1 })
            .limit(50);
        
        res.json({
            success: true,
            count: overdueVisitors.length,
            overdueVisitors
        });
    } catch (error) {
        console.error('Error fetching overdue visitors:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch overdue visitors',
            details: error.message
        });
    }
};

// Get Dashboard Statistics
exports.getDashboardStats = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        
        let filter = { entryTime: { $gte: today, $lt: tomorrow } };
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const visitors = await Visitor.find(filter);
        
        const stats = {
            total: visitors.length,
            inProgress: visitors.filter(v => v.status === 'in_progress').length,
            completed: visitors.filter(v => v.status === 'completed').length,
            overdue: visitors.filter(v => 
                v.status === 'in_progress' && new Date(v.entryTime) < sixHoursAgo
            ).length,
            preApproved: visitors.filter(v => v.visitType === 'pre_approved').length,
            walkin: visitors.filter(v => v.visitType === 'walkin').length,
            emergency: visitors.filter(v => v.visitType === 'emergency').length,
            pendingApproval: visitors.filter(v => v.status === 'pending_approval').length
        };
        
        // Get active emergencies count
        const activeEmergencies = await Visitor.countDocuments({
            visitType: 'emergency',
            emergencyStatus: { $in: ['pending', 'active', 'escalated', 'under_investigation'] },
            entryTime: { $gte: today, $lt: tomorrow }
        });
        
        stats.activeEmergencies = activeEmergencies;
        
        res.json({
            success: true,
            stats
        });
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch dashboard statistics' 
        });
    }
};

// Get Gate Today Stats
exports.getGateTodayStats = async (req, res) => {
    try {
        const { gateId } = req.params;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const visitors = await Visitor.find({
            gate: gateId,
            entryTime: { $gte: today, $lt: tomorrow }
        });
        
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        const stats = {
            total: visitors.length,
            inProgress: visitors.filter(v => v.status === 'in_progress').length,
            completed: visitors.filter(v => v.status === 'completed').length,
            overdue: visitors.filter(v => 
                v.status === 'in_progress' && new Date(v.entryTime) < sixHoursAgo
            ).length,
            preApproved: visitors.filter(v => v.visitType === 'pre_approved').length,
            walkin: visitors.filter(v => v.visitType === 'walkin').length,
            emergency: visitors.filter(v => v.visitType === 'emergency').length
        };
        
        res.json({
            success: true,
            stats
        });
    } catch (error) {
        console.error('Error fetching gate stats:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch gate statistics' 
        });
    }
};
// Get Overdue Visitors
exports.getOverdueVisitors = async (req, res) => {
    try {
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        
        let filter = {
            status: 'in_progress',
            entryTime: { $lt: sixHoursAgo }
        };
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const overdueVisitors = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .sort({ entryTime: 1 })
            .limit(50);
        
        res.json({
            success: true,
            count: overdueVisitors.length,
            overdueVisitors
        });
    } catch (error) {
        console.error('Error fetching overdue visitors:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch overdue visitors',
            details: error.message
        });
    }
};

// Get Dashboard Statistics
exports.getDashboardStats = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        
        let filter = { entryTime: { $gte: today, $lt: tomorrow } };
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const visitors = await Visitor.find(filter);
        
        const stats = {
            total: visitors.length,
            inProgress: visitors.filter(v => v.status === 'in_progress').length,
            completed: visitors.filter(v => v.status === 'completed').length,
            overdue: visitors.filter(v => 
                v.status === 'in_progress' && new Date(v.entryTime) < sixHoursAgo
            ).length,
            preApproved: visitors.filter(v => v.visitType === 'pre_approved').length,
            walkin: visitors.filter(v => v.visitType === 'walkin').length,
            emergency: visitors.filter(v => v.visitType === 'emergency').length,
            pendingApproval: visitors.filter(v => v.status === 'pending_approval').length
        };
        
        // Get active emergencies count
        const activeEmergencies = await Visitor.countDocuments({
            visitType: 'emergency',
            emergencyStatus: { $in: ['pending', 'active', 'escalated', 'under_investigation'] },
            entryTime: { $gte: today, $lt: tomorrow }
        });
        
        stats.activeEmergencies = activeEmergencies;
        
        res.json({
            success: true,
            stats
        });
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch dashboard statistics' 
        });
    }
};

// Get Gate Today Stats
exports.getGateTodayStats = async (req, res) => {
    try {
        const { gateId } = req.params;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const visitors = await Visitor.find({
            gate: gateId,
            entryTime: { $gte: today, $lt: tomorrow }
        });
        
        const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
        const stats = {
            total: visitors.length,
            inProgress: visitors.filter(v => v.status === 'in_progress').length,
            completed: visitors.filter(v => v.status === 'completed').length,
            overdue: visitors.filter(v => 
                v.status === 'in_progress' && new Date(v.entryTime) < sixHoursAgo
            ).length,
            preApproved: visitors.filter(v => v.visitType === 'pre_approved').length,
            walkin: visitors.filter(v => v.visitType === 'walkin').length,
            emergency: visitors.filter(v => v.visitType === 'emergency').length
        };
        
        res.json({
            success: true,
            stats
        });
    } catch (error) {
        console.error('Error fetching gate stats:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch gate statistics' 
        });
    }
};

// Get Visitor Report by Type
exports.getVisitorReport = async (req, res) => {
    try {
        const { startDate, endDate, reportType = 'daily', department, gate } = req.query;
        
        if (!startDate || !endDate) {
            return res.status(400).json({
                success: false,
                error: 'Start date and end date are required'
            });
        }
        
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        
        let filter = {
            entryTime: { $gte: start, $lte: end }
        };
        
        // Add optional filters
        if (department) filter.department = department;
        if (gate) filter.gate = gate;
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const visitors = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .populate('checkOutBy', 'name email')
            .sort({ entryTime: -1 });
        
        // Process based on report type
        let report = {
            reportType: reportType,
            startDate: startDate,
            endDate: endDate,
            totalVisitors: visitors.length,
            generatedAt: new Date(),
            generatedBy: req.user.name
        };
        
        res.json({
            success: true,
            report
        });
    } catch (error) {
        console.error('Error generating report:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to generate report',
            details: error.message
        });
    }
};
// Get Visitor Report by Type
exports.getVisitorReport = async (req, res) => {
    try {
        const { startDate, endDate, reportType = 'daily', department, gate } = req.query;
        
        if (!startDate || !endDate) {
            return res.status(400).json({
                success: false,
                error: 'Start date and end date are required'
            });
        }
        
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        
        let filter = {
            entryTime: { $gte: start, $lte: end }
        };
        
        // Add optional filters
        if (department) filter.department = department;
        if (gate) filter.gate = gate;
        
        // Role-based filtering
        if (req.user.role === 'gate_operator' && req.user.gate) {
            filter.gate = req.user.gate._id || req.user.gate;
        } else if (req.user.role === 'department_officer' && req.user.department) {
            filter.department = req.user.department._id || req.user.department;
        }
        
        const visitors = await Visitor.find(filter)
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name')
            .populate('checkInBy', 'name email')
            .populate('checkOutBy', 'name email')
            .sort({ entryTime: -1 });
        
        // Process based on report type
        let report = {
            reportType: reportType,
            startDate: startDate,
            endDate: endDate,
            totalVisitors: visitors.length,
            generatedAt: new Date(),
            generatedBy: req.user.name
        };
        
        res.json({
            success: true,
            report
        });
    } catch (error) {
        console.error('Error generating report:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to generate report',
            details: error.message
        });
    }
};
// Log all exported functions
console.log('Visitor Controller Exports:', Object.keys(exports));