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
    Modal,
    Spinner,
    Alert,
    Tabs,
    Tab
} from 'react-bootstrap';
import {
    FaCheck,
    FaTimes,
    FaEye,
    FaClock,
    FaCalendarCheck,
    FaUserCheck,
    FaUserTimes,
    FaFilter
} from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';

const ApprovalsDashboard = () => {
    const { user } = useAuth();
    const [pendingRequests, setPendingRequests] = useState([]);
    const [approvedRequests, setApprovedRequests] = useState([]);
    const [rejectedRequests, setRejectedRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [approvalNote, setApprovalNote] = useState('');
    const [rejectionNote, setRejectionNote] = useState('');
    const [activeTab, setActiveTab] = useState('pending');

    useEffect(() => {
        fetchApprovalRequests();
    }, []);

    const fetchApprovalRequests = async () => {
        setLoading(true);
        try {
            // Fetch all visitors with approval status
            const { data } = await axios.get('http://localhost:5000/api/visitors', {
                params: { 
                    department: user.department?._id || user.department,
                    visitType: 'pre_approved'
                }
            });
            
            const visitors = data.visitors || [];
            
            setPendingRequests(visitors.filter(v => v.status === 'pending_approval'));
            setApprovedRequests(visitors.filter(v => v.status === 'pre_approved'));
            setRejectedRequests(visitors.filter(v => 
                v.status === 'completed' && v.visitType === 'pre_approved' && v.notes?.includes('rejected')
            ));
        } catch (error) {
            console.error('Failed to fetch approval requests:', error);
            toast.error('Failed to load approval requests');
        }
        setLoading(false);
    };

    const handleApprove = async () => {
        if (!selectedRequest || !approvalNote.trim()) {
            toast.warning('Please provide approval notes');
            return;
        }

        try {
            await axios.post(`http://localhost:5000/api/visitors/pre-approval/${selectedRequest.visitorId}`, {
                action: 'approve',
                notes: approvalNote
            });
            
            toast.success('Request approved successfully');
            setShowApproveModal(false);
            setSelectedRequest(null);
            setApprovalNote('');
            fetchApprovalRequests();
        } catch (error) {
            toast.error('Failed to approve request');
        }
    };

    const handleReject = async () => {
        if (!selectedRequest || !rejectionNote.trim()) {
            toast.warning('Please provide rejection reason');
            return;
        }

        try {
            await axios.post(`http://localhost:5000/api/visitors/pre-approval/${selectedRequest.visitorId}`, {
                action: 'reject',
                notes: rejectionNote
            });
            
            toast.success('Request rejected successfully');
            setShowRejectModal(false);
            setSelectedRequest(null);
            setRejectionNote('');
            fetchApprovalRequests();
        } catch (error) {
            toast.error('Failed to reject request');
        }
    };

    const openApproveModal = (request) => {
        setSelectedRequest(request);
        setApprovalNote(`Approved for meeting with ${request.officerToMeet}`);
        setShowApproveModal(true);
    };

    const openRejectModal = (request) => {
        setSelectedRequest(request);
        setRejectionNote('');
        setShowRejectModal(true);
    };

    const getStatusBadge = (status) => {
        const variants = {
            'pending_approval': 'warning',
            'pre_approved': 'success',
            'rejected': 'danger'
        };
        return <Badge bg={variants[status] || 'secondary'}>{status.replace('_', ' ')}</Badge>;
    };

    return (
        <Container fluid>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>Approvals Dashboard</h2>
                <Button variant="primary" onClick={fetchApprovalRequests}>
                    Refresh
                </Button>
            </div>

            {/* Stats */}
            <Row className="mb-4">
                <Col md={4}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Pending Approval</Card.Title>
                            <h2 className="text-warning">{pendingRequests.length}</h2>
                            <small className="text-muted">
                                <FaClock className="me-1" />
                                Awaiting your decision
                            </small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={4}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Approved</Card.Title>
                            <h2 className="text-success">{approvedRequests.length}</h2>
                            <small className="text-muted">
                                <FaCalendarCheck className="me-1" />
                                Scheduled visits
                            </small>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={4}>
                    <Card className="text-center">
                        <Card.Body>
                            <Card.Title>Rejected</Card.Title>
                            <h2 className="text-danger">{rejectedRequests.length}</h2>
                            <small className="text-muted">
                                <FaUserTimes className="me-1" />
                                Not approved
                            </small>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Tabs */}
            <Tabs activeKey={activeTab} onSelect={k => setActiveTab(k)} className="mb-4">
                <Tab eventKey="pending" title={`Pending (${pendingRequests.length})`}>
                    {renderRequestsTable(pendingRequests, 'pending')}
                </Tab>
                <Tab eventKey="approved" title={`Approved (${approvedRequests.length})`}>
                    {renderRequestsTable(approvedRequests, 'approved')}
                </Tab>
                <Tab eventKey="rejected" title={`Rejected (${rejectedRequests.length})`}>
                    {renderRequestsTable(rejectedRequests, 'rejected')}
                </Tab>
            </Tabs>

            {/* Approve Modal */}
            <Modal show={showApproveModal} onHide={() => setShowApproveModal(false)}>
                <Modal.Header closeButton className="bg-success text-white">
                    <Modal.Title>
                        <FaCheck className="me-2" />
                        Approve Visitor Request
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedRequest && (
                        <>
                            <p><strong>Visitor:</strong> {selectedRequest.name}</p>
                            <p><strong>Purpose:</strong> {selectedRequest.purpose}</p>
                            <p><strong>Officer:</strong> {selectedRequest.officerToMeet}</p>
                            <p><strong>Requested Date:</strong> {selectedRequest.visitDate ? format(new Date(selectedRequest.visitDate), 'dd/MM/yyyy') : 'N/A'}</p>
                            
                            <Form.Group className="mt-3">
                                <Form.Label>Approval Notes *</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    placeholder="Add notes about this approval..."
                                    value={approvalNote}
                                    onChange={(e) => setApprovalNote(e.target.value)}
                                    required
                                />
                                <Form.Text className="text-muted">
                                    These notes will be visible to gate operators.
                                </Form.Text>
                            </Form.Group>
                        </>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowApproveModal(false)}>
                        Cancel
                    </Button>
                    <Button 
                        variant="success" 
                        onClick={handleApprove}
                        disabled={!approvalNote.trim()}
                    >
                        <FaCheck className="me-2" />
                        Approve Request
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Reject Modal */}
            <Modal show={showRejectModal} onHide={() => setShowRejectModal(false)}>
                <Modal.Header closeButton className="bg-danger text-white">
                    <Modal.Title>
                        <FaTimes className="me-2" />
                        Reject Visitor Request
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedRequest && (
                        <>
                            <Alert variant="warning">
                                <strong>Warning:</strong> This action cannot be undone.
                            </Alert>
                            
                            <p><strong>Visitor:</strong> {selectedRequest.name}</p>
                            <p><strong>Purpose:</strong> {selectedRequest.purpose}</p>
                            
                            <Form.Group className="mt-3">
                                <Form.Label>Rejection Reason *</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    placeholder="Provide reason for rejection..."
                                    value={rejectionNote}
                                    onChange={(e) => setRejectionNote(e.target.value)}
                                    required
                                />
                                <Form.Text className="text-muted">
                                    This reason will be sent to the visitor.
                                </Form.Text>
                            </Form.Group>
                        </>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowRejectModal(false)}>
                        Cancel
                    </Button>
                    <Button 
                        variant="danger" 
                        onClick={handleReject}
                        disabled={!rejectionNote.trim()}
                    >
                        <FaTimes className="me-2" />
                        Reject Request
                    </Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );

    function renderRequestsTable(requests, type) {
        if (loading) {
            return (
                <div className="text-center py-5">
                    <Spinner animation="border" />
                    <p className="mt-3">Loading requests...</p>
                </div>
            );
        }

        if (requests.length === 0) {
            return (
                <Alert variant="info" className="text-center">
                    No {type} requests found
                </Alert>
            );
        }

        return (
            <Card>
                <Card.Body>
                    <div className="table-responsive">
                        <Table hover>
                            <thead>
                                <tr>
                                    <th>Visitor</th>
                                    <th>Phone</th>
                                    <th>Purpose</th>
                                    <th>Officer</th>
                                    <th>Requested Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {requests.map(request => (
                                    <tr key={request._id}>
                                        <td>
                                            <strong>{request.name}</strong><br/>
                                            <small>{request.visitorId}</small>
                                        </td>
                                        <td>{request.phone}</td>
                                        <td>{request.purpose}</td>
                                        <td>{request.officerToMeet}</td>
                                        <td>
                                            {request.visitDate 
                                                ? format(new Date(request.visitDate), 'dd/MM/yyyy')
                                                : 'N/A'
                                            }
                                        </td>
                                        <td>{getStatusBadge(request.status)}</td>
                                        <td>
                                            <div className="d-flex gap-1">
                                                <Button
                                                    size="sm"
                                                    variant="outline-primary"
                                                    title="View Details"
                                                    onClick={() => {
                                                        setSelectedRequest(request);
                                                        toast.info(`Viewing ${request.name}'s request`);
                                                    }}
                                                >
                                                    <FaEye />
                                                </Button>
                                                
                                                {type === 'pending' && (
                                                    <>
                                                        <Button
                                                            size="sm"
                                                            variant="outline-success"
                                                            title="Approve"
                                                            onClick={() => openApproveModal(request)}
                                                        >
                                                            <FaUserCheck />
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="outline-danger"
                                                            title="Reject"
                                                            onClick={() => openRejectModal(request)}
                                                        >
                                                            <FaUserTimes />
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    </div>
                </Card.Body>
            </Card>
        );
    }
};

export default ApprovalsDashboard;