import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Table, 
  Badge, 
  Button, 
  Modal, 
  Form, 
  Alert,
  Spinner 
} from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import { format } from 'date-fns';

const DepartmentDashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState({
    upcomingAppointments: [],
    waitingVisitors: [],
    currentVisitors: [],
    pendingApprovals: [],
    stats: {
      upcomingCount: 0,
      waitingCount: 0,
      currentCount: 0,
      pendingCount: 0
    }
  });
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [preApprovalForm, setPreApprovalForm] = useState({
    name: '',
    phone: '',
    citizenshipNo: '',
    purpose: '',
    officerToMeet: '',
    visitDate: format(new Date(), 'yyyy-MM-dd')
  });

  useEffect(() => {
    if (user?.department?._id) {
      fetchDepartmentData();
    }
  }, [user]);

  const fetchDepartmentData = async () => {
    if (!user?.department?._id) {
      toast.error('No department assigned to your account');
      return;
    }

    setLoading(true);
    try {
      // Try the department dashboard endpoint if it exists
      try {
        const { data } = await axios.get(`http://localhost:5000/api/departments/${user.department._id}/dashboard`);
        if (data.success) {
          setDashboardData({
            upcomingAppointments: data.upcomingAppointments || [],
            waitingVisitors: data.waitingVisitors || [],
            currentVisitors: data.currentVisitors || [],
            pendingApprovals: data.pendingApprovals || [],
            stats: data.stats || {
              upcomingCount: 0,
              waitingCount: 0,
              currentCount: 0,
              pendingCount: 0
            }
          });
        }
      } catch (dashboardError) {
        // If dashboard endpoint doesn't exist, fetch manually
        await fetchDataManually();
      }
    } catch (error) {
      console.error('Failed to load department data:', error);
      toast.error('Failed to load department dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchDataManually = async () => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      
      // Fetch all visitors and filter by department
      const { data } = await axios.get('http://localhost:5000/api/visitors', {
        params: { 
          department: user.department._id,
          fromDate: today
        }
      });

      const visitors = data.visitors || [];
      
      // Calculate dashboard data from visitors
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      
      const upcomingAppointments = visitors.filter(v => 
        v.visitType === 'pre_approved' && 
        v.status === 'pre_approved' &&
        v.visitDate && new Date(v.visitDate) > new Date()
      ).slice(0, 10);
      
      const waitingVisitors = visitors.filter(v => 
        v.status === 'in_progress' &&
        v.entryTime && new Date(v.entryTime) >= todayStart &&
        !v.exitTime
      ).slice(0, 10);
      
      const currentVisitors = visitors.filter(v => 
        v.status === 'in_progress' &&
        v.entryTime && new Date(v.entryTime) >= new Date(Date.now() - 2 * 60 * 60 * 1000)
      ).slice(0, 10);
      
      const pendingApprovals = visitors.filter(v => 
        v.status === 'pending_approval'
      ).slice(0, 10);

      setDashboardData({
        upcomingAppointments,
        waitingVisitors,
        currentVisitors,
        pendingApprovals,
        stats: {
          upcomingCount: upcomingAppointments.length,
          waitingCount: waitingVisitors.length,
          currentCount: currentVisitors.length,
          pendingCount: pendingApprovals.length
        }
      });
    } catch (error) {
      console.error('Manual fetch failed:', error);
      toast.error('Failed to load department data');
    }
  };

  const handlePreApprovalSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:5000/api/visitors/pre-approval', {
        ...preApprovalForm,
        department: user.department._id,
        requestedBy: user._id
      });

      if (response.data.success) {
        toast.success('Pre-approval request submitted successfully');
        setShowModal(false);
        setPreApprovalForm({
          name: '',
          phone: '',
          citizenshipNo: '',
          purpose: '',
          officerToMeet: '',
          visitDate: format(new Date(), 'yyyy-MM-dd')
        });
        fetchDepartmentData();
      }
    } catch (error) {
      console.error('Pre-approval error:', error);
      toast.error(error.response?.data?.message || 'Failed to submit request');
    }
  };

  const handleApproveReject = async (visitorId, action) => {
    try {
      let statusValue;
      
      // Map action to correct status value
      if (action === 'approve') {
        statusValue = 'pre_approved'; // Changed from 'approved' to 'pre_approved'
      } else if (action === 'reject') {
        statusValue = 'rejected';
      } else {
        toast.error('Invalid action');
        return;
      }

      console.log(`Sending ${action} request for visitor ${visitorId} with status: ${statusValue}`);
      
      const response = await axios.put(`http://localhost:5000/api/visitors/${visitorId}/status`, {
        status: statusValue,
        departmentId: user.department._id,
        action: action // Adding action parameter for backend if needed
      });

      console.log('Response:', response.data);

      if (response.data.success) {
        toast.success(`Request ${action}d successfully`);
        fetchDepartmentData();
      } else {
        toast.error(response.data.message || `Failed to ${action} request`);
      }
    } catch (error) {
      console.error(`${action} error:`, error);
      console.error('Error details:', error.response?.data);
      toast.error(error.response?.data?.message || `Failed to ${action} request`);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
        <p className="mt-3">Loading department dashboard...</p>
      </div>
    );
  }

  if (!user?.department) {
    return (
      <Alert variant="warning">
        <Alert.Heading>No Department Assigned</Alert.Heading>
        <p>Your account is not associated with any department. Please contact administrator.</p>
      </Alert>
    );
  }

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Department Dashboard - {user.department.name}</h2>
        <Button variant="primary" onClick={() => setShowModal(true)}>
          + Pre-approve Visitor
        </Button>
      </div>
      
      <Row className="mb-4">
        <Col md={3} sm={6} xs={12} className="mb-3">
          <Card className="text-center h-100">
            <Card.Body>
              <Card.Title>Upcoming Appointments</Card.Title>
              <h1 className="display-4">{dashboardData.stats.upcomingCount}</h1>
              <Card.Text className="text-muted">
                Visitors scheduled for future dates
              </Card.Text>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={3} sm={6} xs={12} className="mb-3">
          <Card className="text-center h-100">
            <Card.Body>
              <Card.Title>Waiting Visitors</Card.Title>
              <h1 className="display-4 text-warning">{dashboardData.stats.waitingCount}</h1>
              <Card.Text className="text-muted">
                Checked in and waiting
              </Card.Text>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={3} sm={6} xs={12} className="mb-3">
          <Card className="text-center h-100">
            <Card.Body>
              <Card.Title>With Staff</Card.Title>
              <h1 className="display-4 text-info">{dashboardData.stats.currentCount}</h1>
              <Card.Text className="text-muted">
                Currently in meeting
              </Card.Text>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={3} sm={6} xs={12} className="mb-3">
          <Card className="text-center h-100">
            <Card.Body>
              <Card.Title>Pending Approvals</Card.Title>
              <h1 className="display-4 text-secondary">{dashboardData.stats.pendingCount}</h1>
              <Card.Text className="text-muted">
                Awaiting approval
              </Card.Text>
            </Card.Body>
          </Card>
        </Col>
      </Row>
      
      {/* Pending Approvals Table */}
      <Row>
        <Col xs={12}>
          {dashboardData.pendingApprovals?.length > 0 ? (
            <Card className="mb-4">
              <Card.Header className="bg-light">
                <Card.Title className="mb-0">Pending Approvals</Card.Title>
              </Card.Header>
              <Card.Body>
                <Table responsive hover>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Visitor</th>
                      <th>Phone</th>
                      <th>Purpose</th>
                      <th>Officer to Meet</th>
                      <th>Requested For</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardData.pendingApprovals.map((visitor, index) => (
                      <tr key={visitor._id}>
                        <td>{index + 1}</td>
                        <td>
                          <div>
                            <strong>{visitor.name}</strong>
                            {visitor.citizenshipNo && (
                              <div className="small text-muted">CID: {visitor.citizenshipNo}</div>
                            )}
                          </div>
                        </td>
                        <td>{visitor.phone}</td>
                        <td>
                          <Badge bg="info" className="text-wrap">
                            {visitor.purpose}
                          </Badge>
                        </td>
                        <td>{visitor.officerToMeet || 'N/A'}</td>
                        <td>
                          {visitor.visitDate ? 
                            format(new Date(visitor.visitDate), 'dd/MM/yyyy') : 
                            'N/A'
                          }
                        </td>
                        <td>
                          <div className="d-flex gap-2">
                            <Button 
                              size="sm" 
                              variant="success"
                              onClick={() => handleApproveReject(visitor._id, 'approve')}
                            >
                              Approve
                            </Button>
                            <Button 
                              size="sm" 
                              variant="danger"
                              onClick={() => handleApproveReject(visitor._id, 'reject')}
                            >
                              Reject
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          ) : (
            <Alert variant="info">
              No pending approvals at the moment.
            </Alert>
          )}
        </Col>
      </Row>

      {/* Current Visitors Table */}
      {dashboardData.currentVisitors?.length > 0 && (
        <Row className="mb-4">
          <Col xs={12}>
            <Card>
              <Card.Header className="bg-light">
                <Card.Title className="mb-0">Current Visitors with Staff</Card.Title>
              </Card.Header>
              <Card.Body>
                <Table responsive hover>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Visitor</th>
                      <th>Officer</th>
                      <th>Entry Time</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardData.currentVisitors.map((visitor, index) => (
                      <tr key={visitor._id}>
                        <td>{index + 1}</td>
                        <td>{visitor.name}</td>
                        <td>{visitor.officerToMeet || 'N/A'}</td>
                        <td>
                          {visitor.entryTime ? 
                            format(new Date(visitor.entryTime), 'hh:mm a') : 
                            'N/A'
                          }
                        </td>
                        <td>
                          {visitor.entryTime ? 
                            `${Math.round((new Date() - new Date(visitor.entryTime)) / (1000 * 60))} min` : 
                            'N/A'
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Upcoming Appointments Table */}
      {dashboardData.upcomingAppointments?.length > 0 && (
        <Row className="mb-4">
          <Col xs={12}>
            <Card>
              <Card.Header className="bg-light">
                <Card.Title className="mb-0">Upcoming Appointments</Card.Title>
              </Card.Header>
              <Card.Body>
                <Table responsive hover>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Visitor</th>
                      <th>Officer</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardData.upcomingAppointments.map((visitor, index) => (
                      <tr key={visitor._id}>
                        <td>{index + 1}</td>
                        <td>{visitor.name}</td>
                        <td>{visitor.officerToMeet || 'N/A'}</td>
                        <td>
                          {visitor.visitDate ? 
                            format(new Date(visitor.visitDate), 'dd/MM/yyyy') : 
                            'N/A'
                          }
                        </td>
                        <td>
                          {visitor.preferredTime || 'Anytime'}
                        </td>
                        <td>
                          <Badge bg="success">
                            Pre-approved
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
      
      {/* Pre-approval Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Pre-approve Visitor</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handlePreApprovalSubmit}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Visitor Name *</Form.Label>
                  <Form.Control
                    value={preApprovalForm.name}
                    onChange={(e) => setPreApprovalForm({...preApprovalForm, name: e.target.value})}
                    placeholder="Enter visitor's full name"
                    required
                  />
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Phone Number *</Form.Label>
                  <Form.Control
                    type="tel"
                    value={preApprovalForm.phone}
                    onChange={(e) => setPreApprovalForm({...preApprovalForm, phone: e.target.value})}
                    placeholder="Enter phone number"
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Citizenship No. *</Form.Label>
                  <Form.Control
                    value={preApprovalForm.citizenshipNo}
                    onChange={(e) => setPreApprovalForm({...preApprovalForm, citizenshipNo: e.target.value})}
                    placeholder="Enter citizenship number"
                    required
                  />
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Officer to Meet *</Form.Label>
                  <Form.Control
                    value={preApprovalForm.officerToMeet}
                    onChange={(e) => setPreApprovalForm({...preApprovalForm, officerToMeet: e.target.value})}
                    placeholder="Enter officer name"
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label>Purpose of Visit *</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={preApprovalForm.purpose}
                onChange={(e) => setPreApprovalForm({...preApprovalForm, purpose: e.target.value})}
                placeholder="Describe the purpose of the visit"
                required
              />
            </Form.Group>
            
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Visit Date *</Form.Label>
                  <Form.Control
                    type="date"
                    min={format(new Date(), 'yyyy-MM-dd')}
                    value={preApprovalForm.visitDate}
                    onChange={(e) => setPreApprovalForm({...preApprovalForm, visitDate: e.target.value})}
                    required
                  />
                  <Form.Text className="text-muted">
                    Select the date for the visit
                  </Form.Text>
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Submit Pre-approval Request
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default DepartmentDashboard;