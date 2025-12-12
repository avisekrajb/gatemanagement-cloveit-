const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Visitor = require('../models/Visitor');
const Department = require('../models/Department');
const Gate = require('../models/Gate');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// Get all users (Admin only)
router.get('/users', roleCheck('admin', 'super_admin'), async (req, res) => {
    try {
        const users = await User.find()
            .select('-password')
            .populate('department', 'name')
            .populate('gate', 'gateNumber name');
        
        res.json({
            success: true,
            users
        });
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch users' 
        });
    }
});

// Update user status
router.put('/users/:id/status', roleCheck('admin', 'super_admin'), async (req, res) => {
    try {
        const { isActive } = req.body;
        
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { isActive },
            { new: true }
        ).select('-password');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }
        
        res.json({
            success: true,
            user
        });
    } catch (error) {
        console.error('Error updating user status:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to update user status' 
        });
    }
});

// Get system statistics
router.get('/stats', roleCheck('admin', 'super_admin'), async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const [totalVisitors, todayVisitors, activeUsers, totalDepartments, totalGates] = await Promise.all([
            Visitor.countDocuments(),
            Visitor.countDocuments({ visitDate: { $gte: today } }),
            User.countDocuments({ isActive: true }),
            Department.countDocuments({ isActive: true }),
            Gate.countDocuments({ isActive: true })
        ]);
        
        // Daily visitor trend (last 7 days)
        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            
            const nextDay = new Date(date);
            nextDay.setDate(nextDay.getDate() + 1);
            
            const count = await Visitor.countDocuments({
                visitDate: { $gte: date, $lt: nextDay }
            });
            
            last7Days.push({
                date: date.toLocaleDateString('en-US', { weekday: 'short' }),
                count
            });
        }
        
        res.json({
            success: true,
            stats: {
                totalVisitors,
                todayVisitors,
                activeUsers,
                totalDepartments,
                totalGates,
                last7Days
            }
        });
    } catch (error) {
        console.error('Error fetching system stats:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch system statistics' 
        });
    }
});

// Get recent activity
router.get('/activity', roleCheck('admin', 'super_admin'), async (req, res) => {
    try {
        const recentVisitors = await Visitor.find()
            .sort({ createdAt: -1 })
            .limit(10)
            .populate('department', 'name')
            .populate('gate', 'gateNumber')
            .populate('checkInBy', 'name');
        
        res.json({
            success: true,
            recentVisitors
        });
    } catch (error) {
        console.error('Error fetching activity:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch recent activity' 
        });
    }
});

module.exports = router;