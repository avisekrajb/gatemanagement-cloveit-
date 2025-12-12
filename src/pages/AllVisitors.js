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
    Alert,
    Modal,
    ListGroup
} from 'react-bootstrap';
import {
    FaSearch,
    FaFilter,
    FaEye,
    FaPrint,
    FaDownload,
    FaSync,
    FaQrcode,
    FaUser,
    FaPhone,
    FaIdCard,
    FaBuilding,
    FaDoorClosed,
    FaCalendar,
    FaClock,
    FaStickyNote,
    FaMapMarkerAlt,
    FaCar,
    FaExclamationTriangle
} from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';
import { format, differenceInMinutes, formatDistanceToNow } from 'date-fns';

const AllVisitors = () => {
    const [visitors, setVisitors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('');
    const [stats, setStats] = useState({});
    const [showDetails, setShowDetails] = useState(false);
    const [selectedVisitor, setSelectedVisitor] = useState(null);
    const [visitorDetails, setVisitorDetails] = useState(null);
    const [loadingDetails, setLoadingDetails] = useState(false);

    useEffect(() => {
        fetchVisitors();
    }, [statusFilter, dateFilter]);

    const fetchVisitors = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            
            const params = {};
            if (searchTerm) params.search = searchTerm;
            if (statusFilter !== 'all') params.status = statusFilter;
            if (dateFilter) params.date = dateFilter;
            params.limit = 100;

            const { data } = await axios.get('http://localhost:5000/api/visitors', { 
                params,
                headers 
            });
            setVisitors(data.visitors || []);
            calculateStats(data.visitors || []);
        } catch (error) {
            console.error('Failed to fetch visitors:', error);
            toast.error('Failed to load visitors');
        }
        setLoading(false);
    };

    const calculateStats = (visitorList) => {
        const total = visitorList.length;
        const inProgress = visitorList.filter(v => v.status === 'in_progress').length;
        const completed = visitorList.filter(v => v.status === 'completed').length;
        const overdue = visitorList.filter(v => {
            if (v.status !== 'in_progress') return false;
            const entryTime = new Date(v.entryTime);
            const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
            return entryTime < sixHoursAgo;
        }).length;

        setStats({ total, inProgress, completed, overdue });
    };

    const handleSearch = (e) => {
        e.preventDefault();
        fetchVisitors();
    };

    const getStatusBadge = (status) => {
        const variants = {
            'in_progress': 'warning',
            'completed': 'success',
            'pre_approved': 'info',
            'pending_approval': 'secondary',
            'rejected': 'danger'
        };
        return <Badge bg={variants[status] || 'secondary'}>{status.replace('_', ' ').toUpperCase()}</Badge>;
    };

    const calculateDuration = (entryTime, exitTime) => {
        if (!entryTime) return 'N/A';
        
        const endTime = exitTime ? new Date(exitTime) : new Date();
        const minutes = differenceInMinutes(endTime, new Date(entryTime));
        
        if (minutes < 60) {
            return `${minutes}m`;
        }
        
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    };

    const formatDateTime = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return format(date, 'dd/MM/yyyy HH:mm');
    };

    const handleViewDetails = async (visitor) => {
        setSelectedVisitor(visitor);
        setLoadingDetails(true);
        setShowDetails(true);
        
        try {
            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            
            const { data } = await axios.get(
                `http://localhost:5000/api/visitors/${visitor.visitorId}`,
                { headers }
            );
            
            if (data.success) {
                setVisitorDetails(data.visitor);
            }
        } catch (error) {
            console.error('Failed to fetch visitor details:', error);
            toast.error('Failed to load visitor details');
            setVisitorDetails(visitor); // Use basic info if detailed fetch fails
        } finally {
            setLoadingDetails(false);
        }
    };

    const handleCheckInOut = async (visitorId, action) => {
        try {
            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            
            const endpoint = action === 'checkin' 
                ? `http://localhost:5000/api/visitors/${visitorId}/checkin`
                : `http://localhost:5000/api/visitors/${visitorId}/checkout`;
            
            const { data } = await axios.post(
                endpoint,
                {},
                { headers }
            );

            if (data.success) {
                toast.success(`Visitor ${action === 'checkin' ? 'checked in' : 'checked out'} successfully`);
                fetchVisitors(); // Refresh the list
                if (selectedVisitor?.visitorId === visitorId) {
                    setVisitorDetails(data.visitor);
                }
            }
        } catch (error) {
            console.error('Check in/out error:', error);
            toast.error(`Failed to ${action === 'checkin' ? 'check in' : 'check out'} visitor`);
        }
    };

    const exportToCSV = () => {
        const headers = ['Visitor ID', 'Name', 'Phone', 'Department', 'Gate', 'Entry Time', 'Exit Time', 'Duration', 'Status'];
        const csvData = visitors.map(visitor => [
            visitor.visitorId,
            visitor.name,
            visitor.phone,
            visitor.department?.name || 'N/A',
            visitor.gate?.gateNumber || 'N/A',
            visitor.entryTime ? format(new Date(visitor.entryTime), 'yyyy-MM-dd HH:mm') : 'N/A',
            visitor.exitTime ? format(new Date(visitor.exitTime), 'yyyy-MM-dd HH:mm') : 'N/A',
            calculateDuration(visitor.entryTime, visitor.exitTime),
            visitor.status
        ]);
        
        const csvContent = [
            headers.join(','),
            ...csvData.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `all_visitors_${format(new Date(), 'yyyyMMdd_HHmm')}.csv`;
        a.click();
    };

    const getVisitTypeBadge = (visitType) => {
        const variants = {
            'walkin': 'primary',
            'pre_approved': 'info',
            'emergency': 'danger'
        };
        return <Badge bg={variants[visitType] || 'secondary'}>{visitType.replace('_', ' ').toUpperCase()}</Badge>;
    };

    return (
        <Container fluid>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>All Visitors</h2>
                <div>
                    <Button variant="outline-primary" onClick={fetchVisitors} className="me-2">
                        <FaSync /> Refresh
                    </Button>
                    <Button variant="success" onClick={exportToCSV}>
                        <FaDownload /> Export CSV
                    </Button>
                </div>
            </div>

            {/* Stats Cards */}
            <Row className="mb-4">
                <Col md={3}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Total</Card.Title>
                            <h2>{stats.total || 0}</h2>
                            <small className="text-muted">All Visitors</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Active</Card.Title>
                            <h2 className="text-warning">{stats.inProgress || 0}</h2>
                            <small className="text-muted">Currently Inside</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Completed</Card.Title>
                            <h2 className="text-success">{stats.completed || 0}</h2>
                            <small className="text-muted">Visits Completed</small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Overdue</Card.Title>
                            <h2 className="text-danger">{stats.overdue || 0}</h2>
                            <small className="text-muted">Over 6 Hours</small>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Filters */}
            <Card className="mb-4">
                <Card.Body>
                    <Form onSubmit={handleSearch}>
                        <Row>
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Search</Form.Label>
                                    <InputGroup>
                                        <Form.Control
                                            placeholder="Search by ID, name, phone..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                        <Button type="submit" variant="primary">
                                            <FaSearch />
                                        </Button>
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group>
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                    >
                                        <option value="all">All Status</option>
                                        <option value="in_progress">In Progress</option>
                                        <option value="completed">Completed</option>
                                        <option value="pre_approved">Pre-Approved</option>
                                        <option value="pending_approval">Pending Approval</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group>
                                    <Form.Label>Date</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={dateFilter}
                                        onChange={(e) => setDateFilter(e.target.value)}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={2} className="d-flex align-items-end">
                                <Button
                                    variant="secondary"
                                    onClick={() => {
                                        setSearchTerm('');
                                        setStatusFilter('all');
                                        setDateFilter('');
                                    }}
                                    className="w-100"
                                >
                                    <FaFilter /> Clear Filters
                                </Button>
                            </Col>
                        </Row>
                    </Form>
                </Card.Body>
            </Card>

            {/* Visitors Table */}
            <Card>
                <Card.Body>
                    {loading ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" />
                            <p className="mt-3">Loading visitors...</p>
                        </div>
                    ) : visitors.length === 0 ? (
                        <Alert variant="info" className="text-center">
                            <FaSearch className="me-2" />
                            No visitors found. Try adjusting your filters.
                        </Alert>
                    ) : (
                        <div className="table-responsive">
                            <Table hover>
                                <thead>
                                    <tr>
                                        <th>Visitor ID</th>
                                        <th>Name</th>
                                        <th>Phone</th>
                                        <th>Department</th>
                                        <th>Gate</th>
                                        <th>Entry Time</th>
                                        <th>Duration</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visitors.map(visitor => (
                                        <tr key={visitor._id}>
                                            <td>
                                                <strong>{visitor.visitorId}</strong>
                                            </td>
                                            <td>
                                                <div className="d-flex align-items-center">
                                                    <FaUser className="me-2 text-muted" />
                                                    {visitor.name}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="d-flex align-items-center">
                                                    <FaPhone className="me-2 text-muted" />
                                                    {visitor.phone}
                                                </div>
                                            </td>
                                            <td>{visitor.department?.name || 'N/A'}</td>
                                            <td>{visitor.gate?.gateNumber || 'N/A'}</td>
                                            <td>
                                                {visitor.entryTime 
                                                    ? format(new Date(visitor.entryTime), 'dd/MM HH:mm')
                                                    : 'N/A'
                                                }
                                            </td>
                                            <td>
                                                {calculateDuration(visitor.entryTime, visitor.exitTime)}
                                            </td>
                                            <td>{getStatusBadge(visitor.status)}</td>
                                            <td>
                                                <div className="d-flex gap-1">
                                                    <Button
                                                        size="sm"
                                                        variant="outline-primary"
                                                        onClick={() => handleViewDetails(visitor)}
                                                        title="View Details"
                                                    >
                                                        <FaEye />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline-info"
                                                        title="QR Code"
                                                        onClick={() => {
                                                            if (visitor.qrCode) {
                                                                const qrWindow = window.open('');
                                                                qrWindow.document.write(`
                                                                    <html>
                                                                        <head>
                                                                            <title>QR Code - ${visitor.visitorId}</title>
                                                                            <style>
                                                                                body { 
                                                                                    font-family: Arial, sans-serif; 
                                                                                    text-align: center; 
                                                                                    padding: 40px; 
                                                                                    background: #f8f9fa;
                                                                                }
                                                                                .container { 
                                                                                    max-width: 400px; 
                                                                                    margin: 0 auto; 
                                                                                    background: white; 
                                                                                    padding: 30px; 
                                                                                    border-radius: 10px; 
                                                                                    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                                                                                }
                                                                                .qr-code { 
                                                                                    max-width: 300px; 
                                                                                    margin: 20px auto;
                                                                                }
                                                                                .print-btn {
                                                                                    margin-top: 20px; 
                                                                                    padding: 10px 30px;
                                                                                    background: #007bff;
                                                                                    color: white;
                                                                                    border: none;
                                                                                    border-radius: 5px;
                                                                                    cursor: pointer;
                                                                                    font-size: 16px;
                                                                                }
                                                                                .print-btn:hover {
                                                                                    background: #0056b3;
                                                                                }
                                                                            </style>
                                                                        </head>
                                                                        <body>
                                                                            <div class="container">
                                                                                <h2>${visitor.name}</h2>
                                                                                <p><strong>Visitor ID:</strong> ${visitor.visitorId}</p>
                                                                                <p><strong>Department:</strong> ${visitor.department?.name || 'N/A'}</p>
                                                                                <img src="${visitor.qrCode}" alt="QR Code" class="qr-code">
                                                                                <br>
                                                                                <button onclick="window.print()" class="print-btn">Print QR Code</button>
                                                                            </div>
                                                                        </body>
                                                                    </html>
                                                                `);
                                                            } else {
                                                                toast.info('QR Code not available');
                                                            }
                                                        }}
                                                    >
                                                        <FaQrcode />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline-success"
                                                        title="Print Pass"
                                                        onClick={() => {
                                                            const printWindow = window.open('', '_blank');
                                                            printWindow.document.write(`
                                                                <html>
                                                                    <head>
                                                                        <title>Visitor Pass - ${visitor.visitorId}</title>
                                                                        <style>
                                                                            body { font-family: Arial, sans-serif; padding: 20px; }
                                                                            .pass { border: 2px solid #333; padding: 20px; max-width: 400px; margin: 0 auto; }
                                                                            .header { text-align: center; margin-bottom: 20px; }
                                                                            .details { margin: 15px 0; }
                                                                            .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
                                                                        </style>
                                                                    </head>
                                                                    <body>
                                                                        <div class="pass">
                                                                            <div class="header">
                                                                                <h2>Visitor Pass</h2>
                                                                                <h3>${visitor.name}</h3>
                                                                            </div>
                                                                            <div class="details">
                                                                                <p><strong>ID:</strong> ${visitor.visitorId}</p>
                                                                                <p><strong>Department:</strong> ${visitor.department?.name || 'N/A'}</p>
                                                                                <p><strong>Officer:</strong> ${visitor.officerToMeet || 'N/A'}</p>
                                                                                <p><strong>Purpose:</strong> ${visitor.purpose || 'N/A'}</p>
                                                                                <p><strong>Valid Until:</strong> ${visitor.expectedExitTime ? format(new Date(visitor.expectedExitTime), 'dd/MM/yyyy HH:mm') : 'End of Day'}</p>
                                                                            </div>
                                                                            <div class="footer">
                                                                                <p>Generated on ${format(new Date(), 'dd/MM/yyyy HH:mm')}</p>
                                                                            </div>
                                                                        </div>
                                                                        <script>
                                                                            window.onload = function() {
                                                                                window.print();
                                                                                setTimeout(function() { window.close(); }, 1000);
                                                                            }
                                                                        </script>
                                                                    </body>
                                                                </html>
                                                            `);
                                                            printWindow.document.close();
                                                        }}
                                                    >
                                                        <FaPrint />
                                                    </Button>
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

            {/* Visitor Details Modal */}
            <Modal show={showDetails} onHide={() => setShowDetails(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>
                        <FaUser className="me-2" />
                        Visitor Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {loadingDetails ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" variant="primary" />
                            <p className="mt-3">Loading details...</p>
                        </div>
                    ) : visitorDetails ? (
                        <>
                            {/* Header */}
                            <div className="text-center mb-4">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <div>
                                        <h4 className="mb-0">{visitorDetails.name}</h4>
                                        <p className="text-muted mb-0">ID: {visitorDetails.visitorId}</p>
                                    </div>
                                    <div>
                                        {getStatusBadge(visitorDetails.status)}
                                        <Badge bg="info" className="ms-2">
                                            {visitorDetails.visitType?.replace('_', ' ') || 'Walk-in'}
                                        </Badge>
                                    </div>
                                </div>
                            </div>

                            {/* Basic Info */}
                            <Row className="mb-4">
                                <Col md={6}>
                                    <Card className="h-100">
                                        <Card.Body>
                                            <Card.Title>Basic Information</Card.Title>
                                            <ListGroup variant="flush">
                                                <ListGroup.Item className="d-flex align-items-center">
                                                    <FaUser className="me-3 text-primary" />
                                                    <div>
                                                        <small className="text-muted">Full Name</small>
                                                        <div>{visitorDetails.name}</div>
                                                    </div>
                                                </ListGroup.Item>
                                                <ListGroup.Item className="d-flex align-items-center">
                                                    <FaPhone className="me-3 text-primary" />
                                                    <div>
                                                        <small className="text-muted">Phone Number</small>
                                                        <div>{visitorDetails.phone}</div>
                                                    </div>
                                                </ListGroup.Item>
                                                <ListGroup.Item className="d-flex align-items-center">
                                                    <FaIdCard className="me-3 text-primary" />
                                                    <div>
                                                        <small className="text-muted">Citizenship No</small>
                                                        <div>{visitorDetails.citizenshipNo || 'Not provided'}</div>
                                                    </div>
                                                </ListGroup.Item>
                                                {visitorDetails.address && (
                                                    <ListGroup.Item className="d-flex align-items-center">
                                                        <FaMapMarkerAlt className="me-3 text-primary" />
                                                        <div>
                                                            <small className="text-muted">Address</small>
                                                            <div>{visitorDetails.address}</div>
                                                        </div>
                                                    </ListGroup.Item>
                                                )}
                                            </ListGroup>
                                        </Card.Body>
                                    </Card>
                                </Col>
                                
                                <Col md={6}>
                                    <Card className="h-100">
                                        <Card.Body>
                                            <Card.Title>Visit Details</Card.Title>
                                            <ListGroup variant="flush">
                                                <ListGroup.Item className="d-flex align-items-center">
                                                    <FaBuilding className="me-3 text-success" />
                                                    <div>
                                                        <small className="text-muted">Department</small>
                                                        <div>{visitorDetails.department?.name || 'N/A'}</div>
                                                    </div>
                                                </ListGroup.Item>
                                                <ListGroup.Item className="d-flex align-items-center">
                                                    <FaUser className="me-3 text-success" />
                                                    <div>
                                                        <small className="text-muted">Officer to Meet</small>
                                                        <div>{visitorDetails.officerToMeet || 'N/A'}</div>
                                                    </div>
                                                </ListGroup.Item>
                                                <ListGroup.Item className="d-flex align-items-center">
                                                    <FaDoorClosed className="me-3 text-success" />
                                                    <div>
                                                        <small className="text-muted">Gate</small>
                                                        <div>{visitorDetails.gate?.gateNumber || 'N/A'} - {visitorDetails.gate?.name || 'N/A'}</div>
                                                    </div>
                                                </ListGroup.Item>
                                                <ListGroup.Item className="d-flex align-items-center">
                                                    <FaStickyNote className="me-3 text-success" />
                                                    <div>
                                                        <small className="text-muted">Purpose</small>
                                                        <div>{visitorDetails.purpose || 'Not specified'}</div>
                                                    </div>
                                                </ListGroup.Item>
                                            </ListGroup>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            </Row>

                            {/* Timeline */}
                            <Card className="mb-4">
                                <Card.Body>
                                    <Card.Title className="d-flex align-items-center">
                                        <FaClock className="me-2" />
                                        Timeline
                                    </Card.Title>
                                    <Row>
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <small className="text-muted d-block">Entry Time</small>
                                                <strong>{formatDateTime(visitorDetails.entryTime)}</strong>
                                                {visitorDetails.entryTime && (
                                                    <div className="text-muted small">
                                                        {formatDistanceToNow(new Date(visitorDetails.entryTime), { addSuffix: true })}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="mb-3">
                                                <small className="text-muted d-block">Checked In By</small>
                                                <div>{visitorDetails.checkInBy?.name || 'N/A'}</div>
                                            </div>
                                        </Col>
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <small className="text-muted d-block">Exit Time</small>
                                                <strong>{visitorDetails.exitTime ? formatDateTime(visitorDetails.exitTime) : 'Still Active'}</strong>
                                                {visitorDetails.exitTime && (
                                                    <div className="text-muted small">
                                                        {formatDistanceToNow(new Date(visitorDetails.exitTime), { addSuffix: true })}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="mb-3">
                                                <small className="text-muted d-block">Checked Out By</small>
                                                <div>{visitorDetails.checkOutBy?.name || 'N/A'}</div>
                                            </div>
                                        </Col>
                                    </Row>
                                    <div className="mt-3 p-3 bg-light rounded">
                                        <div className="d-flex justify-content-between">
                                            <div>
                                                <small className="text-muted d-block">Visit Duration</small>
                                                <strong>{calculateDuration(visitorDetails.entryTime, visitorDetails.exitTime)}</strong>
                                            </div>
                                            {visitorDetails.expectedDuration && (
                                                <div>
                                                    <small className="text-muted d-block">Expected Duration</small>
                                                    <strong>{visitorDetails.expectedDuration}</strong>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </Card.Body>
                            </Card>

                            {/* Additional Information */}
                            <Card className="mb-4">
                                <Card.Body>
                                    <Card.Title>Additional Information</Card.Title>
                                    <Row>
                                        {visitorDetails.vehicleNumber && (
                                            <Col md={6} className="mb-2">
                                                <small className="text-muted d-block">Vehicle Number</small>
                                                <div className="d-flex align-items-center">
                                                    <FaCar className="me-2 text-muted" />
                                                    {visitorDetails.vehicleNumber}
                                                </div>
                                            </Col>
                                        )}
                                        {visitorDetails.vehicleType && (
                                            <Col md={6} className="mb-2">
                                                <small className="text-muted d-block">Vehicle Type</small>
                                                <div>{visitorDetails.vehicleType}</div>
                                            </Col>
                                        )}
                                        {visitorDetails.serviceCategory && (
                                            <Col md={6} className="mb-2">
                                                <small className="text-muted d-block">Service Category</small>
                                                <div>{visitorDetails.serviceCategory}</div>
                                            </Col>
                                        )}
                                        {visitorDetails.visitorType && (
                                            <Col md={6} className="mb-2">
                                                <small className="text-muted d-block">Visitor Type</small>
                                                <div>{visitorDetails.visitorType}</div>
                                            </Col>
                                        )}
                                    </Row>
                                    
                                    {visitorDetails.notes && (
                                        <div className="mt-3">
                                            <small className="text-muted d-block">Notes</small>
                                            <div className="p-3 bg-light rounded">
                                                {visitorDetails.notes.split('\n').map((note, index) => (
                                                    <div key={index}>{note}</div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {visitorDetails.isBlacklisted && (
                                        <Alert variant="danger" className="mt-3">
                                            <FaExclamationTriangle className="me-2" />
                                            <strong>This visitor is blacklisted!</strong>
                                            {visitorDetails.blacklistReason && (
                                                <div className="mt-1">Reason: {visitorDetails.blacklistReason}</div>
                                            )}
                                        </Alert>
                                    )}
                                </Card.Body>
                            </Card>

                            {/* Action Buttons */}
                            <div className="d-flex gap-2 justify-content-end">
                                {visitorDetails.status === 'pre_approved' && (
                                    <Button 
                                        variant="primary"
                                        onClick={() => handleCheckInOut(visitorDetails.visitorId, 'checkin')}
                                    >
                                        Check In Visitor
                                    </Button>
                                )}
                                
                                {visitorDetails.status === 'in_progress' && (
                                    <Button 
                                        variant="warning"
                                        onClick={() => handleCheckInOut(visitorDetails.visitorId, 'checkout')}
                                    >
                                        Check Out Visitor
                                    </Button>
                                )}
                                
                                <Button 
                                    variant="outline-info"
                                    onClick={() => {
                                        if (visitorDetails.qrCode) {
                                            const qrWindow = window.open('');
                                            qrWindow.document.write(`
                                                <html>
                                                    <head><title>QR Code - ${visitorDetails.visitorId}</title></head>
                                                    <body style="text-align: center; padding: 20px;">
                                                        <h2>${visitorDetails.name}</h2>
                                                        <p>Visitor ID: ${visitorDetails.visitorId}</p>
                                                        <img src="${visitorDetails.qrCode}" alt="QR Code" style="max-width: 300px;">
                                                        <br>
                                                        <button onclick="window.print()" style="margin-top: 20px; padding: 10px 20px;">Print QR Code</button>
                                                    </body>
                                                </html>
                                            `);
                                        } else {
                                            toast.info('QR Code not available');
                                        }
                                    }}
                                >
                                    <FaQrcode /> View QR Code
                                </Button>
                                
                                <Button 
                                    variant="outline-secondary"
                                    onClick={() => setShowDetails(false)}
                                >
                                    Close
                                </Button>
                            </div>
                        </>
                    ) : (
                        <Alert variant="warning">
                            Unable to load visitor details.
                        </Alert>
                    )}
                </Modal.Body>
            </Modal>
        </Container>
    );
};

export default AllVisitors;