// src/routes/authRoutes.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const mongoose = require('mongoose');

// Generate JWT Token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'your-secret-key', {
        expiresIn: '30d'
    });
};

// Helper function to clean object (convert empty strings to null for ObjectId fields)
const cleanUserData = (data) => {
    const cleaned = { ...data };
    
    // Convert empty strings to null for ObjectId fields
    if (cleaned.department === '') {
        cleaned.department = null;
    }
    if (cleaned.gate === '') {
        cleaned.gate = null;
    }
    if (cleaned.createdBy === '') {
        cleaned.createdBy = null;
    }
    
    // Remove empty string for phone
    if (cleaned.phone === '') {
        delete cleaned.phone;
    }
    
    return cleaned;
};

// ==================== PUBLIC ROUTES ====================

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate request
        if (!email || !password) {
            return res.status(400).json({ 
                success: false,
                error: 'Please provide email and password' 
            });
        }

        // Check if user exists
        const user = await User.findOne({ email })
            .populate('department')
            .populate('gate');

        if (!user) {
            return res.status(401).json({ 
                success: false,
                error: 'Invalid email or password' 
            });
        }

        // Check if user is active
        if (user.isActive === false) {
            return res.status(403).json({ 
                success: false,
                error: 'Account is deactivated. Please contact administrator.' 
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ 
                success: false,
                error: 'Invalid email or password' 
            });
        }

        // Generate token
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
                isActive: user.isActive,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Server error' 
        });
    }
});

// ==================== PROTECTED ROUTES ====================

// @route   GET /api/auth/me
// @desc    Get current user profile
// @access  Private
router.get('/me', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select('-password')
            .populate('department')
            .populate('gate');

        if (!user) {
            return res.status(404).json({ 
                success: false,
                error: 'User not found' 
            });
        }

        res.json({
            success: true,
            user
        });
    } catch (error) {
        console.error('Get me error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Server error' 
        });
    }
});

// @route   POST /api/auth/register
// @desc    Register a new user (Admin/Super Admin only)
// @access  Private (Admin/Super Admin)
// @route   POST /api/auth/register
// @desc    Register a new user (Admin/Super Admin only)
// @access  Private (Admin/Super Admin)
router.post('/register', auth, roleCheck('admin', 'super_admin'), async (req, res) => {
    try {
        const { name, email, password, role, department, gate, phone } = req.body;

        // Validate required fields
        if (!name || !email || !password) {
            return res.status(400).json({ 
                success: false,
                error: 'Please provide name, email, and password' 
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                success: false,
                error: 'Please provide a valid email address' 
            });
        }

        // Check password strength
        if (password.length < 6) {
            return res.status(400).json({ 
                success: false,
                error: 'Password must be at least 6 characters long' 
            });
        }

        // Check if user already exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ 
                success: false,
                error: 'User with this email already exists' 
            });
        }

        // Validate role
        const allowedRoles = ['super_admin', 'admin', 'gate_operator', 'department_officer', 'security_supervisor'];
        if (role && !allowedRoles.includes(role)) {
            return res.status(400).json({ 
                success: false,
                error: `Invalid role. Allowed roles: ${allowedRoles.join(', ')}` 
            });
        }

        // Clean and prepare user data
        const userData = {
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password: password, // Send plain password, model will hash it
            role: role || 'gate_operator',
            department: (department && department.trim() !== '') ? department : null,
            gate: (gate && gate.trim() !== '') ? gate : null,
            phone: phone ? phone.trim() : undefined,
            createdBy: req.user.id,
            isActive: true
        };

        // REMOVED the manual password hashing here
        // The User model's pre-save middleware will handle it

        // Create user using the static method
        const user = await User.create(userData);

        // Fetch the created user with populated fields
        const createdUser = await User.findById(user._id)
            .select('-password')
            .populate('department')
            .populate('gate')
            .populate('createdBy', 'name email');

        res.status(201).json({
            success: true,
            message: 'User created successfully',
            user: createdUser
        });
    } catch (error) {
        console.error('Register error:', error);
        
        // Handle specific errors
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({ 
                success: false,
                error: 'Validation failed',
                details: errors
            });
        }
        
        if (error.name === 'CastError') {
            return res.status(400).json({ 
                success: false,
                error: 'Invalid ID format provided. Please check department/gate IDs.'
            });
        }
        
        if (error.code === 11000) {
            return res.status(400).json({ 
                success: false,
                error: 'Email already exists' 
            });
        }
        
        res.status(500).json({ 
            success: false,
            error: 'Server error while creating user' 
        });
    }
});
// @route   GET /api/auth/users
// @desc    Get all users (Admin/Super Admin only)
// @access  Private (Admin/Super Admin)
router.get('/users', auth, roleCheck('admin', 'super_admin'), async (req, res) => {
    try {
        const { role, department, isActive, search } = req.query;
        
        // Build filter object
        const filter = {};
        
        if (role) {
            filter.role = role;
        }
        
        if (department) {
            if (department === 'null' || department === '') {
                filter.department = null;
            } else if (mongoose.Types.ObjectId.isValid(department)) {
                filter.department = department;
            }
        }
        
        if (isActive !== undefined) {
            filter.isActive = isActive === 'true';
        }
        
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        const users = await User.find(filter)
            .select('-password')
            .populate('department')
            .populate('gate')
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 });

        res.json({ 
            success: true, 
            count: users.length,
            users 
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Server error' 
        });
    }
});

// @route   GET /api/auth/users/:id
// @desc    Get single user by ID (Admin/Super Admin only)
// @access  Private (Admin/Super Admin)
router.get('/users/:id', auth, roleCheck('admin', 'super_admin'), async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('-password')
            .populate('department')
            .populate('gate')
            .populate('createdBy', 'name email');

        if (!user) {
            return res.status(404).json({ 
                success: false,
                error: 'User not found' 
            });
        }

        res.json({
            success: true,
            user
        });
    } catch (error) {
        console.error('Get user error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ 
                success: false,
                error: 'Invalid user ID format' 
            });
        }
        res.status(500).json({ 
            success: false,
            error: 'Server error' 
        });
    }
});

// @route   PUT /api/auth/users/:id
// @desc    Update user (Admin/Super Admin only)
// @access  Private (Admin/Super Admin)
// @route   PUT /api/auth/users/:id
// @desc    Update user (Admin/Super Admin only)
// @access  Private (Admin/Super Admin)
router.put('/users/:id', auth, roleCheck('admin', 'super_admin'), async (req, res) => {
    try {
        const { name, email, role, department, gate, phone, isActive, password } = req.body;

        // Check if user exists
        const existingUser = await User.findById(req.params.id);
        if (!existingUser) {
            return res.status(404).json({ 
                success: false,
                error: 'User not found' 
            });
        }

        // Build update object
        const updateFields = {};
        if (name) updateFields.name = name;
        if (email) updateFields.email = email;
        if (role) updateFields.role = role;
        
        // Handle department: convert empty string to null
        if (department !== undefined) {
            updateFields.department = (department && department.trim() !== '') ? department : null;
        }
        
        // Handle gate: convert empty string to null
        if (gate !== undefined) {
            updateFields.gate = (gate && gate.trim() !== '') ? gate : null;
        }
        
        if (phone !== undefined) {
            updateFields.phone = (phone && phone.trim() !== '') ? phone.trim() : undefined;
        }
        
        if (isActive !== undefined) {
            updateFields.isActive = isActive;
        }
        
        // Handle password separately if provided
        if (password) {
            // Hash the new password
            const hashedPassword = await bcrypt.hash(password, 10);
            updateFields.password = hashedPassword;
        }

        // Validate role if provided
        if (role) {
            const allowedRoles = ['super_admin', 'admin', 'gate_operator', 'department_officer', 'security_supervisor'];
            if (!allowedRoles.includes(role)) {
                return res.status(400).json({ 
                    success: false,
                    error: `Invalid role. Allowed roles: ${allowedRoles.join(', ')}` 
                });
            }
        }

        // Check email uniqueness if email is being changed
        if (email && email !== existingUser.email) {
            const emailExists = await User.findOne({ email });
            if (emailExists) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Email already exists' 
                });
            }
        }

        // Update user
        const user = await User.findByIdAndUpdate(
            req.params.id,
            updateFields,
            { new: true, runValidators: true }
        ).select('-password')
         .populate('department')
         .populate('gate');

        if (!user) {
            return res.status(404).json({ 
                success: false,
                error: 'User not found' 
            });
        }

        res.json({ 
            success: true, 
            message: 'User updated successfully',
            user 
        });
    } catch (error) {
        console.error('Update user error:', error);
        if (error.code === 11000) {
            return res.status(400).json({ 
                success: false,
                error: 'Email already exists' 
            });
        }
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ 
                success: false,
                error: 'Invalid data provided',
                details: error.message
            });
        }
        res.status(500).json({ 
            success: false,
            error: 'Server error' 
        }); 
    }
});
// @route   DELETE /api/auth/users/:id
// @desc    Delete user (Super Admin only)
// @access  Private (Super Admin)
router.delete('/users/:id', auth, roleCheck('super_admin'), async (req, res) => {
    try {
        // Prevent self-deletion
        if (req.params.id === req.user.id) {
            return res.status(400).json({ 
                success: false,
                error: 'Cannot delete your own account' 
            });
        }

        const user = await User.findByIdAndDelete(req.params.id);

        if (!user) {
            return res.status(404).json({ 
                success: false,
                error: 'User not found' 
            });
        }

        res.json({ 
            success: true, 
            message: 'User deleted successfully' 
        });
    } catch (error) {
        console.error('Delete user error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ 
                success: false,
                error: 'Invalid user ID format' 
            });
        }
        res.status(500).json({ 
            success: false,
            error: 'Server error' 
        });
    }
});

// @route   PATCH /api/auth/users/:id/toggle-status
// @desc    Toggle user active status (Admin/Super Admin only)
// @access  Private (Admin/Super Admin)
router.patch('/users/:id/toggle-status', auth, roleCheck('admin', 'super_admin'), async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({ 
                success: false,
                error: 'User not found' 
            });
        }

        // Prevent deactivating yourself
        if (user._id.toString() === req.user.id) {
            return res.status(400).json({ 
                success: false,
                error: 'Cannot deactivate your own account' 
            });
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
        console.error('Toggle status error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ 
                success: false,
                error: 'Invalid user ID format' 
            });
        }
        res.status(500).json({ 
            success: false,
            error: 'Server error' 
        });
    }
});

// @route   PATCH /api/auth/users/:id/change-password
// @desc    Change user password (Admin/Super Admin only or self)
// @access  Private
router.patch('/users/:id/change-password', auth, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.params.id;

        // Users can change their own password, admins can change any password
        if (userId !== req.user.id && !['admin', 'super_admin'].includes(req.user.role)) {
            return res.status(403).json({ 
                success: false,
                error: 'Not authorized to change this password' 
            });
        }

        // Validate new password
        if (!newPassword || newPassword.length < 6) {
            return res.status(400).json({ 
                success: false,
                error: 'New password must be at least 6 characters long' 
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ 
                success: false,
                error: 'User not found' 
            });
        }

        // If user is changing their own password, verify current password
        if (userId === req.user.id) {
            if (!currentPassword) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Current password is required' 
                });
            }
            
            const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
            if (!isPasswordValid) {
                return res.status(401).json({ 
                    success: false,
                    error: 'Current password is incorrect' 
                });
            }
        }

        // Hash and update new password
        user.password = newPassword;
        await user.save();

        res.json({
            success: true,
            message: 'Password changed successfully'
        });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Server error' 
        });
    }
});

module.exports = router;