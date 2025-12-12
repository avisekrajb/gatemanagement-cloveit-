import React, { useState, useEffect } from 'react';
import { 
    Card, 
    Table, 
    Badge, 
    Button, 
    Modal, 
    Form, 
    Row, 
    Col,
    Container,
    Alert,
    Spinner
} from 'react-bootstrap';
import { 
    FaEdit, 
    FaTrash, 
    FaPlus, 
    FaUsers, 
    FaBuilding, 
    FaDoorOpen,
    FaUserCheck,
    FaChartLine,
    FaSync
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import axios from 'axios';
import { Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

const AdminPanel = () => {
    const [users, setUsers] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [gates, setGates] = useState([]);
    const [showUserModal, setShowUserModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [systemStats, setSystemStats] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');
    const [userRole, setUserRole] = useState('');
    const [visitorStats, setVisitorStats] = useState({
        totalVisitors: 0,
        activeVisitors: 0,
        completedVisitors: 0,
        todayVisitors: 0,
        last7Days: []
    });

    const [newUser, setNewUser] = useState({
        name: '',
        email: '',
        password: 'password123',
        role: 'gate_operator',
        department: '',
        gate: ''
    });

    // Get current user role
    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (user) {
            setUserRole(user.role);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            
            // Fetch all data in parallel
            const [usersRes, deptsRes, gatesRes, statsRes] = await Promise.all([
                axios.get('http://localhost:5000/api/auth/users', { headers }),
                axios.get('http://localhost:5000/api/departments', { headers }),
                axios.get('http://localhost:5000/api/gates', { headers }),
                // Try multiple endpoint formats
                axios.get('http://localhost:5000/api/visitors/dashboard/stats', { 
                    headers, 
                    params: { timeframe: 'today' }
                }).catch(() => 
                    axios.get('http://localhost:5000/api/visitors/dashboard-stats', { 
                        headers, 
                        params: { timeframe: 'today' }
                    }).catch(() => ({ data: { stats: {} } }))
                )
            ]);

            setUsers(usersRes.data.users || []);
            setDepartments(deptsRes.data.departments || []);
            setGates(gatesRes.data.gates || []);
            
            // Extract stats from response
            const visitorStats = statsRes.data?.stats || {};
            
            // Also fetch last 7 days data for chart
            const last7Days = await fetchLast7DaysStats(headers);
            
            // Set visitor stats
            setVisitorStats({
                totalVisitors: visitorStats.totalVisitors || visitorStats.total || 0,
                activeVisitors: visitorStats.activeVisitors || visitorStats.inProgress || 0,
                completedVisitors: visitorStats.completedVisitors || visitorStats.completed || 0,
                todayVisitors: visitorStats.todayVisitors || visitorStats.total || 0,
                last7Days
            });
            
            // Calculate overall system stats
            calculateSystemStats(
                usersRes.data.users || [],
                visitorStats,
                deptsRes.data.departments || [],
                gatesRes.data.gates || []
            );
            
        } catch (error) {
            console.error('Failed to fetch dashboard data:', error);
            if (error.response?.status === 401) {
                toast.error('Session expired. Please login again.');
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/login';
            } else {
                toast.error('Failed to load data. Please check backend server.');
                // Set empty stats as fallback
                setVisitorStats({
                    totalVisitors: 0,
                    activeVisitors: 0,
                    completedVisitors: 0,
                    todayVisitors: 0,
                    last7Days: []
                });
            }
        } finally {
            setLoading(false);
        }
    };

    const fetchLast7DaysStats = async (headers) => {
        try {
            const last7Days = [];
            const today = new Date();
            
            for (let i = 6; i >= 0; i--) {
                const date = new Date(today);
                date.setDate(date.getDate() - i);
                const dateStr = date.toISOString().split('T')[0];
                
                try {
                    const response = await axios.get('http://localhost:5000/api/visitors', {
                        headers,
                        params: { 
                            date: dateStr,
                            limit: 1 // Just need count
                        }
                    });
                    
                    const visitorsCount = response.data.total || response.data.visitors?.length || 0;
                    
                    last7Days.push({
                        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                        count: visitorsCount
                    });
                } catch (err) {
                    console.error(`Error fetching data for ${dateStr}:`, err);
                    last7Days.push({
                        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                        count: 0
                    });
                }
            }
            
            return last7Days;
        } catch (error) {
            console.error('Error fetching last 7 days stats:', error);
            return Array.from({ length: 7 }, (_, i) => ({
                date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                count: 0
            }));
        }
    };

    const calculateSystemStats = (usersList, visitorStats, depts, gateList) => {
        const activeUsers = usersList.filter(user => user.isActive).length;
        
        const stats = {
            activeUsers,
            totalDepartments: depts.length,
            totalGates: gateList.length,
            totalVisitors: visitorStats.totalVisitors || visitorStats.total || 0,
            todayVisitors: visitorStats.todayVisitors || visitorStats.total || 0,
            last7Days: visitorStats.last7Days || []
        };
        
        setSystemStats(stats);
    };

    const refreshData = () => {
        setLoading(true);
        fetchDashboardData();
        toast.info('Dashboard data refreshed');
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('token');
            const headers = { Authorization: `Bearer ${token}` };

            // Clean data before sending
            const userData = {
                ...newUser,
                department: newUser.department || null,
                gate: newUser.gate || null
            };

            const { data } = await axios.post(
                'http://localhost:5000/api/auth/register', 
                userData, 
                { headers }
            );

            if (data.success) {
                toast.success('User created successfully');
                setShowUserModal(false);
                setNewUser({
                    name: '',
                    email: '',
                    password: 'password123',
                    role: 'gate_operator',
                    department: '',
                    gate: ''
                });
                fetchDashboardData();
            }
        } catch (error) {
            console.error('Create user error:', error);
            if (error.response?.data?.error) {
                toast.error(error.response.data.error);
                if (error.response.data.details) {
                    error.response.data.details.forEach(detail => {
                        toast.error(detail);
                    });
                }
            } else {
                toast.error('Failed to create user');
            }
        }
    };

    const toggleUserStatus = async (userId, currentStatus) => {
        try {
            const token = localStorage.getItem('token');
            const headers = { Authorization: `Bearer ${token}` };
            
            const { data } = await axios.patch(
                `http://localhost:5000/api/auth/users/${userId}/toggle-status`,
                {},
                { headers }
            );
            
            if (data.success) {
                toast.success(data.message);
                fetchDashboardData();
            }
        } catch (error) {
            console.error('Toggle status error:', error);
            if (error.response?.data?.error) {
                toast.error(error.response.data.error);
            } else {
                toast.error('Failed to update user status');
            }
        }
    };

    const deleteUser = async (userId) => {
        if (!window.confirm('Are you sure you want to delete this user?')) return;
        
        try {
            const token = localStorage.getItem('token');
            const headers = { Authorization: `Bearer ${token}` };
            
            const { data } = await axios.delete(
                `http://localhost:5000/api/auth/users/${userId}`,
                { headers }
            );
            
            if (data.success) {
                toast.success('User deleted successfully');
                fetchDashboardData();
            }
        } catch (error) {
            console.error('Delete user error:', error);
            if (error.response?.data?.error) {
                toast.error(error.response.data.error);
            } else {
                toast.error('Failed to delete user');
            }
        }
    };

    const getRoleBadge = (role) => {
        const colors = {
            'gate_operator': 'primary',
            'department_officer': 'success',
            'admin': 'warning',
            'super_admin': 'danger',
            'security_supervisor': 'info'
        };
        return <Badge bg={colors[role] || 'secondary'}>{role.replace('_', ' ').toUpperCase()}</Badge>;
    };

    const handleRoleChange = (role) => {
        setNewUser({
            ...newUser,
            role,
            department: role !== 'department_officer' ? '' : newUser.department,
            gate: role !== 'gate_operator' ? '' : newUser.gate
        });
    };

    // Check if user has admin permissions
    const hasAdminAccess = ['admin', 'super_admin'].includes(userRole);

    if (!hasAdminAccess) {
        return (
            <Container className="text-center py-5">
                <Alert variant="danger">
                    <h4>Access Denied</h4>
                    <p>You don't have permission to access the admin panel.</p>
                    <Button variant="primary" href="/dashboard">
                        Go to Dashboard
                    </Button>
                </Alert>
            </Container>
        );
    }

    if (loading) {
        return (
            <Container className="text-center py-5">
                <Spinner animation="border" role="status">
                    <span className="visually-hidden">Loading...</span>
                </Spinner>
                <p className="mt-3">Loading admin panel...</p>
            </Container>
        );
    }

    return (
        <Container fluid>
            <h2 className="mb-4 d-flex justify-content-between align-items-center">
                <span>Admin Dashboard</span>
                <Button variant="outline-primary" size="sm" onClick={refreshData}>
                    <FaSync className="me-2" />
                    Refresh
                </Button>
            </h2>

            {/* System Overview Cards */}
            <Row className="mb-4">
                <Col md={3}>
                    <Card>
                        <Card.Body className="text-center">
                            <FaUsers size={30} className="text-primary mb-2" />
                            <Card.Title>Total Visitors</Card.Title>
                            <h2>{visitorStats.totalVisitors}</h2>
                            <small className="text-muted">Today: {visitorStats.todayVisitors}</small>
                        </Card.Body>
                    </Card>
                </Col>
                
                <Col md={3}>
                    <Card>
                        <Card.Body className="text-center">
                            <FaUserCheck size={30} className="text-success mb-2" />
                            <Card.Title>Active Visitors</Card.Title>
                            <h2>{visitorStats.activeVisitors}</h2>
                            <small className="text-muted">In Progress</small>
                        </Card.Body>
                    </Card>
                </Col>
                
                <Col md={3}>
                    <Card>
                        <Card.Body className="text-center">
                            <FaBuilding size={30} className="text-warning mb-2" />
                            <Card.Title>Departments</Card.Title>
                            <h2>{departments.length}</h2>
                            <small className="text-muted">Active: {departments.filter(d => d.isActive).length}</small>
                        </Card.Body>
                    </Card>
                </Col>
                
                <Col md={3}>
                    <Card>
                        <Card.Body className="text-center">
                            <FaDoorOpen size={30} className="text-info mb-2" />
                            <Card.Title>Gates</Card.Title>
                            <h2>{gates.length}</h2>
                            <small className="text-muted">Active: {gates.filter(g => g.isActive).length}</small>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Tabs Navigation */}
            <div className="mb-4">
                <Button 
                    variant={activeTab === 'overview' ? 'primary' : 'outline-primary'} 
                    className="me-2"
                    onClick={() => setActiveTab('overview')}
                >
                    Overview
                </Button>
                <Button 
                    variant={activeTab === 'users' ? 'primary' : 'outline-primary'} 
                    className="me-2"
                    onClick={() => setActiveTab('users')}
                >
                    Users ({users.length})
                </Button>
                <Button 
                    variant={activeTab === 'departments' ? 'primary' : 'outline-primary'} 
                    className="me-2"
                    onClick={() => setActiveTab('departments')}
                >
                    Departments ({departments.length})
                </Button>
                <Button 
                    variant={activeTab === 'gates' ? 'primary' : 'outline-primary'}
                    onClick={() => setActiveTab('gates')}
                >
                    Gates ({gates.length})
                </Button>
            </div>

            {/* Content based on active tab */}
            {activeTab === 'overview' && (
                <Card className="mb-4">
                    <Card.Body>
                        <Card.Title>Visitor Trends (Last 7 Days)</Card.Title>
                        {visitorStats.last7Days && visitorStats.last7Days.length > 0 ? (
                            <Line 
                                data={{
                                    labels: visitorStats.last7Days.map(day => day.date),
                                    datasets: [{
                                        label: 'Visitors',
                                        data: visitorStats.last7Days.map(day => day.count),
                                        borderColor: 'rgb(75, 192, 192)',
                                        backgroundColor: 'rgba(75, 192, 192, 0.2)',
                                        tension: 0.4
                                    }]
                                }}
                                options={{
                                    responsive: true,
                                    plugins: {
                                        legend: {
                                            position: 'top',
                                        },
                                        title: {
                                            display: true,
                                            text: 'Daily Visitor Count'
                                        }
                                    }
                                }}
                                height={100}
                            />
                        ) : (
                            <Alert variant="info">
                                No visitor data available for chart.
                            </Alert>
                        )}
                    </Card.Body>
                </Card>
            )}

            {activeTab === 'users' && (
                <Card>
                    <Card.Header className="d-flex justify-content-between align-items-center">
                        <Card.Title>User Management</Card.Title>
                        <Button 
                            variant="primary" 
                            size="sm"
                            onClick={() => setShowUserModal(true)}
                        >
                            <FaPlus /> Add User
                        </Button>
                    </Card.Header>
                    <Card.Body>
                        {users.length === 0 ? (
                            <Alert variant="info">
                                No users found. Create your first user.
                            </Alert>
                        ) : (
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
                                                <Button
                                                    size="sm"
                                                    variant={user.isActive ? 'warning' : 'success'}
                                                    onClick={() => toggleUserStatus(user._id, user.isActive)}
                                                    className="me-2"
                                                >
                                                    {user.isActive ? 'Deactivate' : 'Activate'}
                                                </Button>
                                                {userRole === 'super_admin' && (
                                                    <Button
                                                        size="sm"
                                                        variant="danger"
                                                        onClick={() => deleteUser(user._id)}
                                                    >
                                                        <FaTrash />
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )}
                    </Card.Body>
                </Card>
            )}

            {activeTab === 'departments' && (
                <Card>
                    <Card.Header>
                        <Card.Title>Department Management</Card.Title>
                    </Card.Header>
                    <Card.Body>
                        {departments.length === 0 ? (
                            <Alert variant="info">
                                No departments found. Create departments first.
                            </Alert>
                        ) : (
                            <Row>
                                {departments.map(dept => (
                                    <Col md={6} lg={4} key={dept._id} className="mb-3">
                                        <Card>
                                            <Card.Body>
                                                <Card.Title>{dept.name}</Card.Title>
                                                <Card.Subtitle className="mb-2 text-muted">
                                                    Code: {dept.code}
                                                </Card.Subtitle>
                                                <p className="text-truncate">{dept.description}</p>
                                                <Badge bg={dept.isActive ? 'success' : 'danger'}>
                                                    {dept.isActive ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                ))}
                            </Row>
                        )}
                    </Card.Body>
                </Card>
            )}

            {activeTab === 'gates' && (
                <Card>
                    <Card.Header>
                        <Card.Title>Gate Management</Card.Title>
                    </Card.Header>
                    <Card.Body>
                        {gates.length === 0 ? (
                            <Alert variant="info">
                                No gates found. Create gates first.
                            </Alert>
                        ) : (
                            <Row>
                                {gates.map(gate => (
                                    <Col md={6} lg={4} key={gate._id} className="mb-3">
                                        <Card>
                                            <Card.Body>
                                                <Card.Title>{gate.name}</Card.Title>
                                                <Card.Subtitle className="mb-2 text-muted">
                                                    Gate No: {gate.gateNumber}
                                                </Card.Subtitle>
                                                <p>Location: {gate.location}</p>
                                                <p>Type: {gate.gateType}</p>
                                                <Badge bg={gate.isActive ? 'success' : 'danger'}>
                                                    {gate.isActive ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                ))}
                            </Row>
                        )}
                    </Card.Body>
                </Card>
            )}

            {/* Add User Modal */}
            <Modal show={showUserModal} onHide={() => setShowUserModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Add New User</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleCreateUser}>
                    <Modal.Body>
                        <Alert variant="info" className="mb-3">
                            Default password will be used if not specified. User will need to change it on first login.
                        </Alert>
                        
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Full Name *</Form.Label>
                                    <Form.Control
                                        value={newUser.name}
                                        onChange={(e) => setNewUser({...newUser, name: e.target.value})}
                                        required
                                        placeholder="Enter full name"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Email *</Form.Label>
                                    <Form.Control
                                        type="email"
                                        value={newUser.email}
                                        onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                                        required
                                        placeholder="Enter email address"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Password *</Form.Label>
                                    <Form.Control
                                        type="password"
                                        value={newUser.password}
                                        onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                                        required
                                        placeholder="Enter password"
                                    />
                                    <Form.Text className="text-muted">
                                        Minimum 6 characters
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Role *</Form.Label>
                                    <Form.Select
                                        value={newUser.role}
                                        onChange={(e) => handleRoleChange(e.target.value)}
                                        required
                                    >
                                        <option value="gate_operator">Gate Operator</option>
                                        <option value="department_officer">Department Officer</option>
                                        <option value="security_supervisor">Security Supervisor</option>
                                        {userRole === 'super_admin' && (
                                            <>
                                                <option value="admin">Admin</option>
                                                <option value="super_admin">Super Admin</option>
                                            </>
                                        )}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        {newUser.role === 'department_officer' && (
                            <Form.Group className="mb-3">
                                <Form.Label>Department</Form.Label>
                                <Form.Select
                                    value={newUser.department}
                                    onChange={(e) => setNewUser({...newUser, department: e.target.value})}
                                >
                                    <option value="">Select Department (Optional)</option>
                                    {departments.map(dept => (
                                        <option key={dept._id} value={dept._id}>
                                            {dept.name} ({dept.code})
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        )}

                        {newUser.role === 'gate_operator' && (
                            <Form.Group className="mb-3">
                                <Form.Label>Gate</Form.Label>
                                <Form.Select
                                    value={newUser.gate}
                                    onChange={(e) => setNewUser({...newUser, gate: e.target.value})}
                                >
                                    <option value="">Select Gate (Optional)</option>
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
                        <Button variant="secondary" onClick={() => setShowUserModal(false)}>
                            Cancel
                        </Button>
                        <Button variant="primary" type="submit">
                            Create User
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </Container>
    );
};

export default AdminPanel;