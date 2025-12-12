// Resource access middleware for more granular permissions
const checkResourceAccess = (resourceType) => {
    return async (req, res, next) => {
        try {
            const user = req.user;
            
            // Super Admin can access everything
            if (user.role === 'super_admin') {
                return next();
            }

            // Admin can access everything except super admin resources
            if (user.role === 'admin') {
                return next();
            }

            let hasAccess = false;

            switch (resourceType) {
                case 'gate':
                    // For gate-related resources
                    const gateId = req.params.gateId || req.body.gate || req.query.gate;
                    if (gateId) {
                        // Gate operators can only access their assigned gate
                        if (user.role === 'gate_operator' && user.gate && user.gate.toString() === gateId) {
                            hasAccess = true;
                        }
                        // Security supervisors can access all gates
                        else if (user.role === 'security_supervisor') {
                            hasAccess = true;
                        }
                    } else {
                        hasAccess = true;
                    }
                    break;

                case 'department':
                    // Department officers can only access their department
                    const deptId = req.params.departmentId || req.body.department || req.query.department;
                    if (deptId && user.role === 'department_officer' && user.department) {
                        hasAccess = user.department.toString() === deptId;
                    } else {
                        hasAccess = true;
                    }
                    break;

                default:
                    hasAccess = true;
            }

            if (!hasAccess) {
                return res.status(403).json({ 
                    error: 'Access denied. You do not have permission to access this resource.' 
                });
            }

            next();
        } catch (error) {
            console.error('Resource access check error:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    };
};

module.exports = checkResourceAccess;