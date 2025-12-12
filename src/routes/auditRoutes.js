const express = require('express');
const router = express.Router();
const AuditLog = require('../models/AuditLog');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require authentication
router.use(auth);

// Get audit logs with filters
router.get('/', 
    roleCheck('admin', 'super_admin'), 
    async (req, res) => {
        try {
            const { 
                entityType, 
                entityId, 
                userId, 
                action,
                startDate,
                endDate,
                page = 1,
                limit = 50 
            } = req.query;
            
            let filter = {};
            
            if (entityType) filter.entityType = entityType;
            if (entityId) filter.entityId = entityId;
            if (userId) filter.userId = userId;
            if (action) filter.action = action;
            
            if (startDate && endDate) {
                filter.createdAt = {
                    $gte: new Date(startDate),
                    $lte: new Date(endDate)
                };
            }
            
            const skip = (parseInt(page) - 1) * parseInt(limit);
            
            const [logs, total] = await Promise.all([
                AuditLog.find(filter)
                    .populate('userId', 'name email role')
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(parseInt(limit)),
                AuditLog.countDocuments(filter)
            ]);
            
            res.json({
                success: true,
                logs,
                total,
                page: parseInt(page),
                pages: Math.ceil(total / parseInt(limit))
            });
        } catch (error) {
            console.error('Error fetching audit logs:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch audit logs'
            });
        }
    }
);

// Get audit log by ID
router.get('/:id', 
    roleCheck('admin', 'super_admin'), 
    async (req, res) => {
        try {
            const log = await AuditLog.findById(req.params.id)
                .populate('userId', 'name email role');
            
            if (!log) {
                return res.status(404).json({
                    success: false,
                    error: 'Audit log not found'
                });
            }
            
            res.json({
                success: true,
                log
            });
        } catch (error) {
            console.error('Error fetching audit log:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch audit log'
            });
        }
    }
);

module.exports = router;