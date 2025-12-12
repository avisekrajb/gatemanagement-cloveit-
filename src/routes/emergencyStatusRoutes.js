const express = require('express');
const router = express.Router();
const emergencyStatusController = require('../controllers/emergencyStatusController');
const auth = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// Update emergency status
router.put('/:visitorId/status', emergencyStatusController.updateEmergencyStatus);

// Get emergency status history
router.get('/:visitorId/status-history', emergencyStatusController.getEmergencyStatusHistory);

// Get active emergencies
router.get('/active', emergencyStatusController.getActiveEmergencies);

// Emergency dashboard statistics
router.get('/dashboard', emergencyStatusController.getEmergencyDashboard);

module.exports = router;