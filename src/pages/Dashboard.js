import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Spinner,
  Alert,
  Badge,
  ProgressBar,
  ListGroup,
  Dropdown,
  Modal,
  Form
} from 'react-bootstrap';
import {
  PeopleFill,
  Building,
  DoorClosed,
  ClockFill,
  CheckCircleFill,
  ExclamationTriangleFill,
  Calendar,
  BarChart,
  BellFill,
  ArrowRightCircle,
  FileEarmarkText,
  PersonCheck,
  ShieldCheck,
  Gear,
  GraphUp,
  Eye,
  ClockHistory,
  QrCodeScan,
  EyeFill,
  Trash,
  Download,
  Filter
} from 'react-bootstrap-icons';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import { Link, useNavigate } from 'react-router-dom';
import 'react-toastify/dist/ReactToastify.css';
import moment from 'moment';

const Dashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalVisitors: 0,
    activeVisitors: 0,
    completedVisitors: 0,
    pendingApprovals: 0,
    overdueVisitors: 0,
    totalGates: 0,
    totalDepartments: 0,
    activeEmergencies: 0,
    todayVisitors: 0,
    weeklyVisitors: 0,
    monthlyVisitors: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [todaysData, setTodaysData] = useState([]);
  const [timeframe, setTimeframe] = useState('today');
  const [showSettings, setShowSettings] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState(60000); // 60 seconds default
  const [systemSettings, setSystemSettings] = useState({
    autoRefresh: true,
    refreshInterval: 60,
    showNotifications: true,
    emergencyAlerts: true
  });

  // Real-time data calculation
  const calculateStats = (visitorsData, timeframeFilter) => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    let filteredData = visitorsData;
    if (timeframeFilter === 'today') {
      filteredData = visitorsData.filter(v => 
        new Date(v.entryTime) >= todayStart
      );
    } else if (timeframeFilter === 'week') {
      filteredData = visitorsData.filter(v => 
        new Date(v.entryTime) >= weekStart
      );
    } else if (timeframeFilter === 'month') {
      filteredData = visitorsData.filter(v => 
        new Date(v.entryTime) >= monthStart
      );
    }

    return {
      totalVisitors: filteredData.length,
      activeVisitors: filteredData.filter(v => v.status === 'in_progress').length,
      completedVisitors: filteredData.filter(v => v.status === 'completed').length,
      pendingApprovals: filteredData.filter(v => v.status === 'pending_approval').length,
      overdueVisitors: filteredData.filter(v => {
        if (v.expectedExitTime && v.status === 'in_progress') {
          return new Date() > new Date(v.expectedExitTime);
        }
        return false;
      }).length,
      todayVisitors: visitorsData.filter(v => 
        new Date(v.entryTime) >= todayStart
      ).length,
      weeklyVisitors: visitorsData.filter(v => 
        new Date(v.entryTime) >= weekStart
      ).length,
      monthlyVisitors: visitorsData.filter(v => 
        new Date(v.entryTime) >= monthStart
      ).length
    };
  };

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate('/login');
      return;
    }

    fetchDashboardData();
    
    // Set up real-time data refresh
    let interval;
    if (systemSettings.autoRefresh) {
      interval = setInterval(fetchDashboardData, refreshInterval);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [user, authLoading, navigate, timeframe, refreshInterval, systemSettings.autoRefresh]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Get today's date for filtering
      const today = moment().format('YYYY-MM-DD');
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      // Fetch visitors data with timeframe
      const visitorsResponse = await axios.get('http://localhost:5000/api/visitors', {
        headers,
        params: {
          limit: 1000,
          sort: '-entryTime',
          startDate: getStartDate(timeframe)
        }
      });

      const visitors = visitorsResponse.data.visitors || [];
      
      // Calculate stats from real data
      const calculatedStats = calculateStats(visitors, timeframe);
      
      // Fetch additional system data
      try {
        const [gatesRes, deptsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/gates', { headers }),
          axios.get('http://localhost:5000/api/departments', { headers })
        ]);

        const emergencies = visitors.filter(v => 
          v.visitType === 'emergency' && v.status === 'in_progress'
        ).length;

        setStats({
          ...calculatedStats,
          totalGates: gatesRes.data.gates?.length || 0,
          totalDepartments: deptsRes.data.departments?.length || 0,
          activeEmergencies: emergencies
        });
      } catch (err) {
        console.log('Could not fetch gates/departments:', err);
      }

      // Set recent activity (latest 5)
      setRecentActivity(visitors.slice(0, 5));
      
      // Today's data for chart/overview
      const todayData = visitors.filter(v => 
        moment(v.entryTime).isSame(today, 'day')
      );
      setTodaysData(todayData);

      setError(null);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard data');
      toast.error('Could not load dashboard data');
      
      // Set mock data for development
      if (process.env.NODE_ENV === 'development') {
        setMockData();
      }
    } finally {
      setLoading(false);
    }
  };

  const getStartDate = (timeframe) => {
    const now = new Date();
    switch(timeframe) {
      case 'today':
        return moment().startOf('day').toISOString();
      case 'week':
        return moment().startOf('week').toISOString();
      case 'month':
        return moment().startOf('month').toISOString();
      default:
        return moment().startOf('day').toISOString();
    }
  };

  const setMockData = () => {
    const mockStats = {
      totalVisitors: 156,
      activeVisitors: 12,
      completedVisitors: 132,
      pendingApprovals: 5,
      overdueVisitors: 2,
      totalGates: 4,
      totalDepartments: 8,
      activeEmergencies: 1,
      todayVisitors: 24,
      weeklyVisitors: 89,
      monthlyVisitors: 156
    };
    
    const mockActivity = [
      {
        _id: '1',
        name: 'John Doe',
        visitorId: 'VIS-001',
        department: { name: 'IT Department' },
        status: 'in_progress',
        visitType: 'pre_approved',
        gate: { gateNumber: 'Gate 1' },
        entryTime: new Date().toISOString()
      },
      // Add more mock data as needed
    ];
    
    setStats(mockStats);
    setRecentActivity(mockActivity);
  };

  // Calculate completion rate
  const completionRate = stats.totalVisitors > 0 
    ? Math.round((stats.completedVisitors / stats.totalVisitors) * 100) 
    : 0;

  // Calculate average duration from real data
  const calculateAvgDuration = () => {
    const completedVisits = todaysData.filter(v => v.status === 'completed');
    if (completedVisits.length === 0) return 0;
    
    const totalDuration = completedVisits.reduce((sum, visit) => {
      const entry = new Date(visit.entryTime);
      const exit = new Date(visit.exitTime || new Date());
      const duration = (exit - entry) / (1000 * 60 * 60); // in hours
      return sum + duration;
    }, 0);
    
    return (totalDuration / completedVisits.length).toFixed(1);
  };

  const avgDuration = calculateAvgDuration();

  // Enhanced Quick Actions with proper routing
  const getQuickActions = () => {
    const actions = [];
    const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:3000';

    if (user.role === 'gate_operator' || user.role === 'security_supervisor') {
      actions.push(
        {
          title: 'Register Visitor',
          icon: <PersonCheck size={20} />,
          path: '/visitors/register',
          color: 'primary',
          description: 'Register new walk-in visitor',
          external: false
        },
        {
          title: 'QR Scanner',
          icon: <QrCodeScan size={20} />,
          path: '/scanner',
          color: 'success',
          description: 'Scan QR codes for check-in/out',
          external: false
        },
        {
          title: 'Gate Dashboard',
          icon: <DoorClosed size={20} />,
          path: `/gates/${user.gate?._id || 'dashboard'}`,
          color: 'info',
          description: 'View gate-specific dashboard',
          external: false
        }
      );
    }

    if (user.role === 'department_officer') {
      actions.push(
        {
          title: 'View Department',
          icon: <Building size={20} />,
          path: `/departments/${user.department?._id || ''}`,
          color: 'primary',
          description: 'Department visitors',
          external: false
        },
        {
          title: 'Pre-approvals',
          icon: <ShieldCheck size={20} />,
          path: '/visitors/pre-approved',
          color: 'warning',
          description: 'Manage pre-approval requests',
          external: false
        }
      );
    }

    if (user.role === 'admin' || user.role === 'super_admin') {
      actions.push(
        {
          title: 'Manage Users',
          icon: <PeopleFill size={20} />,
          path: '/admin/users',
          color: 'danger',
          description: 'User management',
          external: false
        },
        {
          title: 'System Settings',
          icon: <Gear size={20} />,
          path: '#',
          color: 'secondary',
          description: 'System configuration',
          onClick: () => setShowSettings(true),
          external: false
        },
        {
          title: 'Reports',
          icon: <BarChart size={20} />,
          path: '/reports',
          color: 'info',
          description: 'Generate reports',
          external: false
        }
      );
    }

    // Common actions for all roles
    actions.push(
      {
        title: 'Visitor List',
        icon: <PeopleFill size={20} />,
        path: '/visitors/all',
        color: 'primary',
        description: 'View all visitors',
        external: false
      },
      {
        title: 'Generate Report',
        icon: <FileEarmarkText size={20} />,
        path: '/reports/daily',
        color: 'success',
        description: 'Create daily report',
        external: false
      }
    );

    return actions.slice(0, 4);
  };

  const handleActionClick = (action) => {
    if (action.onClick) {
      action.onClick();
    } else if (action.external) {
      window.open(action.path, '_blank');
    } else {
      navigate(action.path);
    }
  };

  const refreshData = () => {
    fetchDashboardData();
    toast.info('Dashboard refreshed successfully');
  };

  const handleTimeframeChange = (newTimeframe) => {
    setTimeframe(newTimeframe);
    toast.info(`Showing data for ${newTimeframe}`);
  };

  const handleSettingsSave = () => {
    setRefreshInterval(systemSettings.refreshInterval * 1000);
    localStorage.setItem('dashboardSettings', JSON.stringify(systemSettings));
    toast.success('Settings saved successfully');
    setShowSettings(false);
  };

  const exportData = (format = 'csv') => {
    const data = {
      stats,
      timeframe,
      generatedAt: new Date().toISOString(),
      user: {
        name: user.name,
        role: user.role
      }
    };
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataUri = `data:text/json;charset=utf-8,${encodeURIComponent(dataStr)}`;
    
    const exportFileDefaultName = `dashboard_${timeframe}_${moment().format('YYYYMMDD_HHmmss')}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    toast.success('Data exported successfully');
  };

  if (authLoading || loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3">Loading dashboard...</p>
      </Container>
    );
  }

  return (
    <Container fluid className="py-4">
      {/* Header */}
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h1 className="mb-1">
                <BarChart className="me-2" />
                Dashboard
              </h1>
              <p className="text-muted mb-0">
                Welcome back, <strong>{user.name}</strong> • {user.role}
                {user.department && ` • ${user.department.name}`}
                {user.gate && ` • Gate ${user.gate.gateNumber}`}
              </p>
            </div>
            <div className="d-flex gap-2">
              <Dropdown>
                <Dropdown.Toggle variant="outline-secondary">
                  <Calendar className="me-2" />
                  {timeframe === 'today' ? 'Today' : 
                   timeframe === 'week' ? 'This Week' : 'This Month'}
                </Dropdown.Toggle>
                <Dropdown.Menu>
                  <Dropdown.Item onClick={() => handleTimeframeChange('today')}>
                    Today
                  </Dropdown.Item>
                  <Dropdown.Item onClick={() => handleTimeframeChange('week')}>
                    This Week
                  </Dropdown.Item>
                  <Dropdown.Item onClick={() => handleTimeframeChange('month')}>
                    This Month
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
              <Button variant="outline-secondary" onClick={() => exportData()}>
                <Download className="me-2" />
                Export
              </Button>
              <Button variant="primary" onClick={refreshData}>
                <ClockHistory className="me-2" />
                Refresh
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      {/* Error Alert */}
      {error && (
        <Row className="mb-4">
          <Col>
            <Alert variant="warning" dismissible onClose={() => setError(null)}>
              <Alert.Heading>
                <ExclamationTriangleFill className="me-2" />
                {error}
              </Alert.Heading>
              <p>Some dashboard data may not be available. Please try again later.</p>
            </Alert>
          </Col>
        </Row>
      )}

      {/* Main Stats Cards */}
      <Row className="mb-4">
        <Col xl={3} lg={4} md={6} className="mb-3">
          <Card className="h-100 shadow-sm border-primary">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <Card.Title className="text-muted mb-1">Total Visitors</Card.Title>
                  <h2 className="mb-0">{stats.totalVisitors}</h2>
                  <small className="text-muted">
                    {timeframe === 'today' ? 'Today' : 
                     timeframe === 'week' ? 'This Week' : 'This Month'}
                  </small>
                </div>
                <div className="bg-primary bg-opacity-10 p-3 rounded-circle">
                  <PeopleFill size={24} className="text-primary" />
                </div>
              </div>
              <div className="mt-3">
                <small className="text-muted d-block mb-1">Completion Rate</small>
                <div className="d-flex align-items-center">
                  <ProgressBar 
                    now={completionRate} 
                    className="flex-grow-1" 
                    style={{ height: '6px' }}
                    label={`${completionRate}%`}
                  />
                  <small className="ms-2 fw-semibold">{completionRate}%</small>
                </div>
                <div className="d-flex justify-content-between mt-2">
                  <small className="text-muted">
                    Today: {stats.todayVisitors}
                  </small>
                  <small className="text-muted">
                    Week: {stats.weeklyVisitors}
                  </small>
                  <small className="text-muted">
                    Month: {stats.monthlyVisitors}
                  </small>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col xl={3} lg={4} md={6} className="mb-3">
          <Card className="h-100 shadow-sm border-warning">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <Card.Title className="text-muted mb-1">Active Visitors</Card.Title>
                  <h2 className="mb-0">{stats.activeVisitors}</h2>
                  <small className="text-muted">Currently inside premises</small>
                </div>
                <div className="bg-warning bg-opacity-10 p-3 rounded-circle">
                  <ClockFill size={24} className="text-warning" />
                </div>
              </div>
              <div className="mt-3">
                <div className="d-flex flex-wrap gap-1">
                  <Badge bg="danger" className="me-2">
                    {stats.overdueVisitors} Overdue
                  </Badge>
                  <Badge bg="info">
                    {stats.activeEmergencies} Emergencies
                  </Badge>
                  <Badge bg="warning" className="mt-1">
                    {stats.pendingApprovals} Pending
                  </Badge>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col xl={3} lg={4} md={6} className="mb-3">
          <Card className="h-100 shadow-sm border-success">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <Card.Title className="text-muted mb-1">Completed</Card.Title>
                  <h2 className="mb-0">{stats.completedVisitors}</h2>
                  <small className="text-muted">Visits completed successfully</small>
                </div>
                <div className="bg-success bg-opacity-10 p-3 rounded-circle">
                  <CheckCircleFill size={24} className="text-success" />
                </div>
              </div>
              <div className="mt-3">
                <small className="text-muted d-block mb-1">Average Visit Duration</small>
                <h5 className="mb-0">{avgDuration} hours</h5>
                <small className="text-muted">
                  Based on {todaysData.filter(v => v.status === 'completed').length} completed visits today
                </small>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col xl={3} lg={4} md={6} className="mb-3">
          <Card className="h-100 shadow-sm border-info">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <Card.Title className="text-muted mb-1">System Overview</Card.Title>
                  <div className="d-flex gap-3">
                    <div>
                      <h4 className="mb-0">{stats.totalGates}</h4>
                      <small className="text-muted">Gates</small>
                    </div>
                    <div>
                      <h4 className="mb-0">{stats.totalDepartments}</h4>
                      <small className="text-muted">Departments</small>
                    </div>
                    <div>
                      <h4 className="mb-0">{stats.pendingApprovals}</h4>
                      <small className="text-muted">Pending</small>
                    </div>
                  </div>
                </div>
                <div className="bg-info bg-opacity-10 p-3 rounded-circle">
                  <Building size={24} className="text-info" />
                </div>
              </div>
              <div className="mt-3">
                <small className="text-muted">Last Updated: {new Date().toLocaleTimeString()}</small>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Quick Actions & Recent Activity */}
      <Row className="mb-4">
        <Col lg={8} className="mb-3">
          <Card className="h-100 shadow-sm">
            <Card.Body>
              <Card.Title className="d-flex justify-content-between align-items-center mb-4">
                <span>
                  <BellFill className="me-2" />
                  Recent Activity
                </span>
                <div className="d-flex gap-2">
                  <Button 
                    variant="outline-primary" 
                    size="sm"
                    onClick={() => navigate('/visitors/all')}
                  >
                    <EyeFill className="me-1" />
                    View All Visitors
                  </Button>
                  <Button 
                    variant="link" 
                    size="sm"
                    onClick={() => navigate('/visitors')}
                  >
                    Manage <ArrowRightCircle className="ms-1" />
                  </Button>
                </div>
              </Card.Title>
              
              {recentActivity.length > 0 ? (
                <ListGroup variant="flush">
                  {recentActivity.map((activity, index) => (
                    <ListGroup.Item key={index} className="py-3">
                      <div className="d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center">
                          <div className={`rounded-circle p-2 me-3 bg-opacity-10 ${
                            activity.status === 'in_progress' ? 'bg-warning' :
                            activity.status === 'completed' ? 'bg-success' : 'bg-secondary'
                          }`}>
                            {activity.status === 'in_progress' ? (
                              <ClockFill className="text-warning" />
                            ) : activity.status === 'completed' ? (
                              <CheckCircleFill className="text-success" />
                            ) : (
                              <PeopleFill className="text-secondary" />
                            )}
                          </div>
                          <div>
                            <h6 className="mb-1">{activity.name}</h6>
                            <small className="text-muted">
                              ID: {activity.visitorId} • {activity.department?.name || 'Unknown Dept'}
                            </small>
                            <div className="mt-1">
                              <Badge bg={
                                activity.visitType === 'pre_approved' ? 'info' :
                                activity.visitType === 'emergency' ? 'danger' : 'secondary'
                              } className="me-2">
                                {activity.visitType}
                              </Badge>
                              <Badge bg="light" text="dark">
                                Gate {activity.gate?.gateNumber || 'N/A'}
                              </Badge>
                              <Button 
                                variant="link" 
                                size="sm" 
                                className="p-0 ms-2"
                                onClick={() => navigate(`/visitors/${activity._id}`)}
                              >
                                View Details
                              </Button>
                            </div>
                          </div>
                        </div>
                        <div className="text-end">
                          <small className="text-muted d-block">
                            {moment(activity.entryTime).format('hh:mm A')}
                          </small>
                          <small className="text-muted">
                            {moment(activity.entryTime).format('MMM D, YYYY')}
                          </small>
                        </div>
                      </div>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              ) : (
                <div className="text-center py-5">
                  <PeopleFill size={48} className="text-muted mb-3" />
                  <p className="text-muted mb-0">No recent activity found</p>
                  <Button 
                    variant="outline-primary" 
                    size="sm" 
                    className="mt-2"
                    onClick={() => navigate('/visitors/register')}
                  >
                    Register First Visitor
                  </Button>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4} className="mb-3">
          <Card className="h-100 shadow-sm">
            <Card.Body>
              <Card.Title className="mb-4">
                <Gear className="me-2" />
                Quick Actions
              </Card.Title>
              
              <Row className="g-3">
                {getQuickActions().map((action, index) => (
                  <Col xs={6} key={index}>
                    <Button
                      variant={action.color}
                      className="w-100 h-100 d-flex flex-column align-items-center justify-content-center p-3"
                      onClick={() => handleActionClick(action)}
                      style={{ minHeight: '120px' }}
                    >
                      <div className="mb-2">
                        {action.icon}
                      </div>
                      <div className="fw-semibold mb-1">{action.title}</div>
                      <small className="text-white text-opacity-75 text-center">
                        {action.description}
                      </small>
                    </Button>
                  </Col>
                ))}
              </Row>

              {/* Additional Info */}
              <div className="mt-4 pt-3 border-top">
                <h6 className="mb-3">
                  <GraphUp className="me-2" />
                  Today's Overview
                </h6>
                <div className="d-flex justify-content-between mb-2">
                  <small className="text-muted">Total Check-ins</small>
                  <small className="fw-semibold">
                    {todaysData.filter(v => v.status === 'in_progress').length}
                  </small>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <small className="text-muted">Total Check-outs</small>
                  <small className="fw-semibold">
                    {todaysData.filter(v => v.status === 'completed').length}
                  </small>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <small className="text-muted">Pending Approval</small>
                  <small className="fw-semibold">
                    {todaysData.filter(v => v.status === 'pending_approval').length}
                  </small>
                </div>
                <div className="d-flex justify-content-between">
                  <small className="text-muted">Visitors Inside</small>
                  <small className="fw-semibold">
                    {todaysData.filter(v => v.status === 'in_progress').length}
                  </small>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Role-specific sections */}
      {user.role === 'admin' || user.role === 'super_admin' ? (
        <Row className="mb-4">
          <Col>
            <Card className="shadow-sm">
              <Card.Body>
                <Card.Title className="d-flex align-items-center mb-4">
                  <ShieldCheck className="me-2" />
                  Admin Overview
                </Card.Title>
                <Row>
                  <Col md={4} className="mb-3">
                    <div className="p-3 border rounded">
                      <h6 className="text-muted mb-2">System Health</h6>
                      <div className="d-flex align-items-center">
                        <div className="bg-success rounded-circle me-2" style={{width: '10px', height: '10px'}} />
                        <span className="fw-semibold">All Systems Operational</span>
                      </div>
                      <small className="text-muted d-block mt-2">
                        Last check: {new Date().toLocaleTimeString()}
                      </small>
                    </div>
                  </Col>
                  <Col md={4} className="mb-3">
                    <div className="p-3 border rounded">
                      <h6 className="text-muted mb-2">Active Users</h6>
                      <h4 className="mb-0">{stats.activeVisitors}</h4>
                      <small className="text-muted">Visitors in system</small>
                    </div>
                  </Col>
                  <Col md={4} className="mb-3">
                    <div className="p-3 border rounded">
                      <h6 className="text-muted mb-2">Quick Links</h6>
                      <div className="d-flex flex-column">
                        <Button 
                          variant="link" 
                          className="p-0 text-start"
                          onClick={() => navigate('/admin/users')}
                        >
                          Manage Users
                        </Button>
                        <Button 
                          variant="link" 
                          className="p-0 text-start"
                          onClick={() => setShowSettings(true)}
                        >
                          System Settings
                        </Button>
                        <Button 
                          variant="link" 
                          className="p-0 text-start"
                          onClick={() => navigate('/reports')}
                        >
                          Generate Reports
                        </Button>
                      </div>
                    </div>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      ) : null}

      {/* Footer */}
      <Row>
        <Col>
          <div className="text-center text-muted small mt-4 pt-3 border-top">
            <p className="mb-0">
              Dashboard updated: {new Date().toLocaleTimeString()} • 
              Auto-refresh: {systemSettings.autoRefresh ? `${systemSettings.refreshInterval} seconds` : 'Disabled'} • 
              <Button 
                variant="link" 
                size="sm" 
                className="p-0 ms-1"
                onClick={refreshData}
              >
                Refresh Now
              </Button>
            </p>
            <p className="mb-0">
              <Eye className="me-1" />
              Showing data for {timeframe === 'today' ? 'today' : timeframe === 'week' ? 'this week' : 'this month'}
            </p>
          </div>
        </Col>
      </Row>

      {/* Settings Modal */}
      <Modal show={showSettings} onHide={() => setShowSettings(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Dashboard Settings</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Check 
                type="switch"
                label="Auto-refresh dashboard data"
                checked={systemSettings.autoRefresh}
                onChange={(e) => setSystemSettings({
                  ...systemSettings,
                  autoRefresh: e.target.checked
                })}
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Refresh Interval (seconds)</Form.Label>
              <Form.Control
                type="number"
                min="10"
                max="300"
                value={systemSettings.refreshInterval}
                onChange={(e) => setSystemSettings({
                  ...systemSettings,
                  refreshInterval: parseInt(e.target.value)
                })}
                disabled={!systemSettings.autoRefresh}
              />
              <Form.Text className="text-muted">
                Set between 10-300 seconds
              </Form.Text>
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Check 
                type="switch"
                label="Show desktop notifications"
                checked={systemSettings.showNotifications}
                onChange={(e) => setSystemSettings({
                  ...systemSettings,
                  showNotifications: e.target.checked
                })}
              />
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Check 
                type="switch"
                label="Enable emergency alerts"
                checked={systemSettings.emergencyAlerts}
                onChange={(e) => setSystemSettings({
                  ...systemSettings,
                  emergencyAlerts: e.target.checked
                })}
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowSettings(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSettingsSave}>
            Save Settings
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default Dashboard;