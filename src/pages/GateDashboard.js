import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Alert, 
  Spinner, 
  Button,
  Badge,
  ListGroup,
  Modal,
  Form,
  InputGroup
} from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { 
  PeopleFill,
  ClockFill,
  CheckCircleFill,
  ExclamationTriangleFill,
  QrCodeScan,
  ListUl,
  BoxArrowRight,
  FileEarmarkText,
  DoorClosed,
  GeoAlt,
  Search,
  PersonCheck,
  PersonX
} from 'react-bootstrap-icons';

const GateDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const [gateStats, setGateStats] = useState({
    total: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    preApproved: 0,
    walkin: 0,
    emergency: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gateInfo, setGateInfo] = useState(null);
  const [recentVisitors, setRecentVisitors] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  
  // New state for modals and actions
  const [showScanner, setShowScanner] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [visitorId, setVisitorId] = useState('');
  const [checkingIn, setCheckingIn] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [visitorSearch, setVisitorSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedVisitor, setSelectedVisitor] = useState(null);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user) {
      setError('Please login to access the gate dashboard');
      setLoading(false);
      return;
    }

    // Check if user is a gate operator
    if (user.role !== 'gate_operator' && user.role !== 'security_supervisor') {
      setError(`This dashboard is only for gate operators and security supervisors. Your role is: ${user.role}`);
      setLoading(false);
      return;
    }

    // Check for gate assignment
    if (!user.gate && !user.gateId) {
      setError('No gate assigned to your account. Please contact an administrator.');
      setLoading(false);
      return;
    }

    fetchGateData();
  }, [user, authLoading]);

  const fetchGateData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Get gate ID - handle both populated object and ID string
      let gateId;
      
      if (typeof user.gate === 'string') {
        gateId = user.gate;
      } else if (user.gate && user.gate._id) {
        gateId = user.gate._id;
      } else if (user.gateId) {
        gateId = user.gateId;
      } else {
        throw new Error('Gate assignment not found in user data');
      }
      
      console.log('Fetching data for gate ID:', gateId);
      
      // Fetch all data in parallel for better performance
      const [gateRes, statsRes, visitorsRes] = await Promise.all([
        axios.get(`http://localhost:5000/api/gates/${gateId}`),
        axios.get(`http://localhost:5000/api/visitors/gate/${gateId}/today-stats`),
        axios.get(`http://localhost:5000/api/visitors/gate/${gateId}?limit=10&status=in_progress`)
      ]);
      
      setGateInfo(gateRes.data.gate);
      setGateStats(statsRes.data.stats || {});
      setRecentVisitors(visitorsRes.data.visitors || []);
      
      console.log('Gate data loaded successfully:', gateRes.data.gate);
      
    } catch (error) {
      console.error('Failed to fetch gate data:', error);
      
      if (error.response?.status === 404) {
        setError('Your assigned gate was not found in the system. Please contact administrator.');
      } else if (error.response?.status === 401 || error.response?.status === 403) {
        setError('You do not have permission to access this gate.');
      } else if (error.message === 'Gate assignment not found in user data') {
        setError('No gate assigned to your account. Please contact an administrator.');
      } else {
        const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to load gate dashboard';
        toast.error(errorMessage);
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const refreshData = () => {
    setRefreshing(true);
    fetchGateData();
  };

  const handleQuickAction = (action) => {
    switch(action) {
      case 'scan':
        setShowScanner(true);
        setCheckingIn(true);
        break;
      case 'checkout':
        setShowCheckout(true);
        setCheckingIn(false);
        break;
      case 'report':
        window.location.href = '/reports/daily';
        break;
      default:
        break;
    }
  };

  const handleManualCheckInOut = async (e) => {
    e.preventDefault();
    
    if (!visitorId.trim()) {
      toast.error('Please enter a visitor ID');
      return;
    }

    setProcessing(true);
    
    try {
      let endpoint;
      let actionText = checkingIn ? 'checked in' : 'checked out';
      
      // Use the correct endpoint based on your API structure
      if (checkingIn) {
        endpoint = `http://localhost:5000/api/visitors/${visitorId}/checkin`;
      } else {
        endpoint = `http://localhost:5000/api/visitors/${visitorId}/checkout`;
      }
      
      const response = await axios.post(endpoint, {
        gateId: gateInfo?._id,
        operatorId: user._id
      });
      
      toast.success(`Visitor ${response.data.visitor.visitorId} successfully ${actionText}`);
      refreshData();
      
      // Reset and close modal
      setVisitorId('');
      setShowScanner(false);
      setShowCheckout(false);
      
    } catch (error) {
      console.error('Check in/out error:', error);
      
      // Check if it's a 404 error (wrong endpoint structure)
      if (error.response?.status === 404) {
        toast.error(`API endpoint not found. Please check your backend routes. Trying to access: ${error.config.url}`);
      } else {
        const errorMessage = error.response?.data?.message || error.response?.data?.error || `Failed to ${checkingIn ? 'check in' : 'check out'} visitor`;
        toast.error(errorMessage);
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleSearchVisitors = async () => {
    if (!visitorSearch.trim()) {
      toast.error('Please enter search criteria');
      return;
    }

    try {
      // Try multiple possible endpoints
      let endpoint;
      
      // Try different search endpoint patterns
      try {
        endpoint = `http://localhost:5000/api/visitors/search?query=${visitorSearch}`;
        const response = await axios.get(endpoint);
        setSearchResults(response.data.visitors || response.data || []);
      } catch (searchError) {
        // Fallback to getting all visitors and filtering client-side
        const allResponse = await axios.get('http://localhost:5000/api/visitors');
        const allVisitors = allResponse.data.visitors || allResponse.data || [];
        
        // Filter by search term
        const filtered = allVisitors.filter(visitor => 
          visitor.visitorId?.toLowerCase().includes(visitorSearch.toLowerCase()) ||
          visitor.name?.toLowerCase().includes(visitorSearch.toLowerCase()) ||
          visitor.phone?.includes(visitorSearch) ||
          visitor.department?.name?.toLowerCase().includes(visitorSearch.toLowerCase())
        );
        
        setSearchResults(filtered.slice(0, 10)); // Limit to 10 results
      }
    } catch (error) {
      console.error('Search error:', error);
      toast.error('Failed to search visitors');
      setSearchResults([]);
    }
  };

  const handleCheckInOutVisitor = async (visitor, action) => {
    try {
      let endpoint;
      let actionText = action === 'checkin' ? 'checked in' : 'checked out';
      const visitorId = visitor._id || visitor.id || visitor.visitorId;
      
      if (!visitorId) {
        toast.error('Visitor ID not found');
        return;
      }
      
      // Try different endpoint patterns based on your API
      if (action === 'checkin') {
        endpoint = `http://localhost:5000/api/visitors/${visitorId}/checkin`;
      } else {
        endpoint = `http://localhost:5000/api/visitors/${visitorId}/checkout`;
      }
      
      const response = await axios.post(endpoint, {
        gateId: gateInfo?._id,
        operatorId: user._id
      });
      
      toast.success(`Visitor ${visitor.visitorId || visitor.name} successfully ${actionText}`);
      refreshData();
      setSearchResults([]);
      setVisitorSearch('');
      setSelectedVisitor(null);
      
    } catch (error) {
      console.error('Check in/out error:', error);
      
      if (error.response?.status === 404) {
        // Try alternative endpoint pattern
        toast.warning('Trying alternative endpoint...');
        
        try {
          // Alternative endpoint pattern
          const altEndpoint = action === 'checkin' 
            ? `http://localhost:5000/api/visitor/checkin/${visitor._id || visitor.id}`
            : `http://localhost:5000/api/visitor/checkout/${visitor._id || visitor.id}`;
            
          const altResponse = await axios.post(altEndpoint, {
            gateId: gateInfo?._id,
            operatorId: user._id
          });
          
          toast.success(`Visitor ${visitor.visitorId || visitor.name} successfully ${actionText}`);
          refreshData();
          setSearchResults([]);
          setVisitorSearch('');
          
        } catch (altError) {
          const errorMessage = altError.response?.data?.message || 
                              altError.response?.data?.error || 
                              `Failed to ${action} visitor. Please check API endpoints.`;
          toast.error(errorMessage);
        }
      } else {
        const errorMessage = error.response?.data?.message || 
                            error.response?.data?.error || 
                            `Failed to ${action} visitor`;
        toast.error(errorMessage);
      }
    }
  };

  // Modals for scanner and checkout
  const ScannerModal = () => (
    <Modal show={showScanner} onHide={() => setShowScanner(false)} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>
          <QrCodeScan className="me-2" />
          {checkingIn ? 'Check-in Visitor' : 'Check-out Visitor'}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="text-center mb-4">
          <div className="bg-dark rounded p-4 mb-3" style={{ height: '300px' }}>
            <div className="d-flex flex-column justify-content-center align-items-center h-100 text-light">
              <QrCodeScan size={80} />
              <h4 className="mt-3">QR Scanner</h4>
              <p className="text-muted">Camera scanning coming soon</p>
              <small>For now, use manual input below</small>
            </div>
          </div>
          
          <p className="text-muted mb-3">or enter visitor ID manually:</p>
          
          <Form onSubmit={handleManualCheckInOut}>
            <InputGroup className="mb-3">
              <InputGroup.Text>
                <Search />
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Enter Visitor ID (e.g., VIS001)"
                value={visitorId}
                onChange={(e) => setVisitorId(e.target.value)}
                required
              />
              <Button 
                variant={checkingIn ? "success" : "warning"}
                type="submit"
                disabled={processing}
              >
                {processing ? (
                  <Spinner animation="border" size="sm" className="me-2" />
                ) : checkingIn ? (
                  <PersonCheck className="me-2" />
                ) : (
                  <PersonX className="me-2" />
                )}
                {checkingIn ? 'Check In' : 'Check Out'}
              </Button>
            </InputGroup>
          </Form>
          
          <div className="mt-3">
            <small className="text-muted">
              Tip: You can also scan a visitor QR code or search for visitors in the Check-out modal.
            </small>
          </div>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={() => setShowScanner(false)}>
          Cancel
        </Button>
        <Button variant="primary" onClick={() => {
          toast.info('Camera scanner will be implemented soon');
        }}>
          Open Camera Scanner
        </Button>
      </Modal.Footer>
    </Modal>
  );

  const CheckoutModal = () => (
    <Modal show={showCheckout} onHide={() => setShowCheckout(false)} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>
          <BoxArrowRight className="me-2" />
          Check-out Visitor
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="mb-4">
          <Form onSubmit={(e) => { e.preventDefault(); handleSearchVisitors(); }}>
            <InputGroup>
              <Form.Control
                type="text"
                placeholder="Search by Visitor ID, Name, Phone, or Department"
                value={visitorSearch}
                onChange={(e) => setVisitorSearch(e.target.value)}
              />
              <Button variant="primary" onClick={handleSearchVisitors}>
                <Search className="me-2" />
                Search
              </Button>
            </InputGroup>
          </Form>
        </div>
        
        {searchResults.length > 0 ? (
          <div className="table-responsive">
            <table className="table table-hover">
              <thead>
                <tr>
                  <th>Visitor ID</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {searchResults.map(visitor => (
                  <tr key={visitor._id || visitor.id}>
                    <td>
                      <Badge bg="light" text="dark">
                        {visitor.visitorId || 'N/A'}
                      </Badge>
                    </td>
                    <td>{visitor.name || 'Unknown'}</td>
                    <td>{visitor.phone || 'N/A'}</td>
                    <td>{visitor.department?.name || visitor.department || 'N/A'}</td>
                    <td>
                      <Badge bg={visitor.status === 'in_progress' ? 'warning' : 'secondary'}>
                        {visitor.status || 'unknown'}
                      </Badge>
                    </td>
                    <td>
                      {visitor.status === 'in_progress' ? (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleCheckInOutVisitor(visitor, 'checkout')}
                        >
                          Check Out
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => handleCheckInOutVisitor(visitor, 'checkin')}
                        >
                          Check In
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : visitorSearch ? (
          <div className="text-center py-4">
            <Search size={48} className="text-muted mb-3" />
            <p className="text-muted">No visitors found matching "{visitorSearch}"</p>
            <Button 
              variant="outline-primary" 
              size="sm"
              onClick={() => window.location.href = '/visitor/all'}
            >
              View All Visitors
            </Button>
          </div>
        ) : (
          <div className="text-center py-4">
            <Search size={48} className="text-muted mb-3" />
            <p className="text-muted">Search for visitors to check out</p>
            <p className="text-muted small mb-3">You can search by Visitor ID, Name, Phone, or Department</p>
            <Button 
              variant="outline-primary"
              onClick={() => window.location.href = '/visitor/all'}
            >
              <ListUl className="me-2" />
              Go to Visitor List
            </Button>
          </div>
        )}
        
        {recentVisitors.length > 0 && (
          <div className="mt-4 pt-3 border-top">
            <h6>Active Visitors at Your Gate:</h6>
            <div className="list-group">
              {recentVisitors.slice(0, 5).map(visitor => (
                <div key={visitor._id} className="list-group-item list-group-item-action">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <div className="fw-bold">{visitor.name}</div>
                      <small className="text-muted">
                        ID: {visitor.visitorId} • 
                        Dept: {visitor.department?.name || 'Unknown'} • 
                        Entry: {new Date(visitor.entryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </small>
                    </div>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleCheckInOutVisitor(visitor, 'checkout')}
                    >
                      Check Out
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={() => setShowCheckout(false)}>
          Close
        </Button>
        <Button variant="primary" onClick={() => {
          setShowCheckout(false);
          setShowScanner(true);
          setCheckingIn(false);
        }}>
          <QrCodeScan className="me-2" />
          Scan QR to Check-out
        </Button>
      </Modal.Footer>
    </Modal>
  );

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
        <p className="mt-3 text-muted">Loading gate dashboard...</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4">
      {/* Header Section */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="mb-1">
            <DoorClosed className="me-2" />
            Gate Dashboard
          </h1>
          <p className="text-muted mb-0">
            Real-time monitoring and management of gate activities
          </p>
        </div>
        <div className="d-flex gap-2">
          <Button 
            variant="outline-primary" 
            onClick={refreshData}
            disabled={refreshing}
          >
            {refreshing ? (
              <Spinner animation="border" size="sm" className="me-2" />
            ) : (
              <ClockFill className="me-2" />
            )}
            Refresh
          </Button>
          <Button 
            variant="primary"
            onClick={() => handleQuickAction('scan')}
          >
            <QrCodeScan className="me-2" />
            Scan QR
          </Button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="danger" className="mb-4 shadow-sm">
          <Alert.Heading>
            <ExclamationTriangleFill className="me-2" />
            Unable to Load Dashboard
          </Alert.Heading>
          <p>{error}</p>
          <div className="d-flex gap-2">
            <Button variant="primary" onClick={refreshData} disabled={refreshing}>
              Try Again
            </Button>
            {user?.role === 'gate_operator' && (
              <Button variant="outline-secondary" onClick={() => window.location.href = '/support'}>
                Contact Support
              </Button>
            )}
          </div>
        </Alert>
      )}

      {/* Main Content - Only show if no error */}
      {!error && gateInfo && (
        <>
          {/* Gate Info Banner */}
          <Alert variant="info" className="mb-4 shadow-sm">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <Alert.Heading className="mb-1">
                  <GeoAlt className="me-2" />
                  {gateInfo.name}
                </Alert.Heading>
                <p className="mb-0">
                  Gate #{gateInfo.gateNumber} • {gateInfo.location || 'Main Entrance'}
                  {gateInfo.description && ` • ${gateInfo.description}`}
                </p>
              </div>
              <Badge bg="light" text="dark" className="fs-6">
                {user.role === 'gate_operator' ? 'Gate Operator' : 'Security Supervisor'}
              </Badge>
            </div>
          </Alert>

          {/* Statistics Cards */}
          <Row className="mb-4">
            <Col xl={3} lg={4} md={6} className="mb-3">
              <Card className="h-100 shadow-sm border-primary border-top border-3">
                <Card.Body className="text-center">
                  <PeopleFill size={24} className="text-primary mb-2" />
                  <Card.Title className="text-muted">Total Today</Card.Title>
                  <h1 className="display-5 fw-bold text-primary">{gateStats.total || 0}</h1>
                  <Card.Text className="text-muted small">Visitors today</Card.Text>
                </Card.Body>
              </Card>
            </Col>

            <Col xl={3} lg={4} md={6} className="mb-3">
              <Card className="h-100 shadow-sm border-warning border-top border-3">
                <Card.Body className="text-center">
                  <ClockFill size={24} className="text-warning mb-2" />
                  <Card.Title className="text-muted">Currently Inside</Card.Title>
                  <h1 className="display-5 fw-bold text-warning">{gateStats.inProgress || 0}</h1>
                  <Card.Text className="text-muted small">Active visitors</Card.Text>
                </Card.Body>
              </Card>
            </Col>

            <Col xl={3} lg={4} md={6} className="mb-3">
              <Card className="h-100 shadow-sm border-success border-top border-3">
                <Card.Body className="text-center">
                  <CheckCircleFill size={24} className="text-success mb-2" />
                  <Card.Title className="text-muted">Completed</Card.Title>
                  <h1 className="display-5 fw-bold text-success">{gateStats.completed || 0}</h1>
                  <Card.Text className="text-muted small">Visits completed</Card.Text>
                </Card.Body>
              </Card>
            </Col>

            <Col xl={3} lg={4} md={6} className="mb-3">
              <Card className="h-100 shadow-sm border-danger border-top border-3">
                <Card.Body className="text-center">
                  <ExclamationTriangleFill size={24} className="text-danger mb-2" />
                  <Card.Title className="text-muted">Overdue</Card.Title>
                  <h1 className="display-5 fw-bold text-danger">{gateStats.overdue || 0}</h1>
                  <Card.Text className="text-muted small">Exceeding 6 hours</Card.Text>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Detailed Stats Row */}
          <Row className="mb-4">
            <Col lg={4} md={6} className="mb-3">
              <Card className="h-100 shadow-sm">
                <Card.Body>
                  <Card.Title className="d-flex align-items-center">
                    <PeopleFill className="me-2" />
                    Visitor Types
                  </Card.Title>
                  <ListGroup variant="flush">
                    <ListGroup.Item className="d-flex justify-content-between align-items-center">
                      <span>Pre-Approved</span>
                      <Badge bg="info" pill>{gateStats.preApproved || 0}</Badge>
                    </ListGroup.Item>
                    <ListGroup.Item className="d-flex justify-content-between align-items-center">
                      <span>Walk-in</span>
                      <Badge bg="secondary" pill>{gateStats.walkin || 0}</Badge>
                    </ListGroup.Item>
                    <ListGroup.Item className="d-flex justify-content-between align-items-center">
                      <span>Emergency</span>
                      <Badge bg="danger" pill>{gateStats.emergency || 0}</Badge>
                    </ListGroup.Item>
                  </ListGroup>
                </Card.Body>
              </Card>
            </Col>

            <Col lg={8} md={6} className="mb-3">
              <Card className="h-100 shadow-sm">
                <Card.Body>
                  <Card.Title className="d-flex justify-content-between align-items-center">
                    <span>
                      <ClockFill className="me-2" />
                      Recent Active Visitors
                    </span>
                    <Badge bg={recentVisitors.length > 0 ? 'warning' : 'success'}>
                      {recentVisitors.length} Active
                    </Badge>
                  </Card.Title>
                  
                  {recentVisitors.length > 0 ? (
                    <div className="table-responsive">
                      <table className="table table-hover mb-0">
                        <thead>
                          <tr>
                            <th>Visitor ID</th>
                            <th>Name</th>
                            <th>Entry Time</th>
                            <th>Department</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentVisitors.slice(0, 5).map(visitor => (
                            <tr key={visitor._id}>
                              <td>
                                <Badge bg="light" text="dark">
                                  {visitor.visitorId}
                                </Badge>
                              </td>
                              <td>{visitor.name}</td>
                              <td>
                                {new Date(visitor.entryTime).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </td>
                              <td>
                                {visitor.department?.name || 'Unknown'}
                              </td>
                              <td>
                                <Button
                                  size="sm"
                                  variant="outline-danger"
                                  onClick={() => handleCheckInOutVisitor(visitor, 'checkout')}
                                >
                                  Check Out
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <ClockFill size={48} className="text-muted mb-3" />
                      <p className="text-muted mb-0">No active visitors at the moment</p>
                    </div>
                  )}
                  
                  {recentVisitors.length > 5 && (
                    <div className="text-center mt-3">
                      <Button 
                        variant="link" 
                        size="sm"
                        onClick={() => window.location.href = `/visitor/all?gate=${gateInfo._id}`}
                      >
                        View all {recentVisitors.length} active visitors →
                      </Button>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Quick Actions & Gate Info */}
          <Row className="mb-4">
            <Col lg={6} className="mb-3">
              <Card className="h-100 shadow-sm">
                <Card.Body>
                  <Card.Title className="d-flex align-items-center">
                    <ListUl className="me-2" />
                    Quick Actions
                  </Card.Title>
                  <Row className="g-2">
                    <Col xs={6}>
                      <Button 
                        variant="outline-primary" 
                        className="w-100 h-100 d-flex flex-column align-items-center justify-content-center py-3"
                        onClick={() => handleQuickAction('scan')}
                      >
                        <QrCodeScan size={24} className="mb-2" />
                        <span>Scan QR</span>
                        <small className="text-muted mt-1">Check-in visitors</small>
                      </Button>
                    </Col>
                    <Col xs={6}>
                      <Button 
                        variant="outline-warning" 
                        className="w-100 h-100 d-flex flex-column align-items-center justify-content-center py-3"
                        onClick={() => handleQuickAction('checkout')}
                      >
                        <BoxArrowRight size={24} className="mb-2" />
                        <span>Check Out</span>
                        <small className="text-muted mt-1">Manual checkout</small>
                      </Button>
                    </Col>
                    <Col xs={6}>
                      <Button 
                        variant="outline-info" 
                        className="w-100 h-100 d-flex flex-column align-items-center justify-content-center py-3"
                        onClick={() => window.location.href = '/visitor/all'}
                      >
                        <ListUl size={24} className="mb-2" />
                        <span>Visitor List</span>
                        <small className="text-muted mt-1">View all visitors</small>
                      </Button>
                    </Col>
                    <Col xs={6}>
                      <Button 
                        variant="outline-success" 
                        className="w-100 h-100 d-flex flex-column align-items-center justify-content-center py-3"
                        onClick={() => window.location.href = '/reports/daily'}
                      >
                        <FileEarmarkText size={24} className="mb-2" />
                        <span>Reports</span>
                        <small className="text-muted mt-1">Generate reports</small>
                      </Button>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            </Col>

            <Col lg={6} className="mb-3">
              <Card className="h-100 shadow-sm">
                <Card.Body>
                  <Card.Title className="d-flex align-items-center">
                    <DoorClosed className="me-2" />
                    Gate Information
                  </Card.Title>
                  <ListGroup variant="flush">
                    <ListGroup.Item className="d-flex justify-content-between">
                      <span className="text-muted">Gate Name</span>
                      <span className="fw-semibold">{gateInfo.name}</span>
                    </ListGroup.Item>
                    <ListGroup.Item className="d-flex justify-content-between">
                      <span className="text-muted">Gate Number</span>
                      <Badge bg="primary">#{gateInfo.gateNumber}</Badge>
                    </ListGroup.Item>
                    <ListGroup.Item className="d-flex justify-content-between">
                      <span className="text-muted">Location</span>
                      <span>{gateInfo.location || 'Main Entrance'}</span>
                    </ListGroup.Item>
                    <ListGroup.Item className="d-flex justify-content-between">
                      <span className="text-muted">Status</span>
                      <Badge bg={gateInfo.isActive ? 'success' : 'danger'}>
                        {gateInfo.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </ListGroup.Item>
                    <ListGroup.Item className="d-flex justify-content-between">
                      <span className="text-muted">Operators</span>
                      <span>{gateInfo.operators?.length || 0} assigned</span>
                    </ListGroup.Item>
                    {gateInfo.description && (
                      <ListGroup.Item>
                        <span className="text-muted d-block mb-1">Description</span>
                        <span>{gateInfo.description}</span>
                      </ListGroup.Item>
                    )}
                  </ListGroup>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Help Card */}
          <Card className="shadow-sm">
            <Card.Body>
              <Card.Title className="d-flex align-items-center">
                <ExclamationTriangleFill className="me-2 text-warning" />
                Gate Operator Instructions
              </Card.Title>
              <Row>
                <Col md={4}>
                  <div className="d-flex mb-3">
                    <div className="me-3">
                      <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center" style={{width: '40px', height: '40px'}}>
                        1
                      </div>
                    </div>
                    <div>
                      <h6 className="mb-1">Check-in Process</h6>
                      <p className="text-muted small mb-0">
                        Scan visitor QR codes or manually register walk-in visitors. Verify identification documents.
                      </p>
                    </div>
                  </div>
                </Col>
                <Col md={4}>
                  <div className="d-flex mb-3">
                    <div className="me-3">
                      <div className="rounded-circle bg-warning text-white d-flex align-items-center justify-content-center" style={{width: '40px', height: '40px'}}>
                        2
                      </div>
                    </div>
                    <div>
                      <h6 className="mb-1">Monitor Visitors</h6>
                      <p className="text-muted small mb-0">
                        Keep track of active visitors. Flag overdue visitors exceeding 6 hours.
                      </p>
                    </div>
                  </div>
                </Col>
                <Col md={4}>
                  <div className="d-flex mb-3">
                    <div className="me-3">
                      <div className="rounded-circle bg-success text-white d-flex align-items-center justify-content-center" style={{width: '40px', height: '40px'}}>
                        3
                      </div>
                    </div>
                    <div>
                      <h6 className="mb-1">Check-out Procedure</h6>
                      <p className="text-muted small mb-0">
                        Scan QR codes upon exit or manually check out visitors. Update any notes.
                      </p>
                    </div>
                  </div>
                </Col>
              </Row>
              <div className="mt-3 pt-3 border-top">
                <small className="text-muted">
                  <ExclamationTriangleFill className="me-1" />
                  For emergency situations, use the emergency visitor registration option and notify security immediately.
                </small>
              </div>
            </Card.Body>
          </Card>
        </>
      )}

      {/* Footer */}
      <div className="mt-4 text-center text-muted small">
        <p className="mb-0">
          Last updated: {new Date().toLocaleTimeString()} • 
          Data refreshes every 60 seconds • 
          <Button variant="link" size="sm" className="p-0 ms-1" onClick={refreshData}>
            Refresh now
          </Button>
        </p>
      </div>

      {/* Modals */}
      <ScannerModal />
      <CheckoutModal />
    </div>
  );
};

export default GateDashboard;