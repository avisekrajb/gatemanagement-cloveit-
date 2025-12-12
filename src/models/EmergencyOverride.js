import React, { useState, useEffect } from 'react';
import { Card, Form, Button, Alert, Tab, Tabs, Row, Col, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import axios from 'axios';
import EmergencyOverridesTable from '../components/emergency/EmergencyOverridesTable';
import { useAuth } from '../context/AuthContext';

const EmergencyOverride = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('request');
  const [gates, setGates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [gateLoading, setGateLoading] = useState(true);
  
  const [formData, setFormData] = useState({
    visitorName: '',
    phone: '',
    reason: '',
    gateId: '',
    notes: '',
    emergencyContactPerson: '',
    emergencyContactPhone: ''
  });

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
          phone: formData.phone || '',
          reason: formData.reason,
          gateId: selectedGate._id, // Send ObjectId, not gateNumber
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
        toast.success('✅ Emergency override created successfully!');
        toast.info(`Visitor ID: ${response.data.visitor.visitorId}`);
        
        // Reset form
        setFormData({
          visitorName: '',
          phone: '',
          reason: '',
          gateId: '',
          notes: '',
          emergencyContactPerson: '',
          emergencyContactPhone: ''
        });
        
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

  return (
    <div>
      <h2 className="mb-4">Emergency Override</h2>
      
      <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k)} className="mb-4">
        <Tab eventKey="request" title="🚨 New Emergency Request">
          <Card className="mt-3">
            <Card.Body>
              <Alert variant="warning">
                <Alert.Heading>⚠️ WARNING: EMERGENCY OVERRIDE</Alert.Heading>
                <p>
                  <strong>Use this ONLY in genuine emergency situations:</strong>
                </p>
                <ul className="mb-0">
                  <li>Medical emergencies requiring immediate access</li>
                  <li>Government/unannounced official visits</li>
                  <li>Critical security situations</li>
                  <li>System failures preventing normal registration</li>
                </ul>
                <hr />
                <p className="mb-0 text-danger">
                  <strong>Note:</strong> All emergency overrides are logged and audited. 
                  Misuse may result in disciplinary action.
                </p>
              </Alert>

              <Form onSubmit={handleSubmit}>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Visitor Full Name *</Form.Label>
                      <Form.Control
                        value={formData.visitorName}
                        onChange={(e) => setFormData({...formData, visitorName: e.target.value})}
                        required
                        placeholder="Enter visitor full name"
                      />
                    </Form.Group>
                  </Col>
                  
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Phone Number</Form.Label>
                      <Form.Control
                        value={formData.phone}
                        onChange={(e) => setFormData({...formData, phone: e.target.value})}
                        placeholder="Enter phone number (if available)"
                      />
                    </Form.Group>
                  </Col>
                </Row>

                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Emergency Contact Person</Form.Label>
                      <Form.Control
                        value={formData.emergencyContactPerson}
                        onChange={(e) => setFormData({...formData, emergencyContactPerson: e.target.value})}
                        placeholder="Contact person name"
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
                  <Form.Label>Gate *</Form.Label>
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
                          {gate.gateNumber} - {gate.name} ({gate.location})
                        </option>
                      ))}
                    </Form.Select>
                  )}
                  {gates.length === 0 && !gateLoading && (
                    <Alert variant="warning" className="mt-2">
                      No gates available. Please contact administrator.
                    </Alert>
                  )}
                </Form.Group>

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
                    <option value="Other">❓ Other (specify below)</option>
                  </Form.Control>
                </Form.Group>

                {formData.reason === 'Other' && (
                  <Form.Group className="mb-3">
                    <Form.Label>Specify Reason *</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      value={formData.otherReason || ''}
                      onChange={(e) => setFormData({...formData, otherReason: e.target.value})}
                      required={formData.reason === 'Other'}
                      placeholder="Please specify the emergency reason..."
                    />
                  </Form.Group>
                )}

                <Form.Group className="mb-3">
                  <Form.Label>Additional Notes</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    placeholder="Any additional information, observations, or instructions..."
                  />
                </Form.Group>

                <Alert variant="info">
                  <Form.Check
                    type="checkbox"
                    id="confirm-emergency"
                    label={`I, ${user?.name || 'Security Officer'}, confirm this is a genuine emergency requiring immediate access. I understand this action is being logged and will be reviewed.`}
                    required
                  />
                </Alert>

                <Button 
                  variant="danger" 
                  type="submit" 
                  className="w-100" 
                  size="lg"
                  disabled={loading || gateLoading || gates.length === 0}
                >
                  {loading ? (
                    <>
                      <Spinner size="sm" className="me-2" />
                      Processing...
                    </>
                  ) : '⚠️ AUTHORIZE EMERGENCY ACCESS'}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Tab>

        <Tab eventKey="logs" title="📋 Emergency Logs">
          <div className="mt-3">
            <EmergencyOverridesTable />
          </div>
        </Tab>
      </Tabs>
    </div>
  );
};

export default EmergencyOverride;