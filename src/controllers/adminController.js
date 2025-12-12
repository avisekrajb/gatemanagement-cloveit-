const User = require('../models/User');
const Visitor = require('../models/Visitor');
const Department = require('../models/Department');
const Gate = require('../models/Gate');

// Get all users (with role-based filtering)
exports.getAllUsers = async (req, res) => {
    try {
        let filter = {};
        
        // Role-based filtering
        if (req.user.role === 'admin') {
            // Admin can see all except super_admin
            filter.role = { $ne: 'super_admin' };
        } else if (req.user.role === 'super_admin') {
            // Super admin can see all
        } else {
            return res.status(403).json({ error: 'Access denied' });
        }
        
        const users = await User.find(filter)
            .select('-password')
            .populate('department', 'name')
            .populate('gate', 'gateNumber name')
            .populate('createdBy', 'name');
        
        res.json({
            success: true,
            count: users.length,
            users
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Update user status (activate/deactivate)
exports.updateUserStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { isActive } = req.body;
        
        const user = await User.findById(userId);
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Check permissions
        if (req.user.role === 'admin') {
            // Admin cannot modify other admins
            if (user.role === 'admin' || user.role === 'super_admin') {
                return res.status(403).json({ error: 'Cannot modify admin users' });
            }
        }
        
        user.isActive = isActive;
        await user.save();
        
        res.json({
            success: true,
            message: `User ${isActive ? 'activated' : 'deactivated'} successfully`
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Delete user (Super Admin only)
exports.deleteUser = async (req, res) => {
    try {
        if (req.user.role !== 'super_admin') {
            return res.status(403).json({ error: 'Only Super Admin can delete users' });
        }
        
        const { userId } = req.params;
        
        await User.findByIdAndDelete(userId);
        
        res.json({
            success: true,
            message: 'User deleted successfully'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get system statistics
exports.getSystemStats = async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
            return res.status(403).json({ error: 'Access denied' });
        }
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const [
            totalVisitors,
            todayVisitors,
            activeVisitors,
            totalUsers,
            totalDepartments,
            totalGates
        ] = await Promise.all([
            Visitor.countDocuments(),
            Visitor.countDocuments({ visitDate: { $gte: today } }),
            Visitor.countDocuments({ status: 'in_progress' }),
            User.countDocuments(),
            Department.countDocuments(),
            Gate.countDocuments()
        ]);
        
        res.json({
            success: true,
            stats: {
                totalVisitors,
                todayVisitors,
                activeVisitors,
                totalUsers,
                totalDepartments,
                totalGates
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};