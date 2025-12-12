const express = require('express');
const router = express.Router();
const visitorController = require('../controllers/visitorController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require authentication
router.use(auth);

// ================== BASIC ROUTES ==================

// Get all visitors with filters
router.get('/', visitorController.getAllVisitors);

// Search visitors
router.get('/search', visitorController.searchVisitors);

// Get visitor by ID
router.get('/:id', visitorController.getVisitorById);

// Get visitors by status
router.get('/status/:status', visitorController.getVisitorsByStatus);

// Get overdue visitors
router.get('/overdue', 
    roleCheck('gate_operator', 'security_supervisor', 'admin', 'super_admin'),
    visitorController.getOverdueVisitors
);

// Get daily report
router.get('/reports/daily', 
    roleCheck('admin', 'super_admin', 'security_supervisor', 'department_officer'),
    visitorController.getDailyReport
);

// Get visitor statistics
router.get('/statistics/visitors', 
    roleCheck('admin', 'super_admin', 'security_supervisor', 'department_officer'),
    visitorController.getVisitorStatistics
);

// Get visitor report by type
router.get('/reports/visitors',
    roleCheck('admin', 'super_admin', 'security_supervisor', 'department_officer'),
    visitorController.getVisitorReport
);

// Export visitors data
router.get('/export/visitors',
    roleCheck('admin', 'super_admin', 'department_officer'),
    visitorController.exportVisitorsData
);










// ================== GATE-SPECIFIC ROUTES ==================

// Get visitors by gate ID
router.get('/gate/:gateId', 
    roleCheck('gate_operator', 'security_supervisor', 'admin', 'super_admin'), 
    visitorController.getVisitorsByGate
);

// Get today's statistics for a gate
router.get('/gate/:gateId/today-stats', 
    roleCheck('gate_operator', 'security_supervisor', 'admin', 'super_admin'), 
    visitorController.getGateTodayStats
);

// ================== DEPARTMENT ROUTES ==================

// Get visitors by department ID
router.get('/department/:departmentId', 
    roleCheck('department_officer', 'admin', 'super_admin'), 
    visitorController.getDepartmentVisitors
);

// ================== VISITOR OPERATIONS ==================

// Register visitor
router.post('/register',
    roleCheck('gate_operator', 'security_supervisor', 'admin', 'super_admin'),
    visitorController.registerVisitor
);

// Check-in visitor
router.post('/:visitorId/checkin',
    roleCheck('gate_operator', 'security_supervisor', 'admin', 'super_admin'),
    visitorController.checkInVisitor
);

// Check-out visitor
router.post('/:visitorId/checkout',
    roleCheck('gate_operator', 'security_supervisor', 'department_officer', 'admin', 'super_admin'),
    visitorController.checkOutVisitor
);

// Update visitor
router.put('/:visitorId',
    roleCheck('gate_operator', 'security_supervisor', 'department_officer', 'admin', 'super_admin'),
    visitorController.updateVisitor
);

// ================== PRE-APPROVAL ROUTES ==================

// Create pre-approval request
router.post('/pre-approval/request',
    roleCheck('department_officer', 'admin', 'super_admin', 'gate_operator'),
    visitorController.createPreApprovedRequest
);

// Handle pre-approval (approve/reject)
router.put('/pre-approval/:visitorId',
    roleCheck('department_officer', 'admin', 'super_admin'),
    visitorController.handlePreApproval
);

// Get pending pre-approvals
router.get('/pre-approval/pending',
    roleCheck('department_officer', 'admin', 'super_admin'),
    visitorController.getPendingPreApprovals
);

// Get approved pre-approvals
router.get('/pre-approval/approved',
    roleCheck('department_officer', 'gate_operator', 'security_supervisor', 'admin', 'super_admin'),
    visitorController.getPreApprovedVisitors
);

// Check in pre-approved visitor
router.post('/pre-approval/:visitorId/checkin',
    roleCheck('gate_operator', 'security_supervisor', 'admin', 'super_admin'),
    visitorController.checkInPreApprovedVisitor
);

// Get pre-approval statistics
router.get('/pre-approval/stats',
    roleCheck('department_officer', 'admin', 'super_admin'),
    visitorController.getPreApprovalStats
);

// ================== ADDITIONAL FEATURES ==================

// Add notes to visitor
router.post('/:visitorId/notes',
    roleCheck('gate_operator', 'security_supervisor', 'department_officer', 'admin', 'super_admin'),
    visitorController.addVisitorNote
);

// Manage blacklist
router.put('/:visitorId/blacklist',
    roleCheck('security_supervisor', 'admin', 'super_admin'),
    visitorController.manageBlacklist
);

// Get blacklisted visitors
router.get('/blacklist/all',
    roleCheck('security_supervisor', 'admin', 'super_admin'),
    visitorController.getBlacklistedVisitors
);

// ================== QR CODE OPERATIONS ==================

// Generate QR Code
router.get('/:visitorId/qrcode', 
    roleCheck('gate_operator', 'security_supervisor', 'admin', 'super_admin'),
    visitorController.generateQRCode
);

// Validate QR Code
router.post('/validate/qrcode', 
    roleCheck('gate_operator', 'security_supervisor', 'admin', 'super_admin'),
    visitorController.validateQRCode
);

// ================== EMAIL REPORTS ==================

// Send daily email report
router.post('/reports/daily-email',
    roleCheck('admin', 'super_admin'),
    visitorController.sendDailyEmailReport
);

// ================== EMERGENCY VISITOR ROUTES ==================

// Register emergency visitor
router.post('/emergency/register',
    roleCheck('gate_operator', 'security_supervisor', 'admin', 'super_admin'),
    visitorController.registerEmergencyVisitor
);

// Update emergency status
router.put('/emergency/:visitorId/status',
    roleCheck('security_supervisor', 'admin', 'super_admin'),
    visitorController.updateEmergencyStatus
);

// Get active emergencies
router.get('/emergency/active',
    roleCheck('security_supervisor', 'admin', 'super_admin'),
    visitorController.getActiveEmergencies
);

// ================== DASHBOARD STATISTICS ==================

// Get dashboard statistics - THIS WAS MISSING THE CONTROLLER FUNCTION
// ================== DASHBOARD STATISTICS ==================

// Get dashboard statistics - FIXED URL
// ================== DASHBOARD STATISTICS ==================

// Get dashboard statistics - Support both URL formats
router.get('/dashboard-stats',
    roleCheck('gate_operator', 'security_supervisor', 'department_officer', 'admin', 'super_admin'),
    visitorController.getDashboardStats
);

// Also support the other format for compatibility
router.get('/dashboard/stats',
    roleCheck('gate_operator', 'security_supervisor', 'department_officer', 'admin', 'super_admin'),
    visitorController.getDashboardStats
);

// ================== ROUTING HISTORY ==================

// Add routing history
router.post('/:visitorId/routing',
    roleCheck('department_officer', 'admin', 'super_admin'),
    visitorController.addRoutingHistory
);

// Complete current route
router.post('/:visitorId/routing/complete',
    roleCheck('department_officer', 'admin', 'super_admin'),
    visitorController.completeCurrentRoute
);


module.exports = router;