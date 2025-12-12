const express = require('express');
const router = express.Router();
const emergencyController = require('../controllers/emergencyController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// Check if user can approve emergencies
const canApproveEmergency = (userRole) => {
    const approvingRoles = ['security_supervisor', 'admin', 'super_admin'];
    return approvingRoles.includes(userRole);
};

// Create emergency override (self-approval for authorized roles)
router.post('/override', 
    auth, 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    emergencyController.createEmergencyOverride
);

// Get visitor by ID
router.get('/visitor/:visitorId', 
    auth, 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    emergencyController.getVisitorById
);

// Search for visitors
router.get('/search', 
    auth, 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    emergencyController.searchVisitor
);

// Request emergency approval (for users who can't self-approve)
router.post('/request', 
    auth, 
    async (req, res) => {
        try {
            const { visitorName, phone, reason, gateId, urgencyLevel } = req.body;
            const requestingUser = req.user;
            
            // Validate emergency request
            if (!visitorName || !reason || !gateId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields'
                });
            }
            
            // Check if requester can approve (self-approval for authorized roles)
            if (canApproveEmergency(requestingUser.role)) {
                // Forward to createEmergencyOverride
                req.body.notes = `Self-approved by ${requestingUser.name}`;
                return emergencyController.createEmergencyOverride(req, res);
            }
            
            // For users who can't self-approve, simulate finding approvers
            const approvers = [
                {
                    _id: 'security1',
                    name: 'Security Supervisor 1',
                    role: 'security_supervisor',
                    email: 'security@gate.com'
                },
                {
                    _id: 'admin1',
                    name: 'Admin User',
                    role: 'admin',
                    email: 'admin@system.com'
                }
            ];
            
            // Create pending emergency request
            const emergencyRequest = {
                requestId: `EMG-REQ-${Date.now()}`,
                visitorName,
                phone,
                reason,
                gateId,
                urgencyLevel: urgencyLevel || 'medium',
                requestedBy: requestingUser._id,
                requestedAt: new Date(),
                status: 'pending',
                approversNotified: approvers.map(a => a._id),
                priority: urgencyLevel === 'high' ? 1 : urgencyLevel === 'critical' ? 0 : 2
            };
            
            res.status(202).json({
                success: true,
                message: 'Emergency request submitted. Waiting for approval.',
                requestId: emergencyRequest.requestId,
                approvers: approvers.map(a => ({
                    name: a.name,
                    role: a.role,
                    canApprove: canApproveEmergency(a.role)
                })),
                estimatedResponse: '2-5 minutes',
                note: 'This is a simulation. In production, notifications would be sent to approvers.'
            });
            
        } catch (error) {
            console.error('Error requesting emergency approval:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to submit emergency request'
            });
        }
    }
);

// Approve emergency request
router.post('/approve/:requestId', 
    auth, 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    async (req, res) => {
        try {
            const { requestId } = req.params;
            const { notes } = req.body;
            const approvingUser = req.user;
            
            // Simulate finding and approving request
            const emergencyRequest = {
                requestId,
                visitorName: 'Emergency Visitor',
                reason: 'Medical Emergency',
                gateId: '69353c3f47f31928a7da84ff',
                status: 'approved'
            };
            
            // Update request status
            emergencyRequest.status = 'approved';
            emergencyRequest.approvedBy = approvingUser._id;
            emergencyRequest.approvedAt = new Date();
            emergencyRequest.approvalNotes = notes;
            
            res.json({
                success: true,
                message: 'Emergency request approved successfully',
                request: emergencyRequest,
                approvedBy: {
                    name: approvingUser.name,
                    role: approvingUser.role,
                    timestamp: new Date().toISOString()
                }
            });
            
        } catch (error) {
            console.error('Error approving emergency:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to approve emergency request'
            });
        }
    }
);

// Get all emergency overrides
router.get('/overrides', 
    auth, 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    emergencyController.getEmergencyOverrides
);

// Get single emergency override
router.get('/overrides/:id', 
    auth, 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    emergencyController.getEmergencyOverrideById
);

// Check-out emergency visitor
router.post('/checkout/:visitorId', 
    auth, 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    emergencyController.checkoutEmergencyVisitor
);

// Get emergency statistics
router.get('/statistics', 
    auth, 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    async (req, res) => {
        try {
            const statistics = {
                totalEmergencies: 12,
                todayEmergencies: 2,
                pendingApprovals: 1,
                avgResponseTime: '3.5 minutes',
                byType: {
                    medical: 6,
                    government: 3,
                    security: 2,
                    other: 1
                },
                byApprover: {
                    security_supervisor: 8,
                    admin: 3,
                    super_admin: 1
                }
            };
            
            res.json({
                success: true,
                statistics
            });
        } catch (error) {
            console.error('Error fetching emergency statistics:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch statistics'
            });
        }
    }
);

module.exports = router;