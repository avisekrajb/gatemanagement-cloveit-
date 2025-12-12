import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Modal, Form, Badge, Alert } from 'react-bootstrap';
import { FaEdit, FaTrash, FaPlus, FaUserPlus, FaToggleOn, FaToggleOff } from 'react-icons/fa';
import { toast } from 'react-toastify';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const UserManagement = () => {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [gates, setGates] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'gate_operator',
        department: '',
        gate: '',
        phone: ''
    });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchUsers();
        fetchDepartments();
        fetchGates();
    }, []);

    const fetchUsers = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/auth/users');
            setUsers(data.users);
        } catch (error) {
            toast.error('Failed to fetch users');
        }
    };

    const fetchDepartments = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/departments');
            setDepartments(data.departments);
        } catch (error) {
            toast.error('Failed to fetch departments');
        }
    };

    const fetchGates = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/gates');
            setGates(data.gates);
        } catch (error) {
            toast.error('Failed to fetch gates');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (editingUser) {
                await axios.put(`http://localhost:5000/api/auth/users/${editingUser._id}`, formData);
                toast.success('User updated successfully');
            } else {
                await axios.post('http://localhost:5000/api/auth/register', formData);
                toast.success('User created successfully');
            }
            
            setShowModal(false);
            setEditingUser(null);
            setFormData({
                name: '',
                email: '',
                password: '',
                role: 'gate_operator',
                department: '',
                gate: '',
                phone: ''
            });
            fetchUsers();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Operation failed');
        }
        setLoading(false);
    };

    const handleEdit = (user) => {
        setEditingUser(user);
        setFormData({
            name: user.name,
            email: user.email,
            password: '', // Don't show password
            role: user.role,
            department: user.department?._id || '',
            gate: user.gate?._id || '',
            phone: user.phone || ''
        });
        setShowModal(true);
    };

    const handleDelete = async (userId) => {
        if (!window.confirm('Are you sure you want to delete this user?')) return;
        
        if (userId === currentUser.id) {
            toast.error('Cannot delete your own account');
            return;
        }

        try {
            await axios.delete(`http://localhost:5000/api/auth/users/${userId}`);
            toast.success('User deleted successfully');
            fetchUsers();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Delete failed');
        }
    };

    const toggleUserStatus = async (userId, currentStatus) => {
        try {
            await axios.patch(`http://localhost:5000/api/auth/users/${userId}/toggle-status`);
            toast.success(`User ${currentStatus ? 'deactivated' : 'activated'}`);
            fetchUsers();
        } catch (error) {
            toast.error('Failed to update user status');
        }
    };

    const getRoleBadge = (role) => {
        const colors = {
            'super_admin': 'danger',
            'admin': 'warning',
            'security_supervisor': 'info',
            'department_officer': 'success',
            'gate_operator': 'primary'
        };
        return (
            <Badge bg={colors[role] || 'secondary'}>
                {role.replace('_', ' ').toUpperCase()}
            </Badge>
        );
    };

    // Determine which roles current user can create
    const getAllowedRoles = () => {
        if (currentUser.role === 'super_admin') {
            return [
                'super_admin',
                'admin',
                'security_supervisor',
                'department_officer',
                'gate_operator'
            ];
        }
        if (currentUser.role === 'admin') {
            return [
                'department_officer',
                'gate_operator'
            ];
        }
        return [];
    };

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>User Management</h2>
                <Button variant="primary" onClick={() => setShowModal(true)}>
                    <FaUserPlus /> Add New User
                </Button>
            </div>

            {currentUser.role === 'admin' && (
                <Alert variant="info" className="mb-4">
                    <strong>Note:</strong> As an Admin, you can only create Gate Operators and Department Officers.
                </Alert>
            )}

            <Card>
                <Card.Body>
                    <Table responsive hover>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Department/Gate</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(user => (
                                <tr key={user._id}>
                                    <td>{user.name}</td>
                                    <td>{user.email}</td>
                                    <td>{getRoleBadge(user.role)}</td>
                                    <td>
                                        {user.department?.name || user.gate?.gateNumber || 'N/A'}
                                    </td>
                                    <td>
                                        <Badge bg={user.isActive ? 'success' : 'danger'}>
                                            {user.isActive ? 'Active' : 'Inactive'}
                                        </Badge>
                                    </td>
                                    <td>
                                        <div className="d-flex gap-2">
                                            <Button
                                                size="sm"
                                                variant="outline-primary"
                                                onClick={() => handleEdit(user)}
                                                disabled={user.role === 'super_admin' && currentUser.role !== 'super_admin'}
                                            >
                                                <FaEdit />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={user.isActive ? 'warning' : 'success'}
                                                onClick={() => toggleUserStatus(user._id, user.isActive)}
                                                disabled={user._id === currentUser.id}
                                            >
                                                {user.isActive ? <FaToggleOff /> : <FaToggleOn />}
                                            </Button>
                                            {currentUser.role === 'super_admin' && user._id !== currentUser.id && (
                                                <Button
                                                    size="sm"
                                                    variant="outline-danger"
                                                    onClick={() => handleDelete(user._id)}
                                                >
                                                    <FaTrash />
                                                </Button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </Card.Body>
            </Card>

            {/* Add/Edit User Modal */}
            <Modal show={showModal} onHide={() => {
                setShowModal(false);
                setEditingUser(null);
                setFormData({
                    name: '',
                    email: '',
                    password: '',
                    role: 'gate_operator',
                    department: '',
                    gate: '',
                    phone: ''
                });
            }}>
                <Modal.Header closeButton>
                    <Modal.Title>{editingUser ? 'Edit User' : 'Add New User'}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Full Name *</Form.Label>
                            <Form.Control
                                value={formData.name}
                                onChange={(e) => setFormData({...formData, name: e.target.value})}
                                required
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Email *</Form.Label>
                            <Form.Control
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                required
                                disabled={!!editingUser}
                            />
                        </Form.Group>

                        {!editingUser && (
                            <Form.Group className="mb-3">
                                <Form.Label>Password *</Form.Label>
                                <Form.Control
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                                    required
                                    minLength={6}
                                />
                            </Form.Group>
                        )}

                        <Form.Group className="mb-3">
                            <Form.Label>Phone</Form.Label>
                            <Form.Control
                                value={formData.phone}
                                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                placeholder="Enter phone number"
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Role *</Form.Label>
                            <Form.Select
                                value={formData.role}
                                onChange={(e) => setFormData({...formData, role: e.target.value})}
                                required
                            >
                                {getAllowedRoles().map(role => (
                                    <option key={role} value={role}>
                                        {role.replace('_', ' ').toUpperCase()}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>

                        {formData.role === 'department_officer' && (
                            <Form.Group className="mb-3">
                                <Form.Label>Department *</Form.Label>
                                <Form.Select
                                    value={formData.department}
                                    onChange={(e) => setFormData({...formData, department: e.target.value})}
                                    required
                                >
                                    <option value="">Select Department</option>
                                    {departments.map(dept => (
                                        <option key={dept._id} value={dept._id}>
                                            {dept.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        )}

                        {['gate_operator', 'security_supervisor'].includes(formData.role) && (
                            <Form.Group className="mb-3">
                                <Form.Label>Gate *</Form.Label>
                                <Form.Select
                                    value={formData.gate}
                                    onChange={(e) => setFormData({...formData, gate: e.target.value})}
                                    required
                                >
                                    <option value="">Select Gate</option>
                                    {gates.map(gate => (
                                        <option key={gate._id} value={gate._id}>
                                            {gate.gateNumber} - {gate.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowModal(false)}>
                            Cancel
                        </Button>
                        <Button variant="primary" type="submit" disabled={loading}>
                            {loading ? 'Processing...' : editingUser ? 'Update User' : 'Create User'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </div>
    );
};

export default UserManagement;