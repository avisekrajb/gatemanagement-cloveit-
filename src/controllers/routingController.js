const Visitor = require('../models/Visitor');
const Department = require('../models/Department');

// Route visitor to another department
exports.routeVisitor = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const { targetDepartmentId, reason } = req.body;
        
        const visitor = await Visitor.findOne({ visitorId });
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }

        const targetDepartment = await Department.findById(targetDepartmentId);
        if (!targetDepartment) {
            return res.status(404).json({
                success: false,
                error: 'Target department not found'
            });
        }

        // Add to routing history
        if (!visitor.routingHistory) {
            visitor.routingHistory = [];
        }
        
        visitor.routingHistory.push({
            department: targetDepartment._id,
            entryTime: new Date(),
            reason: reason,
            routedBy: req.user.id
        });

        // Update current department
        visitor.department = targetDepartment._id;
        visitor.officerToMeet = 'To be assigned';
        
        await visitor.save();

        res.json({
            success: true,
            visitor,
            message: `Visitor routed to ${targetDepartment.name}`
        });
    } catch (error) {
        console.error('Error routing visitor:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to route visitor'
        });
    }
};

// Complete service at current department
exports.completeService = async (req, res) => {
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

        // Update last routing history entry
        if (visitor.routingHistory && visitor.routingHistory.length > 0) {
            const lastEntry = visitor.routingHistory[visitor.routingHistory.length - 1];
            lastEntry.exitTime = new Date();
            lastEntry.serviceCompleted = true;
            lastEntry.notes = notes;
        }

        await visitor.save();

        res.json({
            success: true,
            visitor,
            message: 'Service marked as completed'
        });
    } catch (error) {
        console.error('Error completing service:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to complete service'
        });
    }
};

// Get visitor routing history
exports.getRoutingHistory = async (req, res) => {
    try {
        const { visitorId } = req.params;
        
        const visitor = await Visitor.findOne({ visitorId })
            .populate('routingHistory.department', 'name code')
            .populate('routingHistory.routedBy', 'name');
        
        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }

        res.json({
            success: true,
            routingHistory: visitor.routingHistory || []
        });
    } catch (error) {
        console.error('Error fetching routing history:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch routing history'
        });
    }
};