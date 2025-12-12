const express = require('express');
const router = express.Router();
const routingController = require('../controllers/routingController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require authentication
router.use(auth);

// Route visitor to another department
router.post('/visitor/:visitorId/route', 
    roleCheck('department_officer', 'security_supervisor'), 
    routingController.routeVisitor
);

// Complete service at current department
router.post('/visitor/:visitorId/complete', 
    roleCheck('department_officer'), 
    routingController.completeService
);

// Get visitor routing history
router.get('/visitor/:visitorId/history', 
    roleCheck('gate_operator', 'department_officer', 'security_supervisor', 'admin', 'super_admin'), 
    routingController.getRoutingHistory
);

module.exports = router;