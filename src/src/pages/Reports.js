import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Form, 
  Button, 
  Table, 
  Row, 
  Col,
  Spinner,
  Alert,
  Badge,
  Tabs,
  Tab,
  ProgressBar,
  ListGroup
} from 'react-bootstrap';
import { 
  FaDownload, 
  FaFilter, 
  FaChartLine, 
  FaChartPie, 
  FaUsers,
  FaCheckCircle,
  FaClock,
  FaBuilding,
  FaExclamationTriangle,
  FaEye,
  FaChartBar,
  FaCalendarAlt,
  FaDoorOpen,
  FaUserClock,
  FaPercent,
  FaHourglassHalf,
  FaCogs,
  FaExchangeAlt,
  FaHistory,
  FaDoorClosed,
  FaUserFriends,
  FaArrowUp,
  FaArrowDown,
  FaDatabase
} from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';
import { format, subDays, parseISO, isWithinInterval, startOfDay, endOfDay } from 'date-fns';

// Import Chart.js components
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  BarElement, 
  ArcElement,
  PointElement,
  LineElement,
  Title, 
  Tooltip, 
  Legend,
  Filler
} from 'chart.js';
import { Bar, Pie, Doughnut, Line } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const Reports = () => {
  const [reportType, setReportType] = useState('gate');
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [loading, setLoading] = useState(false);
  const [gateReports, setGateReports] = useState([]);
  const [selectedGate, setSelectedGate] = useState(null);
  const [gateDetails, setGateDetails] = useState(null);
  const [gates, setGates] = useState([]);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState('30d');
  const [activeTab, setActiveTab] = useState('overview');
  const [visitors, setVisitors] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [visitTypeFilter, setVisitTypeFilter] = useState('all');

  // Chart data states
  const [dailyChartData, setDailyChartData] = useState(null);
  const [departmentChartData, setDepartmentChartData] = useState(null);
  const [statusChartData, setStatusChartData] = useState(null);
  const [hourlyChartData, setHourlyChartData] = useState(null);
  const [visitTypeChartData, setVisitTypeChartData] = useState(null);

  // Stats state
  const [stats, setStats] = useState({
    total: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    preApproved: 0,
    walkin: 0,
    emergency: 0,
    completionRate: 0,
    avgDuration: 0
  });

  useEffect(() => {
    fetchGates();
  }, []);

  useEffect(() => {
    if (gates.length > 0 && !selectedGate) {
      setSelectedGate(gates[0]._id);
    }
  }, [gates]);

  const fetchGates = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/gates', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setGates(response.data.gates);
        if (response.data.gates.length > 0) {
          setSelectedGate(response.data.gates[0]._id);
        }
      }
    } catch (error) {
      console.error('Error fetching gates:', error);
      toast.error('Failed to load gates');
    }
  };

  const fetchAllVisitors = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/visitors?limit=1000', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        return response.data.visitors || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching visitors:', error);
      return [];
    }
  };

  const handleTimeRangeChange = (range) => {
    setTimeRange(range);
    const end = new Date();
    let start = new Date();
    
    switch(range) {
      case 'today':
        start.setHours(0, 0, 0, 0);
        break;
      case '7d':
        start = subDays(end, 7);
        break;
      case '30d':
        start = subDays(end, 30);
        break;
      case '90d':
        start = subDays(end, 90);
        break;
      default:
        start = subDays(end, 30);
    }
    
    setStartDate(format(start, 'yyyy-MM-dd'));
    setEndDate(format(end, 'yyyy-MM-dd'));
  };

  const generateReport = async () => {
    if (!selectedGate) {
      toast.error('Please select a gate first');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      // Fetch all visitors
      const allVisitors = await fetchAllVisitors();
      
      if (allVisitors.length === 0) {
        toast.warning('No visitors found in the system. Please add visitors first.');
        setLoading(false);
        return;
      }
      
      // Parse dates
      const start = parseISO(startDate);
      const end = parseISO(endDate);
      end.setHours(23, 59, 59, 999);
      
      // Filter visitors
      const filteredVisitors = allVisitors.filter(visitor => {
        // Check if visitor has gate assigned
        const visitorGateId = visitor.gate?._id || visitor.gate;
        if (!visitorGateId || visitorGateId.toString() !== selectedGate.toString()) {
          return false;
        }
        
        // Check entry time within date range
        if (!visitor.entryTime) return false;
        
        const entryDate = parseISO(visitor.entryTime);
        return entryDate >= start && entryDate <= end;
      });
      
      if (filteredVisitors.length === 0) {
        toast.warning(`No visitors found for selected gate in date range ${startDate} to ${endDate}`);
        resetCharts();
        setLoading(false);
        return;
      }
      
      // Set visitors for display
      setVisitors(filteredVisitors);
      
      // Process data for charts and stats
      processData(filteredVisitors);
      
      toast.success(`Report generated: ${filteredVisitors.length} visitors found`);
      
    } catch (error) {
      console.error('Error generating report:', error);
      setError(error.message || 'Failed to generate report');
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const processData = (visitorsData) => {
    // Calculate statistics
    const total = visitorsData.length;
    const completed = visitorsData.filter(v => v.status === 'completed').length;
    const inProgress = visitorsData.filter(v => v.status === 'in_progress').length;
    const pending = visitorsData.filter(v => v.status === 'pending_approval').length;
    
    // Visit types
    const preApproved = visitorsData.filter(v => v.visitType === 'pre_approved').length;
    const walkin = visitorsData.filter(v => v.visitType === 'walkin').length;
    const emergency = visitorsData.filter(v => v.visitType === 'emergency').length;
    
    // Overdue visitors (more than 6 hours)
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
    const overdue = visitorsData.filter(v => {
      if (v.status !== 'in_progress' || !v.entryTime) return false;
      return new Date(v.entryTime) < sixHoursAgo;
    }).length;
    
    // Calculate average duration
    let totalDuration = 0;
    let durationCount = 0;
    
    visitorsData.forEach(v => {
      if (v.status === 'completed' && v.entryTime && v.exitTime) {
        const duration = (new Date(v.exitTime) - new Date(v.entryTime)) / (1000 * 60); // minutes
        totalDuration += duration;
        durationCount++;
      }
    });
    
    const avgDuration = durationCount > 0 ? Math.round(totalDuration / durationCount) : 0;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    // Update stats
    const newStats = {
      total,
      inProgress,
      completed,
      pending,
      preApproved,
      walkin,
      emergency,
      overdue,
      avgDuration,
      completionRate
    };
    
    setStats(newStats);
    
    // Prepare chart data
    prepareChartData(visitorsData, newStats);
    
    // Get gate info
    const gate = gates.find(g => g._id === selectedGate);
    if (gate) {
      setGateDetails({
        gate: {
          id: gate._id,
          name: gate.name,
          gateNumber: gate.gateNumber,
          location: gate.location,
          isActive: gate.isActive
        },
        statistics: newStats,
        summary: {
          totalVisitors: total,
          activeNow: inProgress,
          completedToday: completed,
          overdueNow: overdue,
          avgDuration: `${avgDuration} min`,
          completionRate: `${completionRate}%`
        }
      });
    }
  };

  const prepareChartData = (visitorsData, statistics) => {
    // 1. Daily Trend Chart (Last 7 days)
    const dailyData = getDailyData(visitorsData);
    setDailyChartData({
      labels: dailyData.map(d => d.day),
      datasets: [
        {
          label: 'Visitors',
          data: dailyData.map(d => d.count),
          backgroundColor: 'rgba(54, 162, 235, 0.2)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 2,
          tension: 0.4,
          fill: true
        }
      ]
    });

    // 2. Department Distribution
    const deptData = getDepartmentData(visitorsData);
    setDepartmentChartData({
      labels: deptData.labels,
      datasets: [{
        data: deptData.data,
        backgroundColor: [
          'rgba(255, 99, 132, 0.7)',
          'rgba(54, 162, 235, 0.7)',
          'rgba(255, 206, 86, 0.7)',
          'rgba(75, 192, 192, 0.7)',
          'rgba(153, 102, 255, 0.7)',
          'rgba(255, 159, 64, 0.7)'
        ],
        borderColor: [
          'rgba(255, 99, 132, 1)',
          'rgba(54, 162, 235, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(153, 102, 255, 1)',
          'rgba(255, 159, 64, 1)'
        ],
        borderWidth: 1
      }]
    });

    // 3. Status Distribution
    setStatusChartData({
      labels: ['Completed', 'Active', 'Pending'],
      datasets: [{
        data: [statistics.completed, statistics.inProgress, statistics.pending],
        backgroundColor: [
          'rgba(75, 192, 192, 0.7)',
          'rgba(255, 206, 86, 0.7)',
          'rgba(54, 162, 235, 0.7)'
        ],
        borderColor: [
          'rgba(75, 192, 192, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(54, 162, 235, 1)'
        ],
        borderWidth: 1
      }]
    });

    // 4. Hourly Distribution
    const hourlyData = getHourlyData(visitorsData);
    setHourlyChartData({
      labels: hourlyData.map(h => h.hour),
      datasets: [{
        label: 'Visitors per Hour',
        data: hourlyData.map(h => h.count),
        backgroundColor: 'rgba(153, 102, 255, 0.6)',
        borderColor: 'rgba(153, 102, 255, 1)',
        borderWidth: 1
      }]
    });

    // 5. Visit Type Distribution
    setVisitTypeChartData({
      labels: ['Pre-Approved', 'Walk-in', 'Emergency'],
      datasets: [{
        data: [statistics.preApproved, statistics.walkin, statistics.emergency],
        backgroundColor: [
          'rgba(54, 162, 235, 0.7)',
          'rgba(75, 192, 192, 0.7)',
          'rgba(255, 99, 132, 0.7)'
        ],
        borderColor: [
          'rgba(54, 162, 235, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(255, 99, 132, 1)'
        ],
        borderWidth: 1
      }]
    });
  };

  const getDailyData = (visitorsData) => {
    const dailyCounts = {};
    const today = new Date();
    
    // Initialize last 7 days
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = format(date, 'yyyy-MM-dd');
      dailyCounts[dateKey] = {
        date: dateKey,
        day: format(date, 'EEE'),
        count: 0
      };
    }
    
    // Count visitors per day
    visitorsData.forEach(visitor => {
      if (visitor.entryTime) {
        const dateKey = format(parseISO(visitor.entryTime), 'yyyy-MM-dd');
        if (dailyCounts[dateKey]) {
          dailyCounts[dateKey].count++;
        }
      }
    });
    
    return Object.values(dailyCounts);
  };

  const getDepartmentData = (visitorsData) => {
    const deptCounts = {};
    
    visitorsData.forEach(visitor => {
      const deptName = visitor.department?.name || 'Unknown';
      deptCounts[deptName] = (deptCounts[deptName] || 0) + 1;
    });
    
    // Sort by count and take top 5
    const sorted = Object.entries(deptCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
    
    return {
      labels: sorted.map(([name]) => name),
      data: sorted.map(([,count]) => count)
    };
  };

  const getHourlyData = (visitorsData) => {
    const hourlyCounts = Array(24).fill(0);
    
    visitorsData.forEach(visitor => {
      if (visitor.entryTime) {
        const hour = new Date(visitor.entryTime).getHours();
        hourlyCounts[hour]++;
      }
    });
    
    return hourlyCounts.map((count, hour) => ({
      hour: `${hour}:00`,
      count
    }));
  };

  const resetCharts = () => {
    setDailyChartData(null);
    setDepartmentChartData(null);
    setStatusChartData(null);
    setHourlyChartData(null);
    setVisitTypeChartData(null);
    setVisitors([]);
    setStats({
      total: 0,
      inProgress: 0,
      completed: 0,
      overdue: 0,
      preApproved: 0,
      walkin: 0,
      emergency: 0,
      completionRate: 0,
      avgDuration: 0
    });
  };

  const exportToCSV = () => {
    if (visitors.length === 0) {
      toast.warning('No data to export');
      return;
    }
    
    const headers = [
      'Visitor ID',
      'Name',
      'Phone',
      'Citizenship No',
      'Department',
      'Officer to Meet',
      'Purpose',
      'Visit Type',
      'Status',
      'Entry Time',
      'Exit Time',
      'Duration (min)'
    ];
    
    const csvData = visitors.map(visitor => {
      let duration = '';
      if (visitor.entryTime && visitor.exitTime) {
        duration = Math.round((new Date(visitor.exitTime) - new Date(visitor.entryTime)) / (1000 * 60));
      }
      
      return [
        visitor.visitorId || '',
        `"${visitor.name || ''}"`,
        visitor.phone || '',
        visitor.citizenshipNo || '',
        visitor.department?.name || 'Unknown',
        `"${visitor.officerToMeet || ''}"`,
        `"${visitor.purpose || ''}"`,
        visitor.visitType || '',
        visitor.status || '',
        visitor.entryTime ? format(parseISO(visitor.entryTime), 'yyyy-MM-dd HH:mm:ss') : '',
        visitor.exitTime ? format(parseISO(visitor.exitTime), 'yyyy-MM-dd HH:mm:ss') : '',
        duration
      ];
    });
    
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `visitor_report_${selectedGate}_${startDate}_${endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success(`Exported ${visitors.length} visitors to CSV`);
  };

  const getFilteredVisitors = () => {
    let filtered = visitors;
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(v => v.status === statusFilter);
    }
    
    if (visitTypeFilter !== 'all') {
      filtered = filtered.filter(v => v.visitType === visitTypeFilter);
    }
    
    return filtered;
  };

  const renderStatCard = (title, value, icon, color, description = '') => (
    <Card className={`border-${color} border-top border-3 shadow-sm h-100`}>
      <Card.Body className="text-center">
        <div className={`text-${color} mb-3`} style={{ fontSize: '2rem' }}>
          {icon}
        </div>
        <Card.Title className="text-muted mb-2">{title}</Card.Title>
        <h2 className={`text-${color} fw-bold mb-2`}>{value}</h2>
        {description && (
          <small className="text-muted d-block mb-2">{description}</small>
        )}
      </Card.Body>
    </Card>
  );

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleFont: { size: 12 },
        bodyFont: { size: 11 },
        padding: 10,
        cornerRadius: 4
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          drawBorder: false
        }
      },
      x: {
        grid: {
          display: false
        }
      }
    }
  };

  const pieOptions = {
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: {
        position: 'right',
        labels: {
          padding: 15
        }
      }
    }
  };

  const formatDuration = (minutes) => {
    if (!minutes || minutes < 0) return '0m';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  return (
    <div className="container-fluid py-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="mb-1">
            <FaChartLine className="me-2" />
            Visitor Analytics Dashboard
          </h1>
          <p className="text-muted mb-0">
            Real-time insights from your database • Showing {visitors.length} visitors
          </p>
        </div>
        <div className="d-flex gap-2">
          <Button 
            variant="outline-secondary"
            onClick={() => setShowFilters(!showFilters)}
          >
            <FaFilter className="me-2" />
            Filters
          </Button>
          <Button 
            variant="outline-primary" 
            onClick={exportToCSV} 
            disabled={visitors.length === 0}
          >
            <FaDownload className="me-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="warning" className="mb-4" dismissible onClose={() => setError(null)}>
          <FaExclamationTriangle className="me-2" />
          {error}
        </Alert>
      )}

      {/* Filters Panel */}
      {showFilters && (
        <Card className="mb-4 shadow-sm border-primary">
          <Card.Body>
            <Row className="align-items-center">
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Status Filter</Form.Label>
                  <Form.Select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="in_progress">Active</option>
                    <option value="completed">Completed</option>
                    <option value="pending_approval">Pending</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Visit Type</Form.Label>
                  <Form.Select
                    value={visitTypeFilter}
                    onChange={(e) => setVisitTypeFilter(e.target.value)}
                  >
                    <option value="all">All Types</option>
                    <option value="pre_approved">Pre-Approved</option>
                    <option value="walkin">Walk-in</option>
                    <option value="emergency">Emergency</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={2} className="text-end">
                <Button 
                  variant="outline-secondary"
                  onClick={() => {
                    setStatusFilter('all');
                    setVisitTypeFilter('all');
                  }}
                >
                  Clear Filters
                </Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>
      )}

      {/* Control Panel */}
      <Card className="mb-4 shadow-sm">
        <Card.Body>
          <Row className="align-items-end">
            <Col md={3}>
              <Form.Group>
                <Form.Label>
                  <FaDoorOpen className="me-2" />
                  Select Gate
                </Form.Label>
                <Form.Select
                  value={selectedGate || ''}
                  onChange={(e) => setSelectedGate(e.target.value)}
                  disabled={loading}
                >
                  <option value="">Select a gate</option>
                  {gates.map(gate => (
                    <option key={gate._id} value={gate._id}>
                      {gate.name} (Gate #{gate.gateNumber})
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            
            <Col md={2}>
              <Form.Group>
                <Form.Label>
                  <FaCalendarAlt className="me-2" />
                  Time Range
                </Form.Label>
                <Form.Select
                  value={timeRange}
                  onChange={(e) => handleTimeRangeChange(e.target.value)}
                  disabled={loading}
                >
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                </Form.Select>
              </Form.Group>
            </Col>
            
            <Col md={2}>
              <Form.Group>
                <Form.Label>Start Date</Form.Label>
                <Form.Control
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  disabled={loading}
                  max={endDate}
                />
              </Form.Group>
            </Col>
            
            <Col md={2}>
              <Form.Group>
                <Form.Label>End Date</Form.Label>
                <Form.Control
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  disabled={loading}
                  max={format(new Date(), 'yyyy-MM-dd')}
                />
              </Form.Group>
            </Col>
            
            <Col md={2}>
              <Button 
                variant="primary" 
                onClick={generateReport}
                disabled={loading || !selectedGate}
                className="w-100 mt-4"
              >
                {loading ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Loading...
                  </>
                ) : (
                  <>
                    <FaChartBar className="me-2" />
                    Generate Report
                  </>
                )}
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Gate Info Banner */}
      {gateDetails && (
        <Card className="mb-4 bg-gradient-primary text-white shadow-lg">
          <Card.Body>
            <Row className="align-items-center">
              <Col md={8}>
                <div className="d-flex align-items-center">
                  <FaDoorClosed size={36} className="me-3" />
                  <div>
                    <h2 className="mb-1 fw-bold">{gateDetails.gate?.name}</h2>
                    <p className="mb-0 opacity-90">
                      <FaBuilding className="me-1" />
                      Gate #{gateDetails.gate?.gateNumber} • {gateDetails.gate?.location}
                      <span className="ms-3">
                        <Badge bg="light" text="dark" className="fs-6 px-3 py-1">
                          {gateDetails.gate?.isActive ? '🟢 Active' : '🔴 Inactive'}
                        </Badge>
                      </span>
                    </p>
                  </div>
                </div>
              </Col>
              <Col md={4} className="text-end">
                <div className="bg-white text-dark rounded p-3 shadow">
                  <div className="fs-4 fw-bold">{gateDetails.summary?.totalVisitors || 0}</div>
                  <div className="text-muted small">Total Visitors</div>
                  <div className="mt-2 text-muted">
                    <small>{startDate} to {endDate}</small>
                  </div>
                </div>
              </Col>
            </Row>
          </Card.Body>
        </Card>
      )}

      {/* Tabs */}
      <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-4">
        <Tab eventKey="overview" title={
          <>
            <FaChartBar className="me-2" />
            Overview
          </>
        }>
          {visitors.length > 0 ? (
            <>
              {/* Key Metrics */}
              <Row className="mb-4">
                <Col xl={3} lg={4} md={6} className="mb-3">
                  {renderStatCard(
                    'Total Visitors',
                    stats.total,
                    <FaUsers />,
                    'primary',
                    'In selected period'
                  )}
                </Col>
                <Col xl={3} lg={4} md={6} className="mb-3">
                  {renderStatCard(
                    'Active Now',
                    stats.inProgress,
                    <FaUserClock />,
                    'warning',
                    'Currently inside premises'
                  )}
                </Col>
                <Col xl={3} lg={4} md={6} className="mb-3">
                  {renderStatCard(
                    'Completed',
                    stats.completed,
                    <FaCheckCircle />,
                    'success',
                    'Successfully checked out'
                  )}
                </Col>
                <Col xl={3} lg={4} md={6} className="mb-3">
                  {renderStatCard(
                    'Completion Rate',
                    `${stats.completionRate}%`,
                    <FaPercent />,
                    'info',
                    'Overall completion rate'
                  )}
                </Col>
              </Row>

              {/* Performance Metrics */}
              <Row className="mb-4">
                <Col lg={4} md={6} className="mb-3">
                  <Card className="shadow-sm h-100">
                    <Card.Body className="text-center">
                      <FaHourglassHalf className="text-info mb-3" size={32} />
                      <h4 className="text-muted">Avg. Duration</h4>
                      <h2 className="fw-bold text-info">{formatDuration(stats.avgDuration)}</h2>
                      <small className="text-muted">Average visit time</small>
                    </Card.Body>
                  </Card>
                </Col>
                <Col lg={4} md={6} className="mb-3">
                  <Card className="shadow-sm h-100">
                    <Card.Body className="text-center">
                      <FaExclamationTriangle className="text-danger mb-3" size={32} />
                      <h4 className="text-muted">Overdue</h4>
                      <h2 className="fw-bold text-danger">{stats.overdue}</h2>
                      <small className="text-muted">Visits exceeding 6 hours</small>
                    </Card.Body>
                  </Card>
                </Col>
                <Col lg={4} md={6} className="mb-3">
                  <Card className="shadow-sm h-100">
                    <Card.Body className="text-center">
                      <FaUserFriends className="text-success mb-3" size={32} />
                      <h4 className="text-muted">Visit Types</h4>
                      <div className="d-flex justify-content-center gap-3 mt-2">
                        <Badge bg="info" className="px-3 py-2">
                          Pre: {stats.preApproved}
                        </Badge>
                        <Badge bg="primary" className="px-3 py-2">
                          Walk-in: {stats.walkin}
                        </Badge>
                        <Badge bg="danger" className="px-3 py-2">
                          Emerg: {stats.emergency}
                        </Badge>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              {/* Charts Row 1 */}
              <Row className="mb-4">
                <Col lg={6} className="mb-4">
                  <Card className="h-100 shadow-sm">
                    <Card.Header className="bg-light d-flex justify-content-between align-items-center">
                      <div className="d-flex align-items-center">
                        <FaChartLine className="me-2 text-primary" />
                        <Card.Title className="mb-0">Daily Visitor Trend</Card.Title>
                      </div>
                      <Badge bg="light" text="dark">
                        Last 7 Days
                      </Badge>
                    </Card.Header>
                    <Card.Body>
                      <div style={{ height: '300px' }}>
                        {dailyChartData ? (
                          <Line data={dailyChartData} options={chartOptions} />
                        ) : (
                          <div className="text-center py-5">
                            <Spinner animation="border" size="sm" variant="primary" />
                            <p className="mt-2 text-muted">Loading chart...</p>
                          </div>
                        )}
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
                
                <Col lg={6} className="mb-4">
                  <Card className="h-100 shadow-sm">
                    <Card.Header className="bg-light d-flex justify-content-between align-items-center">
                      <div className="d-flex align-items-center">
                        <FaChartPie className="me-2 text-info" />
                        <Card.Title className="mb-0">Department Distribution</Card.Title>
                      </div>
                      <Badge bg="light" text="dark">
                        Top 5 Departments
                      </Badge>
                    </Card.Header>
                    <Card.Body>
                      <div style={{ height: '300px' }}>
                        {departmentChartData ? (
                          <Doughnut data={departmentChartData} options={pieOptions} />
                        ) : (
                          <div className="text-center py-5">
                            <Spinner animation="border" size="sm" variant="info" />
                            <p className="mt-2 text-muted">Loading chart...</p>
                          </div>
                        )}
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              {/* Charts Row 2 */}
              <Row className="mb-4">
                <Col lg={6} className="mb-4">
                  <Card className="h-100 shadow-sm">
                    <Card.Header className="bg-light">
                      <div className="d-flex align-items-center">
                        <FaChartPie className="me-2 text-success" />
                        <Card.Title className="mb-0">Visit Status</Card.Title>
                      </div>
                    </Card.Header>
                    <Card.Body>
                      <div style={{ height: '280px' }}>
                        {statusChartData ? (
                          <Pie data={statusChartData} options={pieOptions} />
                        ) : (
                          <div className="text-center py-5">
                            <Spinner animation="border" size="sm" variant="success" />
                            <p className="mt-2 text-muted">Loading chart...</p>
                          </div>
                        )}
                      </div>
                      <div className="text-center mt-3">
                        <div className="d-flex justify-content-center gap-3">
                          <Badge bg="success" className="px-3 py-1">
                            Completed: {stats.completed}
                          </Badge>
                          <Badge bg="warning" className="px-3 py-1">
                            Active: {stats.inProgress}
                          </Badge>
                          <Badge bg="info" className="px-3 py-1">
                            Pending: {stats.pending}
                          </Badge>
                        </div>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
                
                <Col lg={6} className="mb-4">
                  <Card className="h-100 shadow-sm">
                    <Card.Header className="bg-light">
                      <div className="d-flex align-items-center">
                        <FaChartBar className="me-2 text-warning" />
                        <Card.Title className="mb-0">Visit Type Distribution</Card.Title>
                      </div>
                    </Card.Header>
                    <Card.Body>
                      <div style={{ height: '280px' }}>
                        {visitTypeChartData ? (
                          <Pie data={visitTypeChartData} options={pieOptions} />
                        ) : (
                          <div className="text-center py-5">
                            <Spinner animation="border" size="sm" variant="warning" />
                            <p className="mt-2 text-muted">Loading chart...</p>
                          </div>
                        )}
                      </div>
                      <div className="text-center mt-3">
                        <div className="d-flex justify-content-center gap-3">
                          <Badge bg="info" className="px-3 py-1">
                            Pre-Approved: {stats.preApproved}
                          </Badge>
                          <Badge bg="primary" className="px-3 py-1">
                            Walk-in: {stats.walkin}
                          </Badge>
                          <Badge bg="danger" className="px-3 py-1">
                            Emergency: {stats.emergency}
                          </Badge>
                        </div>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>
            </>
          ) : (
            <Card className="text-center py-5 shadow-sm">
              <FaChartLine size={64} className="text-muted mb-4" />
              <h3 className="text-muted mb-3">No Data Available</h3>
              <p className="text-muted mb-4">
                Select a gate and time range, then click "Generate Report" to see analytics
              </p>
              <div className="d-flex justify-content-center gap-3">
                <Button 
                  variant="primary" 
                  onClick={generateReport}
                  disabled={!selectedGate}
                >
                  <FaChartBar className="me-2" />
                  Generate Report
                </Button>
                <Button 
                  variant="outline-secondary"
                  onClick={() => window.location.href = '/visitors'}
                >
                  <FaHistory className="me-2" />
                  View All Visitors
                </Button>
              </div>
            </Card>
          )}
        </Tab>

        <Tab eventKey="details" title={
          <>
            <FaEye className="me-2" />
            Detailed View
          </>
        }>
          {visitors.length > 0 ? (
            <>
              {/* Hourly Distribution Chart */}
              <Card className="mb-4 shadow-sm">
                <Card.Header className="bg-light">
                  <div className="d-flex align-items-center">
                    <FaClock className="me-2 text-purple" />
                    <Card.Title className="mb-0">Hourly Visitor Distribution</Card.Title>
                  </div>
                </Card.Header>
                <Card.Body>
                  <div style={{ height: '250px' }}>
                    {hourlyChartData ? (
                      <Bar data={hourlyChartData} options={chartOptions} />
                    ) : (
                      <div className="text-center py-5">
                        <Spinner animation="border" size="sm" variant="purple" />
                        <p className="mt-2 text-muted">Loading chart...</p>
                      </div>
                    )}
                  </div>
                </Card.Body>
              </Card>

              {/* Visitor List */}
              <Card className="shadow-sm">
                <Card.Header className="bg-light d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center">
                    <FaUserFriends className="me-2" />
                    <Card.Title className="mb-0">
                      Visitor List ({getFilteredVisitors().length} visitors)
                    </Card.Title>
                  </div>
                  <div className="d-flex gap-2">
                    <Badge bg="light" text="dark">
                      Showing: {statusFilter === 'all' ? 'All' : statusFilter}
                    </Badge>
                    <Badge bg="light" text="dark">
                      Type: {visitTypeFilter === 'all' ? 'All' : visitTypeFilter}
                    </Badge>
                  </div>
                </Card.Header>
                <Card.Body>
                  <div className="table-responsive">
                    <Table hover striped>
                      <thead className="table-dark">
                        <tr>
                          <th>Visitor ID</th>
                          <th>Name</th>
                          <th>Department</th>
                          <th>Purpose</th>
                          <th>Visit Type</th>
                          <th>Status</th>
                          <th>Entry Time</th>
                          <th>Duration</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {getFilteredVisitors().slice(0, 20).map((visitor, index) => (
                          <tr key={index}>
                            <td>
                              <Badge bg="light" text="dark" className="fw-normal">
                                {visitor.visitorId}
                              </Badge>
                            </td>
                            <td className="fw-semibold">
                              <div>{visitor.name}</div>
                              <small className="text-muted">{visitor.phone}</small>
                            </td>
                            <td>
                              <Badge bg="info">
                                {visitor.department?.name || 'Unknown'}
                              </Badge>
                            </td>
                            <td>
                              <small className="text-truncate d-inline-block" style={{ maxWidth: '150px' }}>
                                {visitor.purpose}
                              </small>
                            </td>
                            <td>
                              <Badge bg={
                                visitor.visitType === 'pre_approved' ? 'info' :
                                visitor.visitType === 'walkin' ? 'primary' :
                                visitor.visitType === 'emergency' ? 'danger' : 'secondary'
                              }>
                                {visitor.visitType?.replace('_', ' ') || 'Unknown'}
                              </Badge>
                            </td>
                            <td>
                              <Badge bg={
                                visitor.status === 'completed' ? 'success' :
                                visitor.status === 'in_progress' ? 'warning' :
                                visitor.status === 'pending_approval' ? 'info' : 'secondary'
                              }>
                                {visitor.status?.replace('_', ' ') || 'Unknown'}
                              </Badge>
                            </td>
                            <td>
                              <small className="text-muted">
                                {visitor.entryTime ? 
                                  format(parseISO(visitor.entryTime), 'dd/MM/yyyy HH:mm') : 
                                  'N/A'
                                }
                              </small>
                            </td>
                            <td>
                              {visitor.entryTime && visitor.exitTime ? (
                                <Badge bg="success">
                                  {formatDuration(
                                    Math.round((new Date(visitor.exitTime) - new Date(visitor.entryTime)) / (1000 * 60))
                                  )}
                                </Badge>
                              ) : visitor.entryTime ? (
                                <Badge bg="warning">
                                  {formatDuration(
                                    Math.round((new Date() - new Date(visitor.entryTime)) / (1000 * 60))
                                  )}
                                </Badge>
                              ) : (
                                <Badge bg="secondary">N/A</Badge>
                              )}
                            </td>
                            <td>
                              <Button
                                size="sm"
                                variant="outline-primary"
                                onClick={() => window.location.href = `/visitors/${visitor._id || visitor.visitorId}`}
                              >
                                <FaEye />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                  
                  {getFilteredVisitors().length > 20 && (
                    <div className="text-center mt-3">
                      <Alert variant="info">
                        Showing 20 of {getFilteredVisitors().length} visitors. Export CSV to see all records.
                      </Alert>
                    </div>
                  )}
                  
                  {getFilteredVisitors().length === 0 && (
                    <div className="text-center py-5">
                      <FaExclamationTriangle className="text-warning mb-3" size={48} />
                      <h5>No visitors match the selected filters</h5>
                      <p className="text-muted">Try changing your filter criteria</p>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </>
          ) : (
            <Card className="text-center py-5 shadow-sm">
              <FaEye size={64} className="text-muted mb-4" />
              <h3 className="text-muted mb-3">No Data Available</h3>
              <p className="text-muted">Generate a report to see detailed information</p>
            </Card>
          )}
        </Tab>
      </Tabs>

      {/* Loading Overlay */}
      {loading && (
        <div className="position-fixed top-0 left-0 w-100 h-100 d-flex justify-content-center align-items-center" 
             style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999 }}>
          <Card className="shadow-lg border-0">
            <Card.Body className="text-center p-4">
              <Spinner animation="border" variant="primary" size="lg" />
              <h4 className="mt-3 mb-2">Generating Report</h4>
              <p className="text-muted mb-0">Analyzing visitor data...</p>
            </Card.Body>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Reports;