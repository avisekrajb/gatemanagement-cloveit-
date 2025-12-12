import React, { useState, useEffect } from 'react';
import {
    Card, Badge, Button, Modal, Form, Alert,
    ListGroup, Row, Col, Spinner
} from 'react-bootstrap';
import {
    FaExclamationTriangle, FaUserShield, FaCheckCircle,
    FaArrowUp, FaHistory, FaEye, FaCog
} from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { useAuth } from '../../context/AuthContext';

const EmergencyStatusManager = ({ emergencyId, onStatusUpdate }) => {
    const { user } = useAuth();
    const [emergency, setEmergency] = useState(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [statusHistory, setStatusHistory] = useState([]);
    const [formData, setFormData] = useState({
        status: '',
        notes: '',
        escalateTo: '',
        investigationDetails: ''
    });

    const STATUS_CONFIG = {
        pending: { color: 'warning', icon: <FaExclamationTriangle />, label: 'Pending Approval' },
        active: { color: 'danger', icon: <FaExclamationTriangle />, label: 'Active Emergency' },
        escalated: { color: 'dark', icon: <FaArrowUp />, label: 'Escalated' },
        under_investigation: { color: 'info', icon: <FaEye />, label: 'Under Investigation' },
        resolved: { color: 'success', icon: <FaCheckCircle />, label: 'Resolved' },
        closed: { color: 'secondary', icon: <FaCheckCircle />, label: 'Closed' }
    };

    // Who can update to which status based on role
    const ROLE_PERMISSIONS = {
        security_supervisor: ['pending', 'active', 'resolved'],
        senior_security_supervisor: ['pending', 'active', 'escalated', 'resolved'],
        security_manager: ['escalated', 'under_investigation', 'resolved'],
        admin: ['pending', 'active', 'escalated', 'resolved', 'closed'],
        super_admin: ['pending', 'active', 'escalated', 'under_investigation', 'resolved', 'closed']
    };

    useEffect(() => {
        if (emergencyId) {
            fetchEmergencyDetails();
        }
    }, [emergencyId]);

    const fetchEmergencyDetails = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`http://localhost:5000/api/emergency/${emergencyId}/details`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.data.success) {
                setEmergency(response.data.emergency);
            }
        } catch (error) {
            console.error('Error fetching emergency details:', error);
            toast.error('Failed to load emergency details');
        } finally {
            setLoading(false);
        }
    };

    const fetchStatusHistory = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`http://localhost:5000/api/emergency/${emergencyId}/status-history`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.data.success) {
                setStatusHistory(response.data.history);
            }
        } catch (error) {
            console.error('Error fetching status history:', error);
            toast.error('Failed to load status history');
        }
    };

    const handleStatusUpdate = async () => {
        if (!formData.status) {
            toast.error('Please select a status');
            return;
        }

        setUpdating(true);
        try {
            const token = localStorage.getItem('token');
            const response = await axios.put(
                `http://localhost:5000/api/emergency/${emergencyId}/status`,
                formData,
                { headers: { 'Authorization': `Bearer ${token}` } }
            );

            if (response.data.success) {
                toast.success(`Emergency status updated to ${formData.status}`);
                setShowStatusModal(false);
                setFormData({
                    status: '',
                    notes: '',
                    escalateTo: '',
                    investigationDetails: ''
                });
                
                // Refresh data
                fetchEmergencyDetails();
                if (onStatusUpdate) {
                    onStatusUpdate();
                }
            }
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to update status');
        } finally {
            setUpdating(false);
        }
    };

    const canUpdateStatus = (targetStatus) => {
        if (!user || !user.role) return false;
        
        const userPermissions = ROLE_PERMISSIONS[user.role] || [];
        return userPermissions.includes(targetStatus);
    };

    const getAvailableStatusOptions = () => {
        if (!user || !emergency) return [];
        
        const currentStatus = emergency.emergencyStatus || 'active';
        const userPermissions = ROLE_PERMISSIONS[user.role] || [];
        
        // Define valid transitions
        const validTransitions = {
            pending: ['active', 'closed'],
            active: ['escalated', 'resolved', 'under_investigation'],
            escalated: ['active', 'resolved', 'under_investigation'],
            under_investigation: ['resolved', 'escalated'],
            resolved: ['closed'],
            closed: []
        };

        const transitions = validTransitions[currentStatus] || [];
        
        // Filter by user permissions
        return transitions.filter(status => 
            userPermissions.includes(status)
        );
    };

    if (loading) {
        return (
            <div className="text-center py-4">
                <Spinner animation="border" />
                <p className="mt-2">Loading emergency status...</p>
            </div>
        );
    }

    if (!emergency) {
        return (
            <Alert variant="warning">
                Emergency details not available
            </Alert>
        );
    }

    const currentStatus = emergency.emergencyStatus || 'active';
    const statusConfig = STATUS_CONFIG[currentStatus] || STATUS_CONFIG.active;
    const availableStatuses = getAvailableStatusOptions();

    return (
        <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Emergency Status Management</h5>
                <Badge bg={statusConfig.color} className="d-flex align-items-center">
                    {statusConfig.icon}
                    <span className="ms-2">{statusConfig.label}</span>
                </Badge>
            </Card.Header>
            
            <Card.Body>
                <Row>
                    <Col md={6}>
                        <h6>Emergency Details</h6>
                        <p><strong>Visitor:</strong> {emergency.name}</p>
                        <p><strong>Visitor ID:</strong> {emergency.visitorId}</p>
                        <p><strong>Gate:</strong> {emergency.gate?.gateNumber} - {emergency.gate?.name}</p>
                        <p><strong>Reason:</strong> {emergency.emergencyReason}</p>
                    </Col>
                    
                    <Col md={6}>
                        <h6>Status Information</h6>
                        <p><strong>Current Status:</strong> 
                            <Badge bg={statusConfig.color} className="ms-2">
                                {currentStatus.toUpperCase()}
                            </Badge>
                        </p>
                        <p><strong>Initiated By:</strong> {emergency.checkInBy?.name}</p>
                        <p><strong>Initiated At:</strong> {format(new Date(emergency.createdAt), 'dd/MM/yyyy HH:mm')}</p>
                        {emergency.emergencyStatusUpdatedAt && (
                            <p><strong>Last Updated:</strong> {format(new Date(emergency.emergencyStatusUpdatedAt), 'dd/MM/yyyy HH:mm')}</p>
                        )}
                    </Col>
                </Row>

                {emergency.emergencyNotes && (
                    <Alert variant="info" className="mt-3">
                        <strong>Status Notes:</strong>
                        <div className="mt-2" style={{ whiteSpace: 'pre-wrap' }}>
                            {emergency.emergencyNotes}
                        </div>
                    </Alert>
                )}

                <div className="d-flex gap-2 mt-4">
                    {availableStatuses.length > 0 && (
                        <Button
                            variant="primary"
                            onClick={() => setShowStatusModal(true)}
                            disabled={!canUpdateStatus(currentStatus)}
                        >
                            <FaCog className="me-2" />
                            Update Status
                        </Button>
                    )}
                    
                    <Button
                        variant="outline-secondary"
                        onClick={() => {
                            fetchStatusHistory();
                            setShowHistoryModal(true);
                        }}
                    >
                        <FaHistory className="me-2" />
                        View History
                    </Button>
                </div>

                {availableStatuses.length === 0 && user?.role && (
                    <Alert variant="info" className="mt-3">
                        <FaUserShield className="me-2" />
                        <strong>Status Management:</strong> As a {user.role.replace('_', ' ')}, you cannot update this emergency's status.
                        Contact {currentStatus === 'escalated' ? 'Security Manager' : 'Security Supervisor'}.
                    </Alert>
                )}
            </Card.Body>

            {/* Status Update Modal */}
            <Modal show={showStatusModal} onHide={() => setShowStatusModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Update Emergency Status</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>New Status *</Form.Label>
                            <Form.Select
                                value={formData.status}
                                onChange={(e) => setFormData({...formData, status: e.target.value})}
                                required
                            >
                                <option value="">Select Status</option>
                                {availableStatuses.map(status => (
                                    <option key={status} value={status}>
                                        {STATUS_CONFIG[status]?.label || status.toUpperCase()}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>

                        {formData.status === 'escalated' && (
                            <Form.Group className="mb-3">
                                <Form.Label>Escalate To *</Form.Label>
                                <Form.Select
                                    value={formData.escalateTo}
                                    onChange={(e) => setFormData({...formData, escalateTo: e.target.value})}
                                    required
                                >
                                    <option value="">Select Escalation Target</option>
                                    <option value="senior_security_supervisor">Senior Security Supervisor</option>
                                    <option value="security_manager">Security Manager</option>
                                    <option value="facility_manager">Facility Manager</option>
                                    <option value="admin">Admin</option>
                                </Form.Select>
                            </Form.Group>
                        )}

                        {formData.status === 'under_investigation' && (
                            <Form.Group className="mb-3">
                                <Form.Label>Investigation Details *</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={formData.investigationDetails}
                                    onChange={(e) => setFormData({...formData, investigationDetails: e.target.value})}
                                    required
                                    placeholder="Describe the investigation requirements..."
                                />
                            </Form.Group>
                        )}

                        <Form.Group className="mb-3">
                            <Form.Label>Update Notes</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                value={formData.notes}
                                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                                placeholder="Add notes about this status change..."
                            />
                        </Form.Group>

                        <Alert variant="warning">
                            <strong>Attention:</strong> This status change will be logged and audited.
                            Please ensure the status accurately reflects the current emergency situation.
                        </Alert>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowStatusModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleStatusUpdate}
                        disabled={updating || !formData.status}
                    >
                        {updating ? (
                            <>
                                <Spinner size="sm" className="me-2" />
                                Updating...
                            </>
                        ) : 'Update Status'}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Status History Modal */}
            <Modal show={showHistoryModal} onHide={() => setShowHistoryModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Emergency Status History</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {statusHistory.length === 0 ? (
                        <Alert variant="info">
                            No status history available
                        </Alert>
                    ) : (
                        <ListGroup>
                            {statusHistory.map((historyItem, index) => (
                                <ListGroup.Item key={index}>
                                    <div className="d-flex justify-content-between">
                                        <div>
                                            <Badge bg={STATUS_CONFIG[historyItem.toStatus]?.color || 'secondary'}>
                                                {historyItem.toStatus.toUpperCase()}
                                            </Badge>
                                            <span className="ms-2">
                                                from {historyItem.fromStatus.toUpperCase()}
                                            </span>
                                        </div>
                                        <small className="text-muted">
                                            {format(new Date(historyItem.timestamp), 'dd/MM/yyyy HH:mm')}
                                        </small>
                                    </div>
                                    <div className="mt-2">
                                        <strong>By:</strong> {historyItem.performedBy?.name} ({historyItem.performedBy?.role})
                                    </div>
                                    {historyItem.notes && (
                                        <div className="mt-2">
                                            <strong>Notes:</strong> {historyItem.notes}
                                        </div>
                                    )}
                                </ListGroup.Item>
                            ))}
                        </ListGroup>
                    )}
                </Modal.Body>
            </Modal>
        </Card>
    );
};

export default EmergencyStatusManager;