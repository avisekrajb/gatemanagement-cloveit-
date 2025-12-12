import React, { useState, useEffect } from 'react';
import {
    Container,
    Card,
    Table,
    Button,
    Form,
    Row,
    Col,
    Badge,
    InputGroup,
    Spinner,
    Alert
} from 'react-bootstrap';
import {
    FaSearch,
    FaFilter,
    FaEye,
    FaUserCheck,
    FaUserTimes,
    FaBuilding,
    FaUsers
} from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';
import { format, differenceInMinutes } from 'date-fns';
import { useAuth } from '../context/AuthContext';

const DepartmentVisitors = () => {
    const { user } = useAuth();
    const [visitors, setVisitors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [department, setDepartment] = useState(null);
    const [stats, setStats] = useState({});
    const [officers, setOfficers] = useState([]);

    useEffect(() => {
        if (user?.department) {
            fetchDepartmentData();
        }
    }, [user?.department, statusFilter]);

    const fetchDepartmentData = async () => {
        setLoading(true);
        try {
            // Fetch department details
            const deptResponse = await axios.get('http://localhost:5000/api/departments');
            const userDept = deptResponse.data.departments?.find(d => d._id === user.department?._id || d._id === user.department);
            setDepartment(userDept);

            // Fetch department visitors - CORRECTED ENDPOINT
            const params = { 
                department: user.department?._id || user.department,
                limit: 100 
            };
            if (statusFilter !== 'all') params.status = statusFilter;
            if (searchTerm) params.search = searchTerm;

            const visitorsResponse = await axios.get('http://localhost:5000/api/visitors', { params });
            setVisitors(visitorsResponse.data.visitors || []);
            calculateStats(visitorsResponse.data.visitors || []);

            // Fetch department officers - CORRECTED ENDPOINT
            if (userDept) {
                // Use the users endpoint to get officers in the department
                const officersResponse = await axios.get('http://localhost:5000/api/users', {
                    params: { 
                        department: userDept._id,
                        role: 'officer'
                    }
                });
                setOfficers(officersResponse.data.users || []);
            }
        } catch (error) {
            console.error('Failed to fetch department data:', error);
            toast.error('Failed to load department data');
        }
        setLoading(false);
    };

    const calculateStats = (visitorList) => {
        const total = visitorList.length;
        const inProgress = visitorList.filter(v => v.status === 'in_progress').length;
        const completed = visitorList.filter(v => v.status === 'completed').length;
        const pending = visitorList.filter(v => v.status === 'pending_approval').length;
        const preApproved = visitorList.filter(v => v.status === 'pre_approved').length;

        setStats({ total, inProgress, completed, pending, preApproved });
    };

    const handleSearch = (e) => {
        e.preventDefault();
        fetchDepartmentData();
    };

    const handleCheckOut = async (visitorId) => {
        try {
            await axios.post(`http://localhost:5000/api/visitors/${visitorId}/checkout`);
            toast.success('Visitor checked out successfully');
            fetchDepartmentData();
        } catch (error) {
            toast.error('Failed to check out visitor');
        }
    };

    const getStatusBadge = (status) => {
        const variants = {
            'in_progress': 'warning',
            'completed': 'success',
            'pending_approval': 'secondary',
            'pre_approved': 'info'
        };
        return <Badge bg={variants[status] || 'secondary'}>{status.replace('_', ' ')}</Badge>;
    };

    return (
        <Container fluid>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2>Department Visitors</h2>
                    {department && (
                        <p className="text-muted mb-0">
                            <FaBuilding className="me-2" />
                            {department.name} ({department.code})
                        </p>
                    )}
                </div>
                <Button variant="primary" onClick={fetchDepartmentData}>
                    Refresh
                </Button>
            </div>

            {/* Department Info */}
            {department && (
                <Card className="mb-4 bg-light">
                    <Card.Body>
                        <Row>
                            <Col md={8}>
                                <h5>{department.name}</h5>
                                <p className="mb-1">{department.description}</p>
                                <small className="text-muted">
                                    <FaUsers className="me-1" />
                                    {officers.length} officers
                                </small>
                            </Col>
                            <Col md={4} className="text-end">
                                <Badge bg="info" className="fs-6 p-2">
                                    Department Code: {department.code}
                                </Badge>
                            </Col>
                        </Row>
                    </Card.Body>
                </Card>
            )}

            {/* Stats */}
            <Row className="mb-4">
                <Col md={2}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Total</Card.Title>
                            <h2>{stats.total || 0}</h2>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={2}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Active</Card.Title>
                            <h2 className="text-warning">{stats.inProgress || 0}</h2>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={2}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Completed</Card.Title>
                            <h2 className="text-success">{stats.completed || 0}</h2>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Pending Approval</Card.Title>
                            <h2 className="text-secondary">{stats.pending || 0}</h2>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Pre-Approved</Card.Title>
                            <h2 className="text-info">{stats.preApproved || 0}</h2>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Filters */}
            <Card className="mb-4">
                <Card.Body>
                    <Form onSubmit={handleSearch}>
                        <Row>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Search Visitors</Form.Label>
                                    <InputGroup>
                                        <Form.Control
                                            placeholder="Search by visitor name, ID, or purpose..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                        <Button type="submit" variant="primary">
                                            <FaSearch />
                                        </Button>
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Status Filter</Form.Label>
                                    <Form.Select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                    >
                                        <option value="all">All Visitors</option>
                                        <option value="in_progress">Currently Inside</option>
                                        <option value="completed">Completed</option>
                                        <option value="pending_approval">Pending Approval</option>
                                        <option value="pre_approved">Pre-Approved</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={2} className="d-flex align-items-end">
                                <Button
                                    variant="outline-secondary"
                                    onClick={() => {
                                        setSearchTerm('');
                                        setStatusFilter('all');
                                        fetchDepartmentData();
                                    }}
                                    className="w-100"
                                >
                                    <FaFilter /> Clear
                                </Button>
                            </Col>
                        </Row>
                    </Form>
                </Card.Body>
            </Card>

            {/* Visitors Table */}
            <Card>
                <Card.Header>
                    <Card.Title>Department Visitors ({visitors.length})</Card.Title>
                </Card.Header>
                <Card.Body>
                    {loading ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" />
                            <p className="mt-3">Loading department visitors...</p>
                        </div>
                    ) : visitors.length === 0 ? (
                        <Alert variant="info" className="text-center">
                            No visitors found in your department
                        </Alert>
                    ) : (
                        <div className="table-responsive">
                            <Table hover>
                                <thead>
                                    <tr>
                                        <th>Visitor ID</th>
                                        <th>Name</th>
                                        <th>Purpose</th>
                                        <th>Officer to Meet</th>
                                        <th>Entry Time</th>
                                        <th>Duration</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visitors.map(visitor => (
                                        <tr key={visitor._id}>
                                            <td>{visitor.visitorId}</td>
                                            <td>{visitor.name}</td>
                                            <td>{visitor.purpose}</td>
                                            <td>{visitor.officerToMeet}</td>
                                            <td>
                                                {visitor.entryTime 
                                                    ? format(new Date(visitor.entryTime), 'dd/MM HH:mm')
                                                    : 'N/A'
                                                }
                                            </td>
                                            <td>
                                                {visitor.entryTime 
                                                    ? `${differenceInMinutes(
                                                        visitor.exitTime ? new Date(visitor.exitTime) : new Date(),
                                                        new Date(visitor.entryTime)
                                                    )}m`
                                                    : 'N/A'
                                                }
                                            </td>
                                            <td>{getStatusBadge(visitor.status)}</td>
                                            <td>
                                                <div className="d-flex gap-1">
                                                    <Button
                                                        size="sm"
                                                        variant="outline-primary"
                                                        href={`/visitor/checkinout?search=${visitor.visitorId}`}
                                                        title="View Details"
                                                    >
                                                        <FaEye />
                                                    </Button>
                                                    {visitor.status === 'in_progress' && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline-danger"
                                                            onClick={() => handleCheckOut(visitor.visitorId)}
                                                            title="Check Out"
                                                        >
                                                            <FaUserTimes />
                                                        </Button>
                                                    )}
                                                    {visitor.status === 'pending_approval' && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline-success"
                                                            title="Approve"
                                                            onClick={() => {
                                                                toast.info('Approval functionality coming soon');
                                                            }}
                                                        >
                                                            <FaUserCheck />
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    )}
                </Card.Body>
            </Card>

            {/* Department Officers */}
            {officers.length > 0 && (
                <Card className="mt-4">
                    <Card.Header>
                        <Card.Title>Department Officers</Card.Title>
                    </Card.Header>
                    <Card.Body>
                        <Row>
                            {officers.map(officer => (
                                <Col md={4} key={officer._id} className="mb-3">
                                    <Card>
                                        <Card.Body>
                                            <h6>{officer.name}</h6>
                                            <p className="mb-1">
                                                <small>{officer.email}</small>
                                            </p>
                                            {officer.phone && (
                                                <p className="mb-0">
                                                    <small>Phone: {officer.phone}</small>
                                                </p>
                                            )}
                                        </Card.Body>
                                    </Card>
                                </Col>
                            ))}
                        </Row>
                    </Card.Body>
                </Card>
            )}
        </Container>
    );
};

export default DepartmentVisitors;