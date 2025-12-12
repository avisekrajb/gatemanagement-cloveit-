import React, { useState, useEffect } from 'react';
import { Card, Badge, Button, Modal, Form, Row, Col, Alert } from 'react-bootstrap';
import { FaEdit, FaTrash, FaPlus, FaPowerOff, FaExclamationTriangle } from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';

const GateManagement = () => {
  const [gates, setGates] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingGate, setEditingGate] = useState(null);
  const [formData, setFormData] = useState({
    gateNumber: '',
    name: '',
    location: '',
    gateType: 'main',
    isActive: true
  });
  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState({});
  const [error, setError] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    fetchGates();
  }, []);

  // Set up axios interceptor for debugging
  useEffect(() => {
    // Add request interceptor
    const requestInterceptor = axios.interceptors.request.use(
      config => {
        console.log('Request:', {
          url: config.url,
          method: config.method,
          data: config.data,
          headers: config.headers
        });
        return config;
      },
      error => {
        console.error('Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor
    const responseInterceptor = axios.interceptors.response.use(
      response => {
        console.log('Response:', {
          status: response.status,
          data: response.data
        });
        return response;
      },
      error => {
        console.error('Response Error:', {
          status: error.response?.status,
          data: error.response?.data,
          config: error.config
        });
        return Promise.reject(error);
      }
    );

    // Cleanup interceptors
    return () => {
      axios.interceptors.request.eject(requestInterceptor);
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, []);

  const fetchGates = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const { data } = await axios.get('http://localhost:5000/api/gates', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (data.success) {
        setGates(data.gates || []);
      } else {
        throw new Error(data.error || 'Failed to fetch gates');
      }
    } catch (error) {
      console.error('Fetch gates error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      
      setError(error.response?.data?.error || error.message || 'Failed to fetch gates');
      toast.error(error.response?.data?.error || 'Failed to fetch gates');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const errors = {};
    
    if (!formData.gateNumber.trim()) {
      errors.gateNumber = 'Gate number is required';
    }
    
    if (!formData.name.trim()) {
      errors.name = 'Gate name is required';
    }
    
    if (formData.gateNumber.length > 10) {
      errors.gateNumber = 'Gate number cannot exceed 10 characters';
    }
    
    if (formData.name.length > 50) {
      errors.name = 'Gate name cannot exceed 50 characters';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    
    if (!validateForm()) {
      toast.error('Please fix the form errors');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Please login again');
        return;
      }

      const payload = {
        gateNumber: formData.gateNumber.trim(),
        name: formData.name.trim(),
        location: formData.location.trim(),
        gateType: formData.gateType,
        isActive: formData.isActive
      };

      console.log('Submitting gate data:', payload);

      let response;
      if (editingGate) {
        response = await axios.put(
          `http://localhost:5000/api/gates/${editingGate._id}`,
          payload,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
      } else {
        response = await axios.post(
          'http://localhost:5000/api/gates',
          payload,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
      }

      if (response.data.success) {
        toast.success(editingGate ? 'Gate updated successfully' : 'Gate created successfully');
        setShowModal(false);
        resetForm();
        fetchGates();
      } else {
        throw new Error(response.data.error || 'Operation failed');
      }
    } catch (error) {
      console.error('Error saving gate details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        config: error.config
      });
      
      const errorMessage = error.response?.data?.error || 
                          error.response?.data?.message || 
                          error.message || 
                          'Operation failed';
      
      setError(errorMessage);
      toast.error(errorMessage);
    }
  };

  const handleEdit = (gate) => {
    setEditingGate(gate);
    setFormData({
      gateNumber: gate.gateNumber || '',
      name: gate.name || '',
      location: gate.location || '',
      gateType: gate.gateType || 'main',
      isActive: gate.isActive !== undefined ? gate.isActive : true
    });
    setFormErrors({});
    setError(null);
    setShowModal(true);
  };

  const handleDelete = async (gateId) => {
    if (window.confirm('Are you sure you want to delete this gate? This will deactivate it.')) {
      try {
        const token = localStorage.getItem('token');
        await axios.delete(
          `http://localhost:5000/api/gates/${gateId}`,
          {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );
        toast.success('Gate deactivated successfully');
        fetchGates();
      } catch (error) {
        console.error('Delete error:', error);
        toast.error(error.response?.data?.error || 'Failed to delete gate');
      }
    }
  };

  const toggleGateStatus = async (gateId, currentStatus) => {
    const newStatus = !currentStatus;
    
    if (!newStatus && !window.confirm('Deactivate this gate?')) {
      return;
    }

    setStatusLoading(prev => ({ ...prev, [gateId]: true }));

    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `http://localhost:5000/api/gates/${gateId}`,
        { isActive: newStatus },
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      
      // Optimistic update
      setGates(prev => prev.map(gate => 
        gate._id === gateId ? { ...gate, isActive: newStatus } : gate
      ));
      
      toast.success(`Gate ${newStatus ? 'activated' : 'deactivated'}`);
    } catch (error) {
      console.error('Status toggle error:', error);
      toast.error(error.response?.data?.error || 'Failed to update status');
    } finally {
      setStatusLoading(prev => ({ ...prev, [gateId]: false }));
    }
  };

  const getGateTypeBadge = (type) => {
    const colors = {
      main: 'primary',
      parking: 'success',
      service: 'warning',
      emergency: 'danger',
      pedestrian: 'info',
      vehicle: 'dark'
    };
    return <Badge bg={colors[type] || 'secondary'}>{type}</Badge>;
  };

  const resetForm = () => {
    setEditingGate(null);
    setFormData({
      gateNumber: '',
      name: '',
      location: '',
      gateType: 'main',
      isActive: true
    });
    setFormErrors({});
    setError(null);
  };

  // Test backend connection
  const testBackendConnection = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/health');
      console.log('Backend health check:', response.data);
      toast.success('Backend is reachable');
    } catch (error) {
      console.error('Backend connection test failed:', error);
      toast.error('Backend is not reachable. Check if server is running.');
    }
  };

  return (
    <div className="container-fluid py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="mb-1">Gate Management</h2>
          <p className="text-muted mb-0">Manage all gates and their configurations</p>
        </div>
        <div className="d-flex gap-2">
          <Button 
            variant="outline-info" 
            onClick={testBackendConnection}
            size="sm"
            title="Test backend connection"
          >
            Test Connection
          </Button>
          <Button 
            variant="primary" 
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="d-flex align-items-center gap-2"
          >
            <FaPlus /> Add New Gate
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="danger" className="mb-4">
          <FaExclamationTriangle className="me-2" />
          {error}
          <div className="mt-2">
            <Button 
              variant="outline-danger" 
              size="sm" 
              onClick={() => {
                console.log('Current error state:', { error, gates, loading });
                testBackendConnection();
              }}
            >
              Debug Info
            </Button>
          </div>
        </Alert>
      )}

      {/* Loading state */}
      {loading && (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3">Loading gates...</p>
        </div>
      )}

      {/* Stats */}
      {!loading && (
        <>
          <Row className="mb-4">
            <Col md={3}>
              <Card className="border-0 shadow-sm">
                <Card.Body className="text-center">
                  <h3 className="text-primary mb-1">{gates.length}</h3>
                  <p className="text-muted mb-0">Total Gates</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="border-0 shadow-sm">
                <Card.Body className="text-center">
                  <h3 className="text-success mb-1">
                    {gates.filter(gate => gate.isActive).length}
                  </h3>
                  <p className="text-muted mb-0">Active</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="border-0 shadow-sm">
                <Card.Body className="text-center">
                  <h3 className="text-warning mb-1">
                    {gates.filter(gate => gate.gateType === 'main').length}
                  </h3>
                  <p className="text-muted mb-0">Main Gates</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="border-0 shadow-sm">
                <Card.Body className="text-center">
                  <h3 className="text-info mb-1">
                    {gates.reduce((sum, gate) => sum + (gate.operators?.length || 0), 0)}
                  </h3>
                  <p className="text-muted mb-0">Total Operators</p>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Gates Grid */}
          {gates.length === 0 ? (
            <Card className="border-0 shadow-sm">
              <Card.Body className="text-center py-5">
                <FaPlus size={48} className="text-muted mb-3" />
                <h4>No Gates Found</h4>
                <p className="text-muted mb-4">Get started by adding your first gate</p>
                <Button 
                  variant="primary"
                  onClick={() => {
                    resetForm();
                    setShowModal(true);
                  }}
                >
                  <FaPlus className="me-2" /> Add New Gate
                </Button>
              </Card.Body>
            </Card>
          ) : (
            <Row>
              {gates.map(gate => (
                <Col md={4} lg={3} key={gate._id} className="mb-4">
                  <Card className="h-100 border-0 shadow-sm hover-shadow">
                    <Card.Body>
                      <div className="d-flex justify-content-between align-items-start mb-3">
                        <div>
                          <Card.Title className="mb-1">{gate.name}</Card.Title>
                          <Card.Subtitle className="text-muted small">
                            ID: {gate.gateNumber}
                          </Card.Subtitle>
                        </div>
                        {getGateTypeBadge(gate.gateType)}
                      </div>
                      
                      <div className="mb-3">
                        <p className="mb-1 small">
                          <strong>Location:</strong><br/>
                          <span className="text-muted">{gate.location || 'Not specified'}</span>
                        </p>
                        <p className="mb-1 small">
                          <strong>Operators:</strong> {gate.operators?.length || 0}
                        </p>
                        <p className="mb-0">
                          <Badge bg={gate.isActive ? 'success' : 'secondary'}>
                            {gate.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </p>
                      </div>
                      
                      <div className="d-flex justify-content-between mt-3">
                        <Button
                          size="sm"
                          variant="outline-primary"
                          onClick={() => handleEdit(gate)}
                          title="Edit"
                        >
                          <FaEdit />
                        </Button>
                        
                        <Button
                          size="sm"
                          variant={gate.isActive ? 'outline-danger' : 'outline-success'}
                          onClick={() => toggleGateStatus(gate._id, gate.isActive)}
                          disabled={statusLoading[gate._id]}
                          title={gate.isActive ? 'Deactivate' : 'Activate'}
                        >
                          {statusLoading[gate._id] ? (
                            <span className="spinner-border spinner-border-sm" />
                          ) : (
                            <>
                              <FaPowerOff className={gate.isActive ? '' : 'text-success'} />
                              <span className="ms-1 d-none d-md-inline">
                                {gate.isActive ? 'Deactivate' : 'Activate'}
                              </span>
                            </>
                          )}
                        </Button>
                        
                        <Button
                          size="sm"
                          variant="outline-danger"
                          onClick={() => handleDelete(gate._id)}
                          title="Delete"
                        >
                          <FaTrash />
                        </Button>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </>
      )}

      {/* Modal */}
      <Modal show={showModal} onHide={() => {
        setShowModal(false);
        resetForm();
      }} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            {editingGate ? 'Edit Gate' : 'Add New Gate'}
          </Modal.Title>
        </Modal.Header>
        
        <Form onSubmit={handleSubmit} noValidate>
          <Modal.Body>
            {error && (
              <Alert variant="danger" className="mb-3">
                <FaExclamationTriangle className="me-2" />
                {error}
              </Alert>
            )}
            
            <Form.Group className="mb-3">
              <Form.Label>
                Gate Number <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                value={formData.gateNumber}
                onChange={(e) => {
                  setFormData({...formData, gateNumber: e.target.value});
                  if (formErrors.gateNumber) setFormErrors({...formErrors, gateNumber: ''});
                }}
                isInvalid={!!formErrors.gateNumber}
                required
                placeholder="G001"
                maxLength="10"
              />
              <Form.Control.Feedback type="invalid">
                {formErrors.gateNumber}
              </Form.Control.Feedback>
              <Form.Text className="text-muted">
                Unique identifier (max 10 chars)
              </Form.Text>
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>
                Gate Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData({...formData, name: e.target.value});
                  if (formErrors.name) setFormErrors({...formErrors, name: ''});
                }}
                isInvalid={!!formErrors.name}
                required
                placeholder="Main Entrance Gate"
                maxLength="50"
              />
              <Form.Control.Feedback type="invalid">
                {formErrors.name}
              </Form.Control.Feedback>
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Location</Form.Label>
              <Form.Control
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
                placeholder="North Side, Building A"
                maxLength="100"
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Gate Type</Form.Label>
              <Form.Select
                value={formData.gateType}
                onChange={(e) => setFormData({...formData, gateType: e.target.value})}
              >
                <option value="main">Main Gate</option>
                <option value="parking">Parking Gate</option>
                <option value="service">Service Gate</option>
                <option value="emergency">Emergency Gate</option>
                <option value="pedestrian">Pedestrian Gate</option>
                <option value="vehicle">Vehicle Gate</option>
              </Form.Select>
            </Form.Group>
            
            {editingGate && (
              <Form.Group className="mb-3">
                <Form.Check
                  type="switch"
                  label="Gate Active"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                />
              </Form.Group>
            )}
          </Modal.Body>
          
          <Modal.Footer>
            <Button 
              variant="secondary" 
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button 
              variant="primary" 
              type="submit"
              disabled={!formData.gateNumber.trim() || !formData.name.trim()}
            >
              {editingGate ? 'Update' : 'Create'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default GateManagement;