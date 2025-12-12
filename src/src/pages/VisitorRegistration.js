import React, { useState, useEffect } from 'react';
import { Form, Button, Card, Row, Col, Alert, Container } from 'react-bootstrap';
import { toast } from 'react-toastify';
import axios from 'axios';
import QRCode from 'react-qr-code'; // Fixed import

const VisitorRegistration = () => {
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phone: '',
    citizenshipNo: '',
    purpose: '',
    department: '',
    officerToMeet: ''
  });
  
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [visitorData, setVisitorData] = useState(null);

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const { data } = await axios.get('http://localhost:5000/api/departments');
      setDepartments(data.departments);
    } catch (error) {
      toast.error('Failed to load departments');
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data } = await axios.post('http://localhost:5000/api/visitors/register', formData);
      
      setVisitorData(data.visitor);
      toast.success('Visitor registered successfully!');
      
      // Reset form
      setFormData({
        name: '',
        address: '',
        phone: '',
        citizenshipNo: '',
        purpose: '',
        department: '',
        officerToMeet: ''
      });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Registration failed');
    }
    
    setLoading(false);
  };

  return (
    <Container fluid>
      <h2 className="mb-4">Visitor Registration</h2>
      
      <Row>
        <Col md={8}>
          <Card>
            <Card.Body>
              <Form onSubmit={handleSubmit}>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Full Name *</Form.Label>
                      <Form.Control
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        placeholder="Enter visitor name"
                      />
                    </Form.Group>
                  </Col>
                  
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Phone Number *</Form.Label>
                      <Form.Control
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        required
                        placeholder="Enter phone number"
                      />
                    </Form.Group>
                  </Col>
                </Row>
                
                <Form.Group className="mb-3">
                  <Form.Label>Address *</Form.Label>
                  <Form.Control
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    required
                    placeholder="Enter address"
                  />
                </Form.Group>
                
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Citizenship No. *</Form.Label>
                      <Form.Control
                        name="citizenshipNo"
                        value={formData.citizenshipNo}
                        onChange={handleChange}
                        required
                        placeholder="Enter citizenship number"
                      />
                    </Form.Group>
                  </Col>
                  
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Purpose of Visit *</Form.Label>
                      <Form.Control
                        name="purpose"
                        value={formData.purpose}
                        onChange={handleChange}
                        required
                        placeholder="Enter purpose"
                      />
                    </Form.Group>
                  </Col>
                </Row>
                
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Department *</Form.Label>
                      <Form.Select
                        name="department"
                        value={formData.department}
                        onChange={handleChange}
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
                  </Col>
                  
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Officer to Meet *</Form.Label>
                      <Form.Control
                        name="officerToMeet"
                        value={formData.officerToMeet}
                        onChange={handleChange}
                        required
                        placeholder="Enter officer name"
                      />
                    </Form.Group>
                  </Col>
                </Row>
                
                <Button 
                  type="submit" 
                  variant="primary" 
                  disabled={loading}
                  className="w-100"
                >
                  {loading ? 'Registering...' : 'Register Visitor'}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={4}>
          {visitorData && (
            <Card>
              <Card.Body className="text-center">
                <h5>Visitor Pass</h5>
                <Alert variant="info">
                  <strong>Visitor ID:</strong> {visitorData.visitorId}<br/>
                  <strong>Status:</strong> {visitorData.status}<br/>
                  <strong>Entry Time:</strong> {new Date(visitorData.entryTime).toLocaleString()}
                </Alert>
                
                <div className="mb-3">
                  <QRCode 
                    value={JSON.stringify({
                      id: visitorData.visitorId,
                      name: visitorData.name,
                      time: visitorData.entryTime
                    })}
                    size={200}
                  />
                </div>
                
                <Button 
                  variant="outline-primary" 
                  onClick={() => window.print()}
                  className="w-100"
                >
                  Print Gate Pass
                </Button>
              </Card.Body>
            </Card>
          )}
        </Col>
      </Row>
    </Container>
  );
};

export default VisitorRegistration;