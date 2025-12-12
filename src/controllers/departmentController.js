const Department = require('../models/Department');
const Visitor = require('../models/Visitor');

// Get department dashboard
exports.getDashboard = async (req, res) => {
    try {
        const departmentId = req.user.department;
        
        const [
            upcomingAppointments,
            waitingVisitors,
            currentVisitors,
            pendingApprovals
        ] = await Promise.all([
            // Upcoming appointments (pre-approved)
            Visitor.find({
                department: departmentId,
                visitType: 'pre_approved',
                status: 'pre_approved',
                visitDate: { $gte: new Date() }
            }).populate('gate', 'name'),
            
            // Visitors waiting (checked in but not yet met)
            Visitor.find({
                department: departmentId,
                status: 'in_progress',
                entryTime: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
            }).populate('gate', 'name'),
            
            // Visitors currently with staff
            Visitor.find({
                department: departmentId,
                status: 'in_progress',
                entryTime: { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) }
            }),
            
            // Pending approvals
            Visitor.find({
                department: departmentId,
                status: 'pending_approval'
            })
        ]);
        
        res.json({
            success: true,
            dashboard: {
                upcomingAppointments,
                waitingVisitors,
                currentVisitors,
                pendingApprovals
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get department statistics
exports.getStatistics = async (req, res) => {
    try {
        const departmentId = req.user.department;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const stats = await Visitor.aggregate([
            {
                $match: {
                    department: departmentId,
                    visitDate: { $gte: today }
                }
            },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);
        
        res.json({
            success: true,
            stats
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};