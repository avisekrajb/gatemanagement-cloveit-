const express = require('express');
const router = express.Router();
const Gate = require('../models/Gate');
const Visitor = require('../models/Visitor');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// Get all gates
router.get('/', async (req, res) => {
    try {
        const gates = await Gate.find({ isActive: true })
            .populate('operators', 'name email');
        res.json({
            success: true,
            gates
        });
    } catch (error) {
        console.error('Error fetching gates:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch gates' 
        });
    }
});

// Get single gate by ID
router.get('/:id', async (req, res) => {
    try {
        const gate = await Gate.findById(req.params.id)
            .populate('operators', 'name email');
        
        if (!gate) {
            return res.status(404).json({
                success: false,
                error: 'Gate not found'
            });
        }
        
        res.json({
            success: true,
            gate
        });
    } catch (error) {
        console.error('Error fetching gate:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch gate' 
        });
    }
});

// Get gate statistics
router.get('/:id/statistics', async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const gateId = req.params.id;
        
        let filter = { gate: gateId };
        
        if (startDate && endDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            filter.entryTime = { $gte: start, $lte: end };
        } else {
            // Default: today's visitors
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            filter.entryTime = { $gte: today, $lt: tomorrow };
        }
        
        const visitors = await Visitor.find(filter);
        
        const stats = {
            total: visitors.length,
            inProgress: visitors.filter(v => v.status === 'in_progress').length,
            completed: visitors.filter(v => v.status === 'completed').length,
            overdue: visitors.filter(v => {
                if (v.status !== 'in_progress') return false;
                const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
                return new Date(v.entryTime) < sixHoursAgo;
            }).length
        };
        
        res.json({
            success: true,
            stats
        });
    } catch (error) {
        console.error('Error fetching gate statistics:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch gate statistics' 
        });
    }
});
// Add this route to your gateRoutes.js file after the statistics route

// Get today's statistics for a specific gate
router.get('/:id/today-stats', async (req, res) => {
    try {
        const gateId = req.params.id;
        
        // Verify gate exists
        const gate = await Gate.findById(gateId);
        if (!gate) {
            return res.status(404).json({
                success: false,
                error: 'Gate not found'
            });
        }
        
        // Get today's date range
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        // Get visitors for today at this gate
        const visitors = await Visitor.find({
            gate: gateId,
            entryTime: { $gte: today, $lt: tomorrow }
        });
        
        // Calculate statistics
        const stats = {
            total: visitors.length,
            inProgress: visitors.filter(v => v.status === 'in_progress').length,
            completed: visitors.filter(v => v.status === 'completed').length,
            overdue: visitors.filter(v => {
                if (v.status !== 'in_progress') return false;
                const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
                return new Date(v.entryTime) < sixHoursAgo;
            }).length,
            preApproved: visitors.filter(v => v.visitType === 'pre_approved').length,
            walkin: visitors.filter(v => v.visitType === 'walkin').length,
            emergency: visitors.filter(v => v.visitType === 'emergency').length
        };
        
        res.json({
            success: true,
            stats
        });
    } catch (error) {
        console.error('Error fetching today stats:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch today stats' 
        });
    }
});
// Create gate (Admin only)
router.post('/', 
    roleCheck('admin', 'super_admin'), 
    async (req, res) => {
        try {
            const gate = await Gate.create(req.body);
            res.status(201).json({
                success: true,
                gate
            });
        } catch (error) {
            console.error('Error creating gate:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to create gate' 
            });
        }
    }
);

// Update gate
router.put('/:id', 
    roleCheck('admin', 'super_admin', 'security_supervisor'), 
    async (req, res) => {
        try {
            const gate = await Gate.findByIdAndUpdate(
                req.params.id,
                req.body,
                { new: true }
            );
            
            if (!gate) {
                return res.status(404).json({
                    success: false,
                    error: 'Gate not found'
                });
            }
            
            res.json({
                success: true,
                gate
            });
        } catch (error) {
            console.error('Error updating gate:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to update gate' 
            });
        }
    }
);

// Delete gate (soft delete)
router.delete('/:id', 
    roleCheck('admin', 'super_admin'), 
    async (req, res) => {
        try {
            const gate = await Gate.findByIdAndUpdate(
                req.params.id,
                { isActive: false },
                { new: true }
            );
            
            if (!gate) {
                return res.status(404).json({
                    success: false,
                    error: 'Gate not found'
                });
            }
            
            res.json({
                success: true,
                message: 'Gate deactivated successfully'
            });
        } catch (error) {
            console.error('Error deleting gate:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to delete gate' 
            });
        }
    }
);

module.exports = router;