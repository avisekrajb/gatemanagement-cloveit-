const express = require('express');
const router = express.Router();
const Department = require('../models/Department');
const Visitor = require('../models/Visitor');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// Get all departments
router.get('/', async (req, res) => {
    try {
        const departments = await Department.find({ isActive: true });
        res.json({
            success: true,
            departments
        });
    } catch (error) {
        console.error('Error fetching departments:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch departments' 
        });
    }
});

// Get single department by ID
router.get('/:id', async (req, res) => {
    try {
        const department = await Department.findById(req.params.id);
        
        if (!department) {
            return res.status(404).json({
                success: false,
                error: 'Department not found'
            });
        }
        
        res.json({
            success: true,
            department
        });
    } catch (error) {
        console.error('Error fetching department:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch department' 
        });
    }
});

// Department dashboard
router.get('/:id/dashboard', roleCheck('department_officer'), async (req, res) => {
    try {
        const departmentId = req.params.id;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const queries = await Promise.all([
            // Upcoming appointments
            Visitor.find({
                department: departmentId,
                visitType: 'pre_approved',
                status: 'pre_approved',
                visitDate: { $gte: tomorrow }
            }).populate('gate', 'name').limit(10),
            
            // Visitors waiting
            Visitor.find({
                department: departmentId,
                status: 'in_progress',
                entryTime: { $gte: today }
            }).populate('gate', 'name').limit(10),
            
            // Visitors currently with staff
            Visitor.find({
                department: departmentId,
                status: 'in_progress',
                entryTime: { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) }
            }).limit(10),
            
            // Pending approvals
            Visitor.find({
                department: departmentId,
                status: 'pending_approval'
            }).limit(10)
        ]);
        
        const [upcomingAppointments, waitingVisitors, currentVisitors, pendingApprovals] = queries;
        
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
        console.error('Error fetching department dashboard:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to load dashboard data' 
        });
    }
});

// Department statistics
router.get('/:id/statistics', roleCheck('department_officer'), async (req, res) => {
    try {
        const departmentId = req.params.id;
        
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
        console.error('Error fetching department statistics:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch statistics' 
        });
    }
});

// Create department (Admin only)
router.post('/', 
    roleCheck('admin', 'super_admin'), 
    async (req, res) => {
        try {
            const department = await Department.create(req.body);
            res.status(201).json({
                success: true,
                department
            });
        } catch (error) {
            console.error('Error creating department:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to create department' 
            });
        }
    }
);

// Update department
router.put('/:id', 
    roleCheck('admin', 'super_admin'), 
    async (req, res) => {
        try {
            const department = await Department.findByIdAndUpdate(
                req.params.id,
                req.body,
                { new: true }
            );
            
            if (!department) {
                return res.status(404).json({
                    success: false,
                    error: 'Department not found'
                });
            }
            
            res.json({
                success: true,
                department
            });
        } catch (error) {
            console.error('Error updating department:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to update department' 
            });
        }
    }
);

module.exports = router;