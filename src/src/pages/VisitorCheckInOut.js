import React, { useState, useEffect, useCallback } from 'react';
import { 
    Card, 
    Row, 
    Col, 
    Alert, 
    Button, 
    Badge,
    Table,
    Container,
    Spinner,
    InputGroup,
    Form
} from 'react-bootstrap';
import { FaQrcode, FaPrint, FaHistory, FaSearch, FaSignInAlt, FaSignOutAlt, FaRedo, FaUserPlus } from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';
import { format, differenceInMinutes } from 'date-fns';

const VisitorCheckInOut = () => {
    const [selectedVisitor, setSelectedVisitor] = useState(null);
    const [activeVisitors, setActiveVisitors] = useState([]);
    const [recentActivity, setRecentActivity] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchLoading, setSearchLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [stats, setStats] = useState({
        active: 0,
        overdue: 0,
        preApproved: 0,
        todayCount: 0
    });

    // Memoized fetch functions
    const fetchActiveVisitors = useCallback(async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/visitors', {
                params: { 
                    status: 'in_progress', 
                    limit: 10,
                    sort: '-entryTime'
                }
            });
            setActiveVisitors(data.visitors || []);
            // Update active count
            setStats(prev => ({
                ...prev,
                active: data.visitors?.length || 0
            }));
        } catch (error) {
            console.error('Failed to fetch active visitors:', error);
            toast.error('Failed to load active visitors');
        }
    }, []);

    const fetchRecentActivity = useCallback(async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/visitors', {
                params: { 
                    limit: 5, 
                    sort: '-updatedAt' 
                }
            });
            setRecentActivity(data.visitors || []);
        } catch (error) {
            console.error('Failed to fetch recent activity:', error);
        }
    }, []);

    const fetchStats = useCallback(async () => {
        try {
            // Fetch today's count
            const todayRes = await axios.get('http://localhost:5000/api/visitors', {
                params: { 
                    limit: 100 // Get more to calculate properly
                }
            });

            // Calculate today's visitors
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const todayVisitors = todayRes.data.visitors?.filter(visitor => 
                new Date(visitor.entryTime) >= today
            ) || [];

            // Calculate overdue visitors from active visitors
            const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
            const overdueCount = activeVisitors.filter(visitor => 
                new Date(visitor.entryTime) < sixHoursAgo
            ).length;

            // Fetch pre-approved
            const preApprovedRes = await axios.get('http://localhost:5000/api/visitors', {
                params: { status: 'pre_approved', limit: 1 }
            });

            setStats({
                active: activeVisitors.length,
                overdue: overdueCount,
                preApproved: preApprovedRes.data.visitors?.length || 0,
                todayCount: todayVisitors.length
            });
        } catch (error) {
            console.error('Failed to fetch stats:', error);
            // Set default values if API fails
            setStats({
                active: activeVisitors.length,
                overdue: 0,
                preApproved: 0,
                todayCount: 0
            });
        }
    }, [activeVisitors]);

    useEffect(() => {
        fetchActiveVisitors();
        fetchRecentActivity();
        
        // Set up auto-refresh every 30 seconds
        const interval = setInterval(() => {
            fetchActiveVisitors();
            fetchRecentActivity();
        }, 30000);

        return () => clearInterval(interval);
    }, [fetchActiveVisitors, fetchRecentActivity]);

    useEffect(() => {
        fetchStats();
    }, [activeVisitors, fetchStats]);

    const handleVisitorFound = (visitor) => {
        setSelectedVisitor(visitor);
        setSearchTerm('');
    };

    const handleDirectSearch = async () => {
        if (!searchTerm.trim()) {
            toast.warning('Please enter Visitor ID, Phone, or Name');
            return;
        }

        setSearchLoading(true);
        try {
            // Use search endpoint
            const { data } = await axios.get(`http://localhost:5000/api/visitors/search/${searchTerm}`);
            
            if (data.visitors && data.visitors.length > 0) {
                setSelectedVisitor(data.visitors[0]);
                toast.success('Visitor found!');
            } else {
                toast.error('No visitor found');
                setSelectedVisitor(null);
            }
        } catch (error) {
            console.error('Search error:', error);
            // Fallback to generic search
            try {
                const { data } = await axios.get('http://localhost:5000/api/visitors', {
                    params: { limit: 10 }
                });
                const filtered = data.visitors?.filter(visitor => 
                    visitor.visitorId?.includes(searchTerm) ||
                    visitor.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    visitor.phone?.includes(searchTerm)
                );
                
                if (filtered && filtered.length > 0) {
                    setSelectedVisitor(filtered[0]);
                    toast.success('Visitor found!');
                } else {
                    toast.error('No visitor found');
                    setSelectedVisitor(null);
                }
            } catch (fallbackError) {
                toast.error('Failed to search visitor');
                setSelectedVisitor(null);
            }
        }
        setSearchLoading(false);
    };

    const handleCheckIn = async () => {
        if (!selectedVisitor) return;

        setLoading(true);
        try {
            await axios.post(
                `http://localhost:5000/api/visitors/${selectedVisitor.visitorId}/checkin`
            );
            
            toast.success('Visitor checked in successfully');
            setSelectedVisitor(prev => ({ 
                ...prev, 
                status: 'in_progress',
                entryTime: new Date().toISOString()
            }));
            
            // Refresh data
            await Promise.all([
                fetchActiveVisitors(),
                fetchRecentActivity()
            ]);
            
        } catch (error) {
            console.error('Check-in error:', error);
            toast.error(error.response?.data?.error || 'Check-in failed');
        }
        setLoading(false);
    };

    const handleCheckOut = async () => {
        if (!selectedVisitor) return;

        setLoading(true);
        try {
            await axios.post(
                `http://localhost:5000/api/visitors/${selectedVisitor.visitorId}/checkout`
            );
            
            toast.success('Visitor checked out successfully');
            setSelectedVisitor(prev => ({ 
                ...prev, 
                status: 'completed',
                exitTime: new Date().toISOString()
            }));
            
            // Refresh data
            await Promise.all([
                fetchActiveVisitors(),
                fetchRecentActivity()
            ]);
            
        } catch (error) {
            console.error('Check-out error:', error);
            toast.error(error.response?.data?.error || 'Check-out failed');
        }
        setLoading(false);
    };

    const calculateDuration = (entryTime) => {
        if (!entryTime) return 'N/A';
        
        const entry = new Date(entryTime);
        const now = new Date();
        const minutes = differenceInMinutes(now, entry);
        
        if (minutes < 60) {
            return `${minutes} minutes`;
        }
        
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        
        if (remainingMinutes === 0) {
            return `${hours} hour${hours > 1 ? 's' : ''}`;
        }
        
        return `${hours}h ${remainingMinutes}m`;
    };

    const getStatusBadge = (status) => {
        const variants = {
            'in_progress': 'warning',
            'completed': 'success',
            'overdue': 'danger',
            'pre_approved': 'info',
            'pending_approval': 'secondary'
        };
        return <Badge bg={variants[status] || 'secondary'}>{status?.replace('_', ' ') || 'Unknown'}</Badge>;
    };

    const refreshAll = async () => {
        setSearchLoading(true);
        try {
            await Promise.all([
                fetchActiveVisitors(),
                fetchRecentActivity()
            ]);
            toast.success('Data refreshed');
        } catch (error) {
            toast.error('Failed to refresh data');
        }
        setSearchLoading(false);
    };

    const getQuickActions = () => [
        { 
            label: 'Register New Visitor', 
            icon: <FaUserPlus className="me-2" />,
            href: '/visitor/register',
            variant: 'primary'
        },
        { 
            label: 'Refresh Active List', 
            icon: <FaRedo className="me-2" />,
            onClick: fetchActiveVisitors,
            variant: 'warning'
        },
        { 
            label: 'View All Visitors', 
            icon: <FaHistory className="me-2" />,
            href: '/visitor/all',
            variant: 'info'
        }
    ];

    return (
        <Container fluid>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>Visitor Check-In / Check-Out</h2>
                <Button 
                    variant="outline-primary" 
                    onClick={refreshAll}
                    disabled={searchLoading}
                >
                    <FaRedo className={`me-2 ${searchLoading ? 'fa-spin' : ''}`} />
                    {searchLoading ? 'Refreshing...' : 'Refresh All'}
                </Button>
            </div>
            
            <Row>
                <Col lg={8}>
                    <Card className="mb-4">
                        <Card.Body>
                            <Card.Title className="mb-4">
                                <FaQrcode className="me-2" />
                                Search Visitor
                            </Card.Title>
                            
                            <Alert variant="info" className="mb-4">
                                <strong>Search by:</strong>
                                <ul className="mb-0 mt-2">
                                    <li>Visitor ID (e.g., VIS1645632123456)</li>
                                    <li>Phone number (e.g., 9841234567)</li>
                                    <li>Full name (e.g., Ram Bahadur)</li>
                                </ul>
                            </Alert>

                            {/* Search Input */}
                            <Row className="mb-4">
                                <Col md={8}>
                                    <InputGroup>
                                        <Form.Control
                                            placeholder="Enter Visitor ID, Phone, or Name"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            onKeyPress={(e) => e.key === 'Enter' && handleDirectSearch()}
                                        />
                                        <Button 
                                            variant="primary" 
                                            onClick={handleDirectSearch}
                                            disabled={searchLoading}
                                        >
                                            {searchLoading ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-2" />
                                                    Searching...
                                                </>
                                            ) : (
                                                <>
                                                    <FaSearch className="me-2" />
                                                    Search
                                                </>
                                            )}
                                        </Button>
                                    </InputGroup>
                                </Col>
                            </Row>

                            {/* Selected Visitor Details */}
                            {selectedVisitor && (
                                <Card className="mt-4 border-primary">
                                    <Card.Body>
                                        <div className="d-flex justify-content-between align-items-start">
                                            <div>
                                                <h5>{selectedVisitor.name}</h5>
                                                <p className="mb-1">
                                                    <strong>Visitor ID:</strong> {selectedVisitor.visitorId}
                                                </p>
                                                <p className="mb-1">
                                                    <strong>Phone:</strong> {selectedVisitor.phone}
                                                </p>
                                                <p className="mb-1">
                                                    <strong>Department:</strong> {selectedVisitor.department?.name || 'N/A'}
                                                </p>
                                                <p className="mb-1">
                                                    <strong>Officer:</strong> {selectedVisitor.officerToMeet}
                                                </p>
                                                <p className="mb-0">
                                                    <strong>Status:</strong> {getStatusBadge(selectedVisitor.status)}
                                                </p>
                                            </div>
                                            <div className="text-end">
                                                {selectedVisitor.entryTime && (
                                                    <p className="text-muted mb-2">
                                                        <small>
                                                            Entry: {format(new Date(selectedVisitor.entryTime), 'dd/MM/yyyy HH:mm')}
                                                        </small>
                                                    </p>
                                                )}
                                                {selectedVisitor.status === 'in_progress' && selectedVisitor.entryTime && (
                                                    <p className="text-warning mb-3">
                                                        <strong>Duration:</strong> {calculateDuration(selectedVisitor.entryTime)}
                                                    </p>
                                                )}
                                                {selectedVisitor.status === 'completed' && selectedVisitor.exitTime && (
                                                    <p className="text-success mb-3">
                                                        <small>Checked out: {format(new Date(selectedVisitor.exitTime), 'HH:mm')}</small>
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="d-flex gap-2 mt-3">
                                            {selectedVisitor.status === 'in_progress' ? (
                                                <Button
                                                    variant="danger"
                                                    onClick={handleCheckOut}
                                                    disabled={loading}
                                                    className="flex-fill"
                                                >
                                                    <FaSignOutAlt className="me-2" />
                                                    {loading ? 'Processing...' : 'Check Out Visitor'}
                                                </Button>
                                            ) : selectedVisitor.status === 'completed' ? (
                                                <Alert variant="success" className="flex-fill mb-0 py-2">
                                                    Visitor already checked out
                                                </Alert>
                                            ) : (
                                                <Button
                                                    variant="success"
                                                    onClick={handleCheckIn}
                                                    disabled={loading}
                                                    className="flex-fill"
                                                >
                                                    <FaSignInAlt className="me-2" />
                                                    {loading ? 'Processing...' : 'Check In Visitor'}
                                                </Button>
                                            )}
                                            
                                            <Button variant="outline-primary">
                                                <FaPrint className="me-2" /> Print Pass
                                            </Button>
                                            
                                            <Button variant="outline-info">
                                                <FaQrcode className="me-2" /> View QR
                                            </Button>
                                        </div>
                                    </Card.Body>
                                </Card>
                            )}
                        </Card.Body>
                    </Card>

                    {/* Active Visitors */}
                    <Card>
                        <Card.Header className="d-flex justify-content-between align-items-center">
                            <Card.Title>
                                <FaHistory className="me-2" />
                                Currently Active Visitors ({activeVisitors.length})
                            </Card.Title>
                            <Button 
                                variant="outline-primary" 
                                size="sm"
                                onClick={fetchActiveVisitors}
                            >
                                <FaRedo /> Refresh
                            </Button>
                        </Card.Header>
                        <Card.Body>
                            {activeVisitors.length === 0 ? (
                                <Alert variant="info">
                                    No active visitors at the moment.
                                </Alert>
                            ) : (
                                <div className="table-responsive">
                                    <Table hover>
                                        <thead>
                                            <tr>
                                                <th>Visitor ID</th>
                                                <th>Name</th>
                                                <th>Department</th>
                                                <th>Entry Time</th>
                                                <th>Duration</th>
                                                <th>Status</th>
                                                <th>Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {activeVisitors.map(visitor => (
                                                <tr key={visitor._id}>
                                                    <td>
                                                        <Button
                                                            variant="link"
                                                            className="p-0 text-decoration-none"
                                                            onClick={() => setSelectedVisitor(visitor)}
                                                        >
                                                            <strong>{visitor.visitorId}</strong>
                                                        </Button>
                                                    </td>
                                                    <td>{visitor.name}</td>
                                                    <td>{visitor.department?.name || 'N/A'}</td>
                                                    <td>
                                                        {visitor.entryTime 
                                                            ? format(new Date(visitor.entryTime), 'HH:mm')
                                                            : 'N/A'
                                                        }
                                                    </td>
                                                    <td>
                                                        <Badge bg={
                                                            calculateDuration(visitor.entryTime).includes('h') ? 
                                                            'warning' : 'info'
                                                        }>
                                                            {calculateDuration(visitor.entryTime)}
                                                        </Badge>
                                                    </td>
                                                    <td>{getStatusBadge(visitor.status)}</td>
                                                    <td>
                                                        <Button
                                                            size="sm"
                                                            variant="outline-danger"
                                                            onClick={() => {
                                                                setSelectedVisitor(visitor);
                                                                handleCheckOut();
                                                            }}
                                                            disabled={loading}
                                                        >
                                                            Check Out
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
                
                <Col lg={4}>
                    {/* Quick Actions */}
                    <Card className="mb-4">
                        <Card.Body>
                            <Card.Title className="mb-3">Quick Actions</Card.Title>
                            <div className="d-grid gap-2">
                                {getQuickActions().map((action, index) => (
                                    <Button 
                                        key={index}
                                        variant={action.variant} 
                                        size="lg"
                                        href={action.href}
                                        onClick={action.onClick}
                                        className="text-start"
                                    >
                                        {action.icon}
                                        {action.label}
                                    </Button>
                                ))}
                            </div>
                        </Card.Body>
                    </Card>

                    {/* Statistics */}
                    <Card className="mb-4">
                        <Card.Body>
                            <Card.Title className="mb-3">Today's Statistics</Card.Title>
                            <Row className="text-center">
                                <Col xs={6} className="mb-3">
                                    <div className="border rounded p-3">
                                        <h3 className="text-primary">{stats.active}</h3>
                                        <small className="text-muted">Active Now</small>
                                    </div>
                                </Col>
                                <Col xs={6} className="mb-3">
                                    <div className="border rounded p-3">
                                        <h3 className="text-warning">{stats.overdue}</h3>
                                        <small className="text-muted">Overdue</small>
                                    </div>
                                </Col>
                                <Col xs={6}>
                                    <div className="border rounded p-3">
                                        <h3 className="text-info">{stats.preApproved}</h3>
                                        <small className="text-muted">Pre-Approved</small>
                                    </div>
                                </Col>
                                <Col xs={6}>
                                    <div className="border rounded p-3">
                                        <h3 className="text-success">{stats.todayCount}</h3>
                                        <small className="text-muted">Today's Total</small>
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    {/* Recent Activity */}
                    <Card>
                        <Card.Body>
                            <Card.Title className="mb-3">
                                Recent Activity
                                <Button 
                                    variant="link" 
                                    size="sm" 
                                    className="float-end p-0"
                                    onClick={fetchRecentActivity}
                                >
                                    <FaRedo />
                                </Button>
                            </Card.Title>
                            <div className="list-group">
                                {recentActivity.slice(0, 5).map(visitor => (
                                    <div key={visitor._id} className="list-group-item border-0 px-0 py-2">
                                        <div className="d-flex w-100 justify-content-between align-items-center">
                                            <div>
                                                <small className="fw-bold d-block">{visitor.name}</small>
                                                <small className="text-muted">
                                                    {visitor.visitorId}
                                                </small>
                                            </div>
                                            <div className="text-end">
                                                {getStatusBadge(visitor.status)}
                                                <small className="d-block text-muted">
                                                    {format(new Date(visitor.updatedAt || visitor.entryTime), 'HH:mm')}
                                                </small>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {recentActivity.length === 0 && (
                                    <div className="text-center text-muted py-3">
                                        No recent activity
                                    </div>
                                )}
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default VisitorCheckInOut;