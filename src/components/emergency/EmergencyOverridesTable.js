import React, { useState, useEffect } from 'react';
import { 
  Table, 
  Badge, 
  Button, 
  Modal, 
  Card, 
  Alert, 
  Spinner,
  InputGroup,
  Form
} from 'react-bootstrap';
import { FaEye, FaFileExport, FaSearch } from 'react-icons/fa';
import axios from 'axios';
import { format, isValid, parseISO } from 'date-fns';
import { useAuth } from '../../context/AuthContext';

const EmergencyOverridesTable = () => {
    const { user } = useAuth();
    const [overrides, setOverrides] = useState([]);
    const [filteredOverrides, setFilteredOverrides] = useState([]);
    const [selectedOverride, setSelectedOverride] = useState(null);
    const [showDetails, setShowDetails] = useState(false);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (user?.role && ['security_supervisor', 'admin', 'super_admin'].includes(user.role)) {
            fetchEmergencyOverrides();
        }
    }, [user]);

    useEffect(() => {
        if (searchTerm) {
            const filtered = overrides.filter(override => {
                const searchLower = searchTerm.toLowerCase();
                return (
                    override.visitor?.name?.toLowerCase().includes(searchLower) ||
                    override.visitor?.visitorId?.toLowerCase().includes(searchLower) ||
                    override.reason?.toLowerCase().includes(searchLower) ||
                    override.authorizedBy?.name?.toLowerCase().includes(searchLower) ||
                    override.gate?.gateNumber?.toLowerCase().includes(searchLower) ||
                    override.gate?.name?.toLowerCase().includes(searchLower) ||
                    override._id?.toLowerCase().includes(searchLower)
                );
            });
            setFilteredOverrides(filtered);
        } else {
            setFilteredOverrides(overrides);
        }
    }, [searchTerm, overrides]);

    const fetchEmergencyOverrides = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const { data } = await axios.get('http://localhost:5000/api/emergency/overrides', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            console.log('Emergency overrides data:', data); // Debug log
            
            if (data.success && data.overrides) {
                // Process data to ensure valid dates and populate missing fields
                const processedOverrides = data.overrides.map(override => {
                    // Extract actual reason (handle otherReason field)
                    const actualReason = override.reason === 'Other' 
                        ? (override.otherReason || override.reason) 
                        : override.reason;
                    
                    return {
                        ...override,
                        reason: actualReason,
                        timestamp: override.timestamp || override.createdAt || override.updatedAt,
                        visitor: override.visitor || {
                            name: 'Unknown Visitor',
                            visitorId: 'No ID'
                        },
                        authorizedBy: override.authorizedBy || {
                            name: user?.name || 'System',
                            role: user?.role || 'system',
                            email: user?.email || 'system@gate.com'
                        },
                        gate: override.gate || {
                            gateNumber: 'Unknown',
                            name: 'Unknown Gate',
                            location: 'Unknown Location'
                        }
                    };
                });
                
                console.log('Processed overrides:', processedOverrides); // Debug log
                
                setOverrides(processedOverrides);
                setFilteredOverrides(processedOverrides);
            } else {
                console.error('API returned unsuccessful response:', data);
                setOverrides([]);
                setFilteredOverrides([]);
            }
        } catch (error) {
            console.error('Failed to fetch emergency overrides:', error);
            // Don't use mock data - show empty state with error message
            setOverrides([]);
            setFilteredOverrides([]);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateValue) => {
        if (!dateValue) return '';
        
        try {
            let date;
            
            // Handle MongoDB date format
            if (dateValue.$date) {
                date = new Date(dateValue.$date);
            } else if (typeof dateValue === 'string') {
                date = parseISO(dateValue);
            } else if (dateValue instanceof Date) {
                date = dateValue;
            } else if (typeof dateValue === 'number') {
                date = new Date(dateValue);
            } else {
                date = new Date(dateValue);
            }
            
            if (isValid(date)) {
                return format(date, 'dd/MM/yyyy HH:mm');
            }
            return '';
        } catch (error) {
            console.error('Date formatting error:', error, dateValue);
            return '';
        }
    };

    const formatDateTime = (dateValue) => {
        if (!dateValue) return '';
        
        try {
            let date;
            
            if (dateValue.$date) {
                date = new Date(dateValue.$date);
            } else if (typeof dateValue === 'string') {
                date = parseISO(dateValue);
            } else if (dateValue instanceof Date) {
                date = dateValue;
            } else if (typeof dateValue === 'number') {
                date = new Date(dateValue);
            } else {
                date = new Date(dateValue);
            }
            
            if (isValid(date)) {
                return format(date, 'dd/MM/yyyy HH:mm:ss');
            }
            return '';
        } catch (error) {
            console.error('Date formatting error:', error, dateValue);
            return '';
        }
    };

    const getVisitorName = (visitor) => {
        if (!visitor) return 'Unknown Visitor';
        return visitor.name || 'Unnamed Visitor';
    };

    const getVisitorId = (visitor) => {
        if (!visitor) return '';
        return visitor.visitorId || '';
    };

    const getAuthorizedByName = (authorizedBy) => {
        if (!authorizedBy) return 'System';
        return authorizedBy.name || 'Unknown User';
    };

    const getGateInfo = (gate) => {
        if (!gate) return '';
        return gate.gateNumber || '';
    };

    const getFullGateInfo = (gate) => {
        if (!gate) return 'Gate information not available';
        const gateNumber = gate.gateNumber || '';
        const gateName = gate.name || '';
        const location = gate.location || '';
        
        if (gateNumber && gateName && location) {
            return `${gateNumber} - ${gateName} (${location})`;
        } else if (gateNumber && gateName) {
            return `${gateNumber} - ${gateName}`;
        } else if (gateNumber) {
            return gateNumber;
        } else if (gateName) {
            return gateName;
        }
        return 'Gate information not available';
    };

    const handleViewDetails = (override) => {
        setSelectedOverride(override);
        setShowDetails(true);
    };

    const exportToCSV = () => {
        const headers = ['Timestamp', 'Visitor Name', 'Visitor ID', 'Reason', 'Authorized By', 'Gate', 'Status', 'Emergency Contact'];
        const csvData = filteredOverrides.map(override => [
            formatDateTime(override.timestamp),
            getVisitorName(override.visitor),
            getVisitorId(override.visitor),
            override.reason || '',
            getAuthorizedByName(override.authorizedBy),
            getFullGateInfo(override.gate),
            override.status || 'active',
            override.emergencyContactPerson || ''
        ]);
        
        const csvContent = [
            headers.join(','),
            ...csvData.map(row => row.join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `emergency_overrides_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`;
        a.click();
    };

    // Check if user has permission to view
    if (!user || !['security_supervisor', 'admin', 'super_admin'].includes(user.role)) {
        return (
            <Alert variant="danger">
                <Alert.Heading>Access Denied</Alert.Heading>
                <p>You do not have permission to view emergency override details.</p>
            </Alert>
        );
    }

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" role="status">
                    <span className="visually-hidden">Loading...</span>
                </Spinner>
                <p className="mt-3">Loading emergency logs...</p>
            </div>
        );
    }

    return (
        <div>
            <Card className="mb-4">
                <Card.Body>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <h5 className="mb-0">Emergency Override Logs</h5>
                        <div className="d-flex gap-2">
                            <Button 
                                variant="outline-secondary" 
                                onClick={fetchEmergencyOverrides}
                                size="sm"
                            >
                                Refresh
                            </Button>
                            <Button 
                                variant="outline-primary" 
                                onClick={exportToCSV}
                                disabled={filteredOverrides.length === 0}
                            >
                                <FaFileExport className="me-1" /> Export CSV
                            </Button>
                        </div>
                    </div>
                    
                    <InputGroup className="mb-3">
                        <InputGroup.Text>
                            <FaSearch />
                        </InputGroup.Text>
                        <Form.Control
                            placeholder="Search by visitor name, ID, reason, gate, or authorized person..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </InputGroup>

                    <div className="d-flex justify-content-between align-items-center">
                        <small className="text-muted">
                            Showing {filteredOverrides.length} of {overrides.length} records
                        </small>
                        {searchTerm && (
                            <Button 
                                variant="link" 
                                size="sm" 
                                onClick={() => setSearchTerm('')}
                            >
                                Clear Search
                            </Button>
                        )}
                    </div>
                </Card.Body>
            </Card>

            {filteredOverrides.length === 0 ? (
                <Card>
                    <Card.Body className="text-center py-5">
                        {searchTerm ? (
                            <>
                                <h5>No matching records found</h5>
                                <p className="text-muted">Try adjusting your search criteria</p>
                                <Button 
                                    variant="outline-primary" 
                                    onClick={() => setSearchTerm('')}
                                >
                                    Clear Search
                                </Button>
                            </>
                        ) : (
                            <>
                                <h5>No emergency overrides found</h5>
                                <p className="text-muted">
                                    There are no emergency override records in the system yet.
                                </p>
                            </>
                        )}
                    </Card.Body>
                </Card>
            ) : (
                <Card>
                    <Card.Body>
                        <div className="table-responsive">
                            <Table hover className="mb-0">
                                <thead className="table-light">
                                    <tr>
                                        <th>Timestamp</th>
                                        <th>Visitor</th>
                                        <th>Reason</th>
                                        <th>Authorized By</th>
                                        <th>Gate</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredOverrides.map(override => (
                                        <tr key={override._id} className="align-middle">
                                            <td>
                                                <div className="small text-muted">
                                                    {formatDate(override.timestamp)}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="fw-medium">
                                                    {getVisitorName(override.visitor)}
                                                </div>
                                                <div className="small text-muted">
                                                    {getVisitorId(override.visitor)}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="text-truncate" style={{ maxWidth: '200px' }}>
                                                    {override.reason}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="small">
                                                    {getAuthorizedByName(override.authorizedBy)}
                                                </div>
                                            </td>
                                            <td>
                                                <Badge bg="secondary">
                                                    {getGateInfo(override.gate)}
                                                </Badge>
                                            </td>
                                            <td>
                                                <Badge bg={
                                                    override.status === 'completed' ? 'success' :
                                                    override.status === 'cancelled' ? 'danger' : 
                                                    'warning'
                                                }>
                                                    {override.status || 'active'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <Button
                                                    size="sm"
                                                    variant="outline-primary"
                                                    onClick={() => handleViewDetails(override)}
                                                    title="View Details"
                                                >
                                                    <FaEye />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    </Card.Body>
                </Card>
            )}

            {/* Details Modal */}
            <Modal show={showDetails} onHide={() => setShowDetails(false)} size="lg">
                <Modal.Header closeButton className="bg-light">
                    <Modal.Title>
                        <FaEye className="me-2" />
                        Emergency Override Details
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedOverride && (
                        <div className="row">
                            <div className="col-md-6">
                                <h6 className="text-primary mb-3">Visitor Information</h6>
                                <dl className="row">
                                    <dt className="col-sm-4">Name:</dt>
                                    <dd className="col-sm-8">{getVisitorName(selectedOverride.visitor)}</dd>
                                    
                                    <dt className="col-sm-4">Visitor ID:</dt>
                                    <dd className="col-sm-8">
                                        <Badge bg="info">
                                            {getVisitorId(selectedOverride.visitor)}
                                        </Badge>
                                    </dd>
                                    
                                    <dt className="col-sm-4">Phone:</dt>
                                    <dd className="col-sm-8">{selectedOverride.visitor?.phone || 'Not provided'}</dd>
                                    
                                    <dt className="col-sm-4">Citizenship No:</dt>
                                    <dd className="col-sm-8">{selectedOverride.visitor?.citizenshipNo || 'Not provided'}</dd>
                                </dl>
                            </div>
                            
                            <div className="col-md-6">
                                <h6 className="text-primary mb-3">Emergency Details</h6>
                                <dl className="row">
                                    <dt className="col-sm-4">Reason:</dt>
                                    <dd className="col-sm-8">
                                        <Badge bg="warning" className="text-dark">
                                            {selectedOverride.reason}
                                        </Badge>
                                    </dd>
                                    
                                    <dt className="col-sm-4">Timestamp:</dt>
                                    <dd className="col-sm-8">{formatDateTime(selectedOverride.timestamp)}</dd>
                                    
                                    <dt className="col-sm-4">Gate:</dt>
                                    <dd className="col-sm-8">{getFullGateInfo(selectedOverride.gate)}</dd>
                                    
                                    <dt className="col-sm-4">Status:</dt>
                                    <dd className="col-sm-8">
                                        <Badge bg={
                                            selectedOverride.status === 'completed' ? 'success' :
                                            selectedOverride.status === 'cancelled' ? 'danger' : 
                                            'warning'
                                        }>
                                            {selectedOverride.status || 'active'}
                                        </Badge>
                                    </dd>
                                </dl>
                            </div>
                            
                            <div className="col-12 mt-3">
                                <h6 className="text-primary mb-3">Emergency Contacts</h6>
                                <dl className="row">
                                    <dt className="col-sm-3">Contact Person:</dt>
                                    <dd className="col-sm-9">{selectedOverride.emergencyContactPerson || 'Not provided'}</dd>
                                    
                                    <dt className="col-sm-3">Contact Phone:</dt>
                                    <dd className="col-sm-9">{selectedOverride.emergencyContactPhone || 'Not provided'}</dd>
                                </dl>
                            </div>
                            
                            <div className="col-12 mt-3">
                                <h6 className="text-primary mb-3">Authorization</h6>
                                <dl className="row">
                                    <dt className="col-sm-3">Authorized By:</dt>
                                    <dd className="col-sm-9">{getAuthorizedByName(selectedOverride.authorizedBy)}</dd>
                                    
                                    <dt className="col-sm-3">Role:</dt>
                                    <dd className="col-sm-9">
                                        <Badge bg="secondary">
                                            {selectedOverride.authorizedBy?.role || 'System'}
                                        </Badge>
                                    </dd>
                                    
                                    <dt className="col-sm-3">Email:</dt>
                                    <dd className="col-sm-9">{selectedOverride.authorizedBy?.email || 'Not available'}</dd>
                                </dl>
                            </div>
                            
                            {selectedOverride.notes && (
                                <div className="col-12 mt-3">
                                    <h6 className="text-primary mb-3">Additional Notes</h6>
                                    <div className="alert alert-light border">
                                        {selectedOverride.notes}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDetails(false)}>
                        Close
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default EmergencyOverridesTable;