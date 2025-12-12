const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require authentication
router.use(auth);

// Upload document for visitor
router.post('/upload', 
    roleCheck('gate_operator', 'security_supervisor'), 
    documentController.uploadDocument
);

// Verify document
router.put('/:documentId/verify', 
    roleCheck('security_supervisor', 'admin', 'super_admin'), 
    documentController.verifyDocument
);

// Get visitor documents
router.get('/visitor/:visitorId', 
    roleCheck('gate_operator', 'security_supervisor', 'department_officer', 'admin', 'super_admin'), 
    documentController.getVisitorDocuments
);

module.exports = router;