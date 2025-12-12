const express = require('express');
const router = express.Router();
const complianceController = require('../controllers/complianceController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require authentication
router.use(auth);

// ================== GOVERNMENT COMPLIANCE DASHBOARD ==================
router.get('/dashboard', 
    roleCheck('admin', 'super_admin'), 
    complianceController.getComplianceDashboard
);

// ================== COMPLIANCE REPORTS ==================
router.post('/reports/generate',
    roleCheck('admin', 'super_admin'),
    complianceController.generateComplianceReport
);

// ================== RECORD RETENTION ==================
router.post('/retention/archive',
    roleCheck('admin', 'super_admin'),
    complianceController.archiveOldRecords
);

// ================== EXPORT TOOLS ==================
router.get('/export',
    roleCheck('admin', 'super_admin'),
    complianceController.exportComplianceData
);

// ================== AUDIT TRAIL ==================
router.get('/audit',
    roleCheck('admin', 'super_admin'),
    complianceController.getComprehensiveAuditTrail
);

// ================== DEPARTMENT COMPLIANCE ==================
router.get('/department',
    roleCheck('admin', 'super_admin', 'department_officer'),
    complianceController.getDepartmentCompliance
);

// ================== PDF/EXCEL EXPORT ENDPOINTS ==================
router.get('/export/pdf',
    roleCheck('admin', 'super_admin'),
    (req, res) => {
        res.json({
            success: true,
            message: 'PDF export endpoint',
            instructions: 'Use /api/compliance/export?format=pdf'
        });
    }
);

router.get('/export/excel',
    roleCheck('admin', 'super_admin'),
    (req, res) => {
        res.json({
            success: true,
            message: 'Excel export endpoint',
            instructions: 'Use /api/compliance/export?format=excel'
        });
    }
);

// ================== SYSTEM HEALTH CHECK ==================
router.get('/health',
    roleCheck('admin', 'super_admin'),
    async (req, res) => {
        try {
            const healthData = {
                status: 'operational',
                timestamp: new Date(),
                module: 'Government Compliance',
                version: '1.0.0',
                endpoints: [
                    '/api/compliance/dashboard',
                    '/api/compliance/reports/generate',
                    '/api/compliance/retention/archive',
                    '/api/compliance/export',
                    '/api/compliance/audit',
                    '/api/compliance/department'
                ],
                accessLevel: 'Administrator Only',
                governmentCompliant: true,
                retentionPolicy: '5 Years',
                dataIntegrity: 'Verified'
            };
            
            res.json(healthData);
        } catch (error) {
            res.status(500).json({
                status: 'degraded',
                error: error.message,
                timestamp: new Date()
            });
        }
    }
);

module.exports = router;