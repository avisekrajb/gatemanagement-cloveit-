const Visitor = require('../models/Visitor');

// Emergency status management controller
exports.updateEmergencyStatus = async (req, res) => {
    try {
        const { visitorId } = req.params;
        const { status, notes } = req.body;
        const updatingUser = req.user;

        if (!status) {
            return res.status(400).json({
                success: false,
                error: 'Status is required'
            });
        }

        // Find the emergency visitor
        const visitor = await Visitor.findOne({
            $or: [
                { visitorId: visitorId },
                { _id: visitorId }
            ],
            $or: [
                { visitType: 'emergency' },
                { status: 'emergency' }
            ]
        });

        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Emergency visitor not found'
            });
        }

        // Validate status
        const validStatuses = ['pending', 'active', 'escalated', 'resolved', 'closed', 'under_investigation'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
            });
        }

        // Update visitor
        visitor.emergencyStatus = status;
        visitor.emergencyStatusUpdatedAt = new Date();
        visitor.emergencyStatusUpdatedBy = updatingUser._id;

        // Add notes
        if (notes) {
            const statusNote = `[STATUS: ${status.toUpperCase()}] ${new Date().toLocaleString()} - ${updatingUser.name}: ${notes}`;
            visitor.emergencyNotes = visitor.emergencyNotes ? 
                `${visitor.emergencyNotes}\n${statusNote}` : statusNote;
        }

        // If resolved, also update main status and set exit time
        if (status === 'resolved') {
            visitor.status = 'completed';
            if (!visitor.exitTime) {
                visitor.exitTime = new Date();
                visitor.checkOutBy = updatingUser._id;
            }
        }

        await visitor.save();

        // Get populated response
        const updatedVisitor = await Visitor.findById(visitor._id)
            .populate('gate', 'gateNumber name')
            .populate('emergencyStatusUpdatedBy', 'name email role');

        res.json({
            success: true,
            message: `Emergency status updated to ${status}`,
            emergency: {
                visitorId: updatedVisitor.visitorId,
                name: updatedVisitor.name,
                currentStatus: updatedVisitor.emergencyStatus,
                previousStatus: visitor.emergencyStatus,
                updatedBy: updatedVisitor.emergencyStatusUpdatedBy,
                updatedAt: updatedVisitor.emergencyStatusUpdatedAt,
                gate: updatedVisitor.gate,
                notes: updatedVisitor.emergencyNotes
            }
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

exports.getEmergencyStatusHistory = async (req, res) => {
    try {
        const { visitorId } = req.params;

        const visitor = await Visitor.findOne({
            $or: [
                { visitorId: visitorId },
                { _id: visitorId }
            ]
        }).select('emergencyNotes');

        if (!visitor) {
            return res.status(404).json({
                success: false,
                error: 'Visitor not found'
            });
        }

        // Parse status history from notes
        const statusHistory = [];
        if (visitor.emergencyNotes) {
            const noteLines = visitor.emergencyNotes.split('\n');
            noteLines.forEach(line => {
                if (line.includes('[STATUS:')) {
                    const match = line.match(/\[STATUS:(\w+)\]\s+(.+?)\s+-\s+(.+?):\s+(.+)/);
                    if (match) {
                        statusHistory.push({
                            status: match[1],
                            timestamp: match[2],
                            performedBy: match[3],
                            notes: match[4]
                        });
                    }
                }
            });
        }

        res.json({
            success: true,
            history: statusHistory.reverse() // Show latest first
        });
    } catch (error) {
        console.error('Error fetching status history:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch status history'
        });
    }
};

exports.getActiveEmergencies = async (req, res) => {
    try {
        const user = req.user;

        let query = {
            $or: [
                { visitType: 'emergency' },
                { status: 'emergency' }
            ],
            emergencyStatus: { $nin: ['resolved', 'closed'] }
        };

        // Filter based on user role
        if (user.role === 'gate_operator') {
            if (user.gate) {
                query.gate = user.gate;
            }
        } else if (user.role === 'department_officer') {
            // Department officers don't see emergencies by default
            return res.json({
                success: true,
                emergencies: [],
                message: 'Emergency information restricted to security personnel'
            });
        }

        const emergencies = await Visitor.find(query)
            .populate('gate', 'gateNumber name location')
            .populate('checkInBy', 'name role')
            .populate('emergencyStatusUpdatedBy', 'name role')
            .sort({ emergencyStatusUpdatedAt: -1, createdAt: -1 })
            .limit(50);

        const formattedEmergencies = emergencies.map(emergency => ({
            id: emergency._id,
            visitorId: emergency.visitorId,
            name: emergency.name,
            gate: emergency.gate,
            status: emergency.emergencyStatus || 'active',
            updatedAt: emergency.emergencyStatusUpdatedAt,
            reason: emergency.emergencyReason,
            duration: Math.floor((new Date() - new Date(emergency.entryTime)) / 60000) // minutes
        }));

        res.json({
            success: true,
            count: formattedEmergencies.length,
            emergencies: formattedEmergencies
        });
    } catch (error) {
        console.error('Error fetching active emergencies:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch active emergencies'
        });
    }
};

exports.getEmergencyDashboard = async (req, res) => {
    try {
        // Get emergency statistics
        const emergencies = await Visitor.find({
            $or: [
                { visitType: 'emergency' },
                { status: 'emergency' }
            ],
            createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
        });

        // Calculate statistics
        const stats = {
            totalEmergencies: emergencies.length,
            activeEmergencies: emergencies.filter(e => 
                !e.emergencyStatus || 
                !['resolved', 'closed'].includes(e.emergencyStatus)
            ).length,
            byStatus: {},
            byType: {},
            averageDuration: 0,
            resolutionRate: 0
        };

        // Count by status
        emergencies.forEach(emergency => {
            const status = emergency.emergencyStatus || 'active';
            stats.byStatus[status] = (stats.byStatus[status] || 0) + 1;
            
            // Count by emergency type (extract from reason)
            const reason = emergency.emergencyReason || 'Unknown';
            const type = reason.toLowerCase().includes('medical') ? 'medical' :
                        reason.toLowerCase().includes('government') ? 'government' :
                        reason.toLowerCase().includes('security') ? 'security' :
                        reason.toLowerCase().includes('system') ? 'system' : 'other';
            stats.byType[type] = (stats.byType[type] || 0) + 1;
        });

        // Calculate average duration for resolved emergencies
        const resolvedEmergencies = emergencies.filter(e => 
            e.exitTime && e.entryTime && 
            (e.emergencyStatus === 'resolved' || e.emergencyStatus === 'closed')
        );
        
        if (resolvedEmergencies.length > 0) {
            const totalDuration = resolvedEmergencies.reduce((sum, e) => {
                return sum + (new Date(e.exitTime) - new Date(e.entryTime));
            }, 0);
            stats.averageDuration = Math.floor(totalDuration / resolvedEmergencies.length / 60000); // minutes
        }

        // Calculate resolution rate
        const totalResolved = emergencies.filter(e => 
            e.emergencyStatus === 'resolved' || e.emergencyStatus === 'closed'
        ).length;
        stats.resolutionRate = emergencies.length > 0 ? 
            Math.round((totalResolved / emergencies.length) * 100) : 0;

        res.json({
            success: true,
            stats,
            timeframe: 'Last 30 days'
        });
    } catch (error) {
        console.error('Error fetching emergency dashboard:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch emergency dashboard'
        });
    }
};