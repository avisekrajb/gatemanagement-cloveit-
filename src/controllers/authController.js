const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE
    });
};

// Login user
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const user = await User.findOne({ email })
            .populate('department', 'name code')
            .populate('gate', 'gateNumber name');
        
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        if (!user.isActive) {
            return res.status(401).json({ error: 'Account is deactivated' });
        }

        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = generateToken(user._id);
        
        res.json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department,
                gate: user.gate,
                phone: user.phone,
                isActive: user.isActive
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get current user
// In getMe function, ensure gate is populated properly
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select('-password')
            .populate('gate', 'gateNumber name location')
            .populate('department', 'name code');
        
        res.json({
            success: true,
            user
        });
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ error: error.message });
    }
};

// Register user (Only Super Admin and Admin can register users)
exports.registerUser = async (req, res) => {
    try {
        const { name, email, password, role, department, gate, phone } = req.body;
        
        // Check permissions
        if (!['super_admin', 'admin'].includes(req.user.role)) {
            return res.status(403).json({ error: 'Permission denied' });
        }

        // Check if user already exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // Super admin can create any role
        // Admin can only create gate_operator and department_officer
        if (req.user.role === 'admin' && ['admin', 'super_admin', 'security_supervisor'].includes(role)) {
            return res.status(403).json({ 
                error: 'Admin can only create Gate Operators and Department Officers' 
            });
        }

        const user = await User.create({
            name,
            email,
            password,
            role,
            department: role === 'department_officer' ? department : undefined,
            gate: ['gate_operator', 'security_supervisor'].includes(role) ? gate : undefined,
            phone,
            createdBy: req.user.id,
            isActive: true
        });

        res.status(201).json({
            success: true,
            message: 'User created successfully',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department,
                gate: user.gate,
                phone: user.phone,
                isActive: user.isActive
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get all users (Admin/Super Admin only)
exports.getAllUsers = async (req, res) => {
    try {
        if (!['super_admin', 'admin'].includes(req.user.role)) {
            return res.status(403).json({ error: 'Permission denied' });
        }

        const users = await User.find()
            .select('-password')
            .populate('department', 'name')
            .populate('gate', 'gateNumber name')
            .populate('createdBy', 'name')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            users
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Update user (Admin/Super Admin only)
exports.updateUser = async (req, res) => {
    try {
        if (!['super_admin', 'admin'].includes(req.user.role)) {
            return res.status(403).json({ error: 'Permission denied' });
        }

        const { id } = req.params;
        const updateData = req.body;

        // Remove password from update data
        delete updateData.password;

        const user = await User.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
            success: true,
            message: 'User updated successfully',
            user
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Delete user (Super Admin only)
exports.deleteUser = async (req, res) => {
    try {
        if (req.user.role !== 'super_admin') {
            return res.status(403).json({ error: 'Only Super Admin can delete users' });
        }

        const { id } = req.params;

        // Prevent deleting self
        if (id === req.user.id) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }

        const user = await User.findByIdAndDelete(id);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
            success: true,
            message: 'User deleted successfully'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Toggle user active status (Admin/Super Admin only)
exports.toggleUserStatus = async (req, res) => {
    try {
        if (!['super_admin', 'admin'].includes(req.user.role)) {
            return res.status(403).json({ error: 'Permission denied' });
        }

        const { id } = req.params;

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Prevent deactivating self
        if (id === req.user.id) {
            return res.status(400).json({ error: 'Cannot deactivate your own account' });
        }

        user.isActive = !user.isActive;
        await user.save();

        res.json({
            success: true,
            message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};