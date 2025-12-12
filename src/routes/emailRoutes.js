const express = require('express');
const router = express.Router();
const visitorController = require('../controllers/visitorController');
const EmailService = require('../utils/emailService');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require authentication
router.use(auth);

// Send test email
router.post('/test', roleCheck('admin', 'super_admin'), async (req, res) => {
    try {
        const { email } = req.body;
        
        const result = await EmailService.sendEmail(
            email,
            'Test Email from Visitor System',
            '<h2>Test Email</h2><p>This is a test email from the Gate Visitor Management System.</p>'
        );
        
        res.json({
            success: true,
            message: 'Test email sent',
            result
        });
    } catch (error) {
        console.error('Error sending test email:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to send test email' 
        });
    }
});

// Send daily report email
router.post('/daily-report', roleCheck('admin', 'super_admin'), visitorController.sendDailyEmailReport);

// Manual pre-approval notification
router.post('/pre-approval/:visitorId/notify', roleCheck('department_officer'), async (req, res) => {
    try {
        const { visitorId } = req.params;
        const visitor = await Visitor.findOne({ visitorId }).populate('department');
        
        if (!visitor) {
            return res.status(404).json({ error: 'Visitor not found' });
        }
        
        const result = await EmailService.sendPreApprovalStatus(visitor, 'pending');
        
        res.json({
            success: true,
            message: 'Notification sent',
            result
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;