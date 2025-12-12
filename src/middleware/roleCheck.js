module.exports = function roleCheck(...allowedRoles) {
    return function(req, res, next) {
        // Check if user is authenticated
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: 'Not authenticated'
            });
        }
        
        // Check if user has required role
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: `Access denied. You need one of these roles: ${allowedRoles.join(', ')}`
            });
        }
        
        next();
    };
};