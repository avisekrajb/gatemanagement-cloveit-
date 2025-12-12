import React, { useState, useEffect, useRef } from 'react';
import { 
  Card, Form, Button, Alert, Tab, Tabs, Row, Col, 
  Spinner, Modal, ListGroup, Badge, InputGroup, OverlayTrigger, Tooltip
} from 'react-bootstrap';
import { 
  FaSearch, FaUser, FaPhone, FaIdCard, FaMapMarkerAlt,
  FaExclamationTriangle, FaCheck, FaTimes, FaHistory,
  FaBuilding, FaUserTie, FaInfoCircle, FaSync
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import axios from 'axios';
import EmergencyOverridesTable from '../components/emergency/EmergencyOverridesTable';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import debounce from 'lodash/debounce';

const EmergencyOverride = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('request');
  const [gates, setGates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [gateLoading, setGateLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [autoFillLoading, setAutoFillLoading] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [selectedVisitor, setSelectedVisitor] = useState(null);
  const [visitorHistory, setVisitorHistory] = useState([]);
  
  const [formData, setFormData] = useState({
    visitorName: '',
    phone: '',
    visitorId: '',
    citizenshipNo: '',
    reason: '',
    gateId: '',
    notes: '',
    emergencyContactPerson: '',
    emergencyContactPhone: ''
  });

  const visitorIdRef = useRef(null);

  useEffect(() => {
    fetchGates();
  }, []);

  const fetchGates = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/gates', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setGates(response.data.gates || []);
      }
    } catch (error) {
      console.error('Failed to fetch gates:', error);
      toast.error('Failed to load gates list');
    } finally {
      setGateLoading(false);
    }
  };

  // Auto-fill visitor details when Visitor ID is entered
  const autoFillVisitorDetails = debounce(async (visitorId) => {
    if (!visitorId || visitorId.length < 3) return;
    
    setAutoFillLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:5000/api/emergency/visitor/${visitorId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.data.success && response.data.found) {
        const visitor = response.data.visitor;
        
        // Auto-fill the form
        setFormData(prev => ({
          ...prev,
          visitorName: visitor.name,
          phone: visitor.phone,
          citizenshipNo: visitor.citizenshipNo,
          // Don't auto-fill gate - let operator choose
        }));
        
        setSelectedVisitor(visitor);
        setVisitorHistory(response.data.visitHistory || []);
        
        toast.success(`✅ Visitor found: ${visitor.name} (${visitor.visitorId})`);
        
        // Show visitor history tooltip
        if (response.data.visitHistory.length > 0) {
          toast.info(
            <div>
              <strong>Visit History:</strong>
              <ul className="mb-0">
                {response.data.visitHistory.slice(0, 3).map((visit, idx) => (
                  <li key={idx}>
                    {format(new Date(visit.entryTime), 'dd/MM')}: {visit.purpose} ({visit.status})
                  </li>
                ))}
              </ul>
            </div>,
            { autoClose: 8000 }
          );
        }
      }
    } catch (error) {
      // Don't show error if visitor not found - it might be a new visitor
      if (error.response?.status !== 404) {
        console.error('Auto-fill error:', error);
      }
    } finally {
      setAutoFillLoading(false);
    }
  }, 500); // 500ms debounce

  const handleVisitorIdChange = (e) => {
    const value = e.target.value;
    setFormData({...formData, visitorId: value});
    
    // Clear selected visitor if ID is cleared
    if (!value && selectedVisitor) {
      setSelectedVisitor(null);
      setVisitorHistory([]);
    }
    
    // Trigger auto-fill
    if (value.length >= 3) {
      autoFillVisitorDetails(value);
    }
  };

  const handleSearchVisitor = async () => {
    const searchTerm = formData.visitorId || formData.visitorName || formData.phone;
    
    if (!searchTerm || searchTerm.length < 3) {
      toast.warning('Please enter at least 3 characters to search');
      return;
    }
    
    setSearchLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:5000/api/emergency/search?search=${searchTerm}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setSearchResults(response.data.visitors);
        setShowSearchModal(true);
      }
    } catch (error) {
      console.error('Search error:', error);
      toast.error('Failed to search visitor');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSelectVisitor = (visitor) => {
    setSelectedVisitor(visitor);
    setFormData({
      ...formData,
      visitorName: visitor.name,
      phone: visitor.phone,
      visitorId: visitor.visitorId,
      citizenshipNo: visitor.citizenshipNo,
    });
    setShowSearchModal(false);
    
    // Fetch visitor history
    fetchVisitorHistory(visitor.visitorId);
    
    toast.success(`✅ Selected: ${visitor.name} (${visitor.visitorId})`);
  };

  const fetchVisitorHistory = async (visitorId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:5000/api/emergency/visitor/${visitorId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setVisitorHistory(response.data.visitHistory || []);
      }
    } catch (error) {
      console.error('Error fetching visitor history:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const token = localStorage.getItem('token');
      
      // Get the selected gate object to ensure we have correct ID
      const selectedGate = gates.find(gate => gate._id === formData.gateId);
      
      if (!selectedGate) {
        toast.error('Please select a valid gate');
        setLoading(false);
        return;
      }
      
      const response = await axios.post(
        'http://localhost:5000/api/emergency/override',
        {
          visitorName: formData.visitorName,
          phone: formData.phone,
          visitorId: formData.visitorId || undefined,
          citizenshipNo: formData.citizenshipNo,
          reason: formData.reason,
          gateId: selectedGate._id,
          notes: formData.notes,
          emergencyContactPerson: formData.emergencyContactPerson,
          emergencyContactPhone: formData.emergencyContactPhone
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      if (response.data.success) {
        const message = response.data.message;
        const visitor = response.data.visitor;
        
        toast.success(`✅ ${message}`);
        
        // Show detailed success message
        toast.info(
          <div>
            <strong>Emergency Access Granted:</strong><br/>
            <strong>Name:</strong> {visitor.name}<br/>
            <strong>Visitor ID:</strong> {visitor.visitorId}<br/>
            <strong>Gate:</strong> {visitor.gate?.gateNumber}<br/>
            <strong>Time:</strong> {format(new Date(visitor.entryTime), 'HH:mm:ss')}<br/>
            {response.data.autoFilledDetails && (
              <>
                <strong>Auto-filled from:</strong> Existing visitor record<br/>
                <strong>Previous visits:</strong> {response.data.autoFilledDetails.previousVisits}
              </>
            )}
          </div>,
          { autoClose: 10000 }
        );
        
        // Reset form
        setFormData({
          visitorName: '',
          phone: '',
          visitorId: '',
          citizenshipNo: '',
          reason: '',
          gateId: '',
          notes: '',
          emergencyContactPerson: '',
          emergencyContactPhone: ''
        });
        setSelectedVisitor(null);
        setVisitorHistory([]);
        
        // Switch to logs tab
        setActiveTab('logs');
      }
    } catch (error) {
      console.error('Emergency override error:', error);
      const errorMsg = error.response?.data?.error || 'Failed to submit emergency override';
      const details = error.response?.data?.details;
      
      if (details) {
        toast.error(`${errorMsg}. Check console for details.`);
        console.error('Validation errors:', details);
      } else {
        toast.error(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  const clearForm = () => {
    setFormData({
      visitorName: '',
      phone: '',
      visitorId: '',
      citizenshipNo: '',
      reason: '',
      gateId: '',
      notes: '',
      emergencyContactPerson: '',
      emergencyContactPhone: ''
    });
    setSelectedVisitor(null);
    setVisitorHistory([]);
    toast.info('Form cleared. Ready for new emergency.');
  };

  return (
    <div>
      <h2 className="mb-4">Emergency Override</h2>
      
      <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k)} className="mb-4">
        <Tab eventKey="request" title="🚨 New Emergency Request">
          <Card className="mt-3">
            <Card.Body>
              <Alert variant="warning">
                <FaExclamationTriangle className="me-2" />
                <strong>⚠️ WARNING: EMERGENCY OVERRIDE</strong>
                <p className="mb-0 mt-2">Use this ONLY for genuine emergencies requiring immediate access.</p>
              </Alert>

              {/* Visitor ID Section with Auto-fill */}
              <Card className="mb-4">
                <Card.Header className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">1. Visitor Identification</h5>
                  <OverlayTrigger
                    placement="top"
                    overlay={
                      <Tooltip>
                        Enter Visitor ID to auto-fill details from existing records
                      </Tooltip>
                    }
                  >
                    <FaInfoCircle className="text-info" />
                  </OverlayTrigger>
                </Card.Header>
                <Card.Body>
                  <Row>
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>
                          Visitor ID {selectedVisitor && <Badge bg="success" className="ms-2">Auto-filled</Badge>}
                        </Form.Label>
                        <InputGroup>
                          <Form.Control
                            ref={visitorIdRef}
                            value={formData.visitorId}
                            onChange={handleVisitorIdChange}
                            placeholder="Enter Visitor ID (auto-fills if exists)"
                            className={selectedVisitor ? 'border-success' : ''}
                          />
                          <Button 
                            variant={selectedVisitor ? "success" : "outline-primary"}
                            onClick={handleSearchVisitor}
                            disabled={searchLoading || autoFillLoading}
                          >
                            {autoFillLoading ? <Spinner size="sm" /> : searchLoading ? <Spinner size="sm" /> : <FaSearch />}
                          </Button>
                          {selectedVisitor && (
                            <Button 
                              variant="outline-danger"
                              onClick={() => {
                                setSelectedVisitor(null);
                                setVisitorHistory([]);
                                setFormData({...formData, visitorId: ''});
                              }}
                            >
                              <FaTimes />
                            </Button>
                          )}
                        </InputGroup>
                        <Form.Text className="text-muted">
                          Enter existing Visitor ID to auto-fill details. System will search as you type.
                        </Form.Text>
                      </Form.Group>
                    </Col>
                    
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>Search by Name or Phone</Form.Label>
                        <InputGroup>
                          <Form.Control
                            value={formData.visitorName}
                            onChange={(e) => setFormData({...formData, visitorName: e.target.value})}
                            placeholder="Name or phone to search"
                          />
                          <Button 
                            variant="outline-secondary"
                            onClick={handleSearchVisitor}
                            disabled={searchLoading}
                          >
                            {searchLoading ? <Spinner size="sm" /> : <FaSearch />}
                          </Button>
                        </InputGroup>
                      </Form.Group>
                    </Col>
                  </Row>
                  
                  {/* Selected Visitor Info */}
                  {selectedVisitor && (
                    <Alert variant="success">
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <h6>
                            <FaUser className="me-2" />
                            Visitor Found: {selectedVisitor.name}
                          </h6>
                          <div className="small">
                            <strong>ID:</strong> {selectedVisitor.visitorId} | 
                            <strong className="ms-2">Phone:</strong> {selectedVisitor.phone || 'Not recorded'} | 
                            <strong className="ms-2">Citizenship:</strong> {selectedVisitor.citizenshipNo || 'Not recorded'}
                            {selectedVisitor.department && (
                              <>
                                <br />
                                <strong>Department:</strong> {selectedVisitor.department} | 
                                <strong className="ms-2">Officer:</strong> {selectedVisitor.officerToMeet}
                              </>
                            )}
                          </div>
                          
                          {/* Visit History */}
                          {visitorHistory.length > 0 && (
                            <div className="mt-2">
                              <small>
                                <FaHistory className="me-1" />
                                <strong>Recent visits:</strong>
                                {visitorHistory.slice(0, 2).map((visit, idx) => (
                                  <span key={idx} className="ms-2">
                                    {format(new Date(visit.entryTime), 'dd/MM')} ({visit.status})
                                  </span>
                                ))}
                              </small>
                            </div>
                          )}
                        </div>
                        <Badge bg="info">
                          {visitorHistory.length} previous visits
                        </Badge>
                      </div>
                    </Alert>
                  )}
                </Card.Body>
              </Card>

              {/* Emergency Details Section */}
              <Card className="mb-4">
                <Card.Header>
                  <h5 className="mb-0">2. Emergency Details</h5>
                </Card.Header>
                <Card.Body>
                  <Form onSubmit={handleSubmit}>
                    <Row>
                      <Col md={6}>
                        <Form.Group className="mb-3">
                          <Form.Label><FaUser className="me-2" /> Visitor Full Name *</Form.Label>
                          <Form.Control
                            value={formData.visitorName}
                            onChange={(e) => setFormData({...formData, visitorName: e.target.value})}
                            required
                            disabled={selectedVisitor}
                            className={selectedVisitor ? 'bg-light' : ''}
                          />
                          {selectedVisitor && (
                            <Form.Text className="text-success">
                              ✓ Auto-filled from existing record
                            </Form.Text>
                          )}
                        </Form.Group>
                      </Col>
                      
                      <Col md={6}>
                        <Form.Group className="mb-3">
                          <Form.Label><FaPhone className="me-2" /> Phone Number *</Form.Label>
                          <Form.Control
                            value={formData.phone}
                            onChange={(e) => setFormData({...formData, phone: e.target.value})}
                            required
                            disabled={selectedVisitor}
                            className={selectedVisitor ? 'bg-light' : ''}
                          />
                        </Form.Group>
                      </Col>
                    </Row>

                    <Row>
                      <Col md={6}>
                        <Form.Group className="mb-3">
                          <Form.Label><FaIdCard className="me-2" /> Citizenship No.</Form.Label>
                          <Form.Control
                            value={formData.citizenshipNo}
                            onChange={(e) => setFormData({...formData, citizenshipNo: e.target.value})}
                            placeholder="If available"
                            disabled={selectedVisitor && selectedVisitor.citizenshipNo}
                            className={selectedVisitor && selectedVisitor.citizenshipNo ? 'bg-light' : ''}
                          />
                        </Form.Group>
                      </Col>
                      
                      <Col md={6}>
                        <Form.Group className="mb-3">
                          <Form.Label><FaMapMarkerAlt className="me-2" /> Gate *</Form.Label>
                          {gateLoading ? (
                            <Spinner size="sm" className="ms-2" />
                          ) : (
                            <Form.Select
                              value={formData.gateId}
                              onChange={(e) => setFormData({...formData, gateId: e.target.value})}
                              required
                              disabled={gates.length === 0}
                            >
                              <option value="">Select Gate</option>
                              {gates.map(gate => (
                                <option key={gate._id} value={gate._id}>
                                  {gate.gateNumber} - {gate.name}
                                </option>
                              ))}
                            </Form.Select>
                          )}
                        </Form.Group>
                      </Col>
                    </Row>

                    <Form.Group className="mb-3">
                      <Form.Label>Emergency Reason *</Form.Label>
                      <Form.Control
                        as="select"
                        value={formData.reason}
                        onChange={(e) => setFormData({...formData, reason: e.target.value})}
                        required
                      >
                        <option value="">Select Reason</option>
                        <option value="Medical Emergency">🚑 Medical Emergency</option>
                        <option value="Government Official">🏛️ Government Official</option>
                        <option value="Security Incident">🛡️ Security Incident</option>
                        <option value="System Failure">💻 System Failure</option>
                        <option value="Other Critical Issue">❓ Other Critical Issue</option>
                      </Form.Control>
                    </Form.Group>

                    <Row>
                      <Col md={6}>
                        <Form.Group className="mb-3">
                          <Form.Label>Emergency Contact Person</Form.Label>
                          <Form.Control
                            value={formData.emergencyContactPerson}
                            onChange={(e) => setFormData({...formData, emergencyContactPerson: e.target.value})}
                            placeholder="Name of contact person"
                          />
                        </Form.Group>
                      </Col>
                      
                      <Col md={6}>
                        <Form.Group className="mb-3">
                          <Form.Label>Emergency Contact Phone</Form.Label>
                          <Form.Control
                            value={formData.emergencyContactPhone}
                            onChange={(e) => setFormData({...formData, emergencyContactPhone: e.target.value})}
                            placeholder="Contact phone number"
                          />
                        </Form.Group>
                      </Col>
                    </Row>

                    <Form.Group className="mb-3">
                      <Form.Label>Additional Notes</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={3}
                        value={formData.notes}
                        onChange={(e) => setFormData({...formData, notes: e.target.value})}
                        placeholder="Details, observations, special instructions..."
                      />
                    </Form.Group>

                    <Row className="mb-4">
                      <Col md={6}>
                        <Alert variant="danger">
                          <Form.Check
                            type="checkbox"
                            id="confirm-emergency"
                            label="I confirm this is a genuine emergency"
                            required
                          />
                        </Alert>
                      </Col>
                      <Col md={6} className="text-end">
                        <Button 
                          variant="outline-secondary" 
                          onClick={clearForm}
                          className="me-2"
                        >
                          <FaSync /> Clear Form
                        </Button>
                        <Button 
                          variant="danger" 
                          type="submit" 
                          size="lg"
                          disabled={loading || gateLoading || gates.length === 0}
                        >
                          {loading ? (
                            <>
                              <Spinner size="sm" className="me-2" />
                              Processing...
                            </>
                          ) : (
                            '⚠️ AUTHORIZE EMERGENCY ACCESS'
                          )}
                        </Button>
                      </Col>
                    </Row>
                  </Form>
                </Card.Body>
              </Card>
            </Card.Body>
          </Card>
        </Tab>

        <Tab eventKey="logs" title="📋 Emergency Logs">
          <div className="mt-3">
            <EmergencyOverridesTable />
          </div>
        </Tab>
      </Tabs>

      {/* Search Results Modal */}
      <Modal show={showSearchModal} onHide={() => setShowSearchModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Search Results</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {searchResults.length === 0 ? (
            <Alert variant="info">
              No visitors found matching your search. You can create a new emergency visitor.
            </Alert>
          ) : (
            <ListGroup>
              {searchResults.map(visitor => (
                <ListGroup.Item 
                  key={visitor.id}
                  action
                  onClick={() => handleSelectVisitor(visitor)}
                  className="d-flex justify-content-between align-items-start"
                >
                  <div>
                    <strong>{visitor.name}</strong>
                    <div className="small">
                      <div>ID: {visitor.visitorId}</div>
                      <div>Phone: {visitor.phone || 'Not recorded'}</div>
                      <div>Citizenship: {visitor.citizenshipNo || 'Not recorded'}</div>
                      {visitor.lastVisit && (
                        <div className="text-muted">
                          Last visit: {format(new Date(visitor.lastVisit), 'dd/MM/yyyy')}
                        </div>
                      )}
                    </div>
                  </div>
                  <Badge bg={visitor.status === 'in_progress' ? 'warning' : 'secondary'}>
                    {visitor.status}
                  </Badge>
                </ListGroup.Item>
              ))}
            </ListGroup>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowSearchModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default EmergencyOverride;