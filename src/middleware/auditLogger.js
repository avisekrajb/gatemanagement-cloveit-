const AuditLog = require('../models/AuditLog');

const auditLogger = (action, entityType) => {
  return async (req, res, next) => {
    // Store the original send function
    const originalSend = res.send;
    
    res.send = async function(data) {
      try {
        // Log after response is sent
        if (req.user && req.user.id) {
          await AuditLog.create({
            action: action,
            entityType: entityType,
            entityId: req.params.id || req.body._id,
            entityName: req.body.name || req.body.visitorId || 'Unknown',
            userId: req.user.id,
            userRole: req.user.role,
            changes: req.body,
            ipAddress: req.ip || req.connection.remoteAddress,
            userAgent: req.get('User-Agent'),
            timestamp: new Date()
          });
        }
      } catch (error) {
        console.error('Audit logging failed:', error);
        // Don't fail the request if audit logging fails
      }
      
      // Call original send
      originalSend.call(this, data);
    };
    
    next();
  };
};

module.exports = auditLogger;