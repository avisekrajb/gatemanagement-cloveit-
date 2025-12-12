const express = require('express');
const router = express.Router();
const Blacklist = require('../models/Blacklist');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require authentication
router.use(auth);

// Get all blacklisted entries
router.get('/', 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    async (req, res) => {
        try {
            const blacklist = await Blacklist.find({ isActive: true })
                .populate('addedBy', 'name')
                .sort({ createdAt: -1 });
            
            res.json({
                success: true,
                blacklist
            });
        } catch (error) {
            console.error('Error fetching blacklist:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch blacklist'
            });
        }
    }
);

// Add to blacklist
router.post('/', 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    async (req, res) => {
        try {
            const { documentNumber, documentType, name, reason, severity, notes } = req.body;
            
            const blacklistEntry = await Blacklist.create({
                documentNumber,
                documentType,
                name,
                reason,
                severity,
                notes,
                addedBy: req.user.id
            });
            
            res.status(201).json({
                success: true,
                blacklistEntry,
                message: 'Added to blacklist successfully'
            });
        } catch (error) {
            console.error('Error adding to blacklist:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to add to blacklist'
            });
        }
    }
);

// Remove from blacklist (soft delete)
router.put('/:id/deactivate', 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    async (req, res) => {
        try {
            const blacklistEntry = await Blacklist.findByIdAndUpdate(
                req.params.id,
                { isActive: false },
                { new: true }
            );
            
            if (!blacklistEntry) {
                return res.status(404).json({
                    success: false,
                    error: 'Blacklist entry not found'
                });
            }
            
            res.json({
                success: true,
                message: 'Removed from blacklist successfully'
            });
        } catch (error) {
            console.error('Error removing from blacklist:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to remove from blacklist'
            });
        }
    }
);

// Check if document is blacklisted
router.post('/check', 
    roleCheck('gate_operator', 'security_supervisor'), 
    async (req, res) => {
        try {
            const { documentNumber } = req.body;
            
            const blacklisted = await Blacklist.findOne({
                documentNumber,
                isActive: true
            });
            
            res.json({
                success: true,
                isBlacklisted: !!blacklisted,
                blacklistEntry: blacklisted
            });
        } catch (error) {
            console.error('Error checking blacklist:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to check blacklist'
            });
        }
    }
);

module.exports = router;