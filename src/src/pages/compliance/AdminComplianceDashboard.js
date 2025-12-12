import React, { useState, useEffect } from 'react';
import { 
    Container, Row, Col, Card, Button, Badge, 
    ProgressBar, Alert, Table, Form, Modal, Spinner
} from 'react-bootstrap';
import { 
    FaShieldAlt, FaChartBar, FaDatabase, FaHistory, 
    FaDownload, FaArchive, FaFileContract, FaUserShield,
    FaExclamationTriangle, FaCheckCircle, FaCalendarAlt,
    FaUsers, FaBuilding, FaDoorOpen, FaFileExcel, FaFilePdf
} from 'react-icons/fa';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import api from '../../services/api';

const AdminComplianceDashboard = () => {
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showReportModal, setShowReportModal] = useState(false);
    const [showArchiveModal, setShowArchiveModal] = useState(false);
    const [reportForm, setReportForm] = useState({
        startDate: new Date(new Date().setDate(new Date().getDate() - 30)),
        endDate: new Date(),
        reportType: 'comprehensive'
    });
    const [archivePreview, setArchivePreview] = useState(null);
    const [generatingReport, setGeneratingReport] = useState(false);
    const [archiving, setArchiving] = useState(false);

    useEffect(() => {
        fetchComplianceDashboard();
    }, []);

    const fetchComplianceDashboard = async () => {
        try {
            setLoading(true);
            const response = await api.get('/compliance/dashboard');
            setDashboardData(response.data);
        } catch (error) {
            console.error('Error fetching compliance dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const generateReport = async () => {
        try {
            setGeneratingReport(true);
            const response = await api.post('/compliance/reports/generate', {
                startDate: reportForm.startDate.toISOString().split('T')[0],
                endDate: reportForm.endDate.toISOString().split('T')[0],
                reportType: reportForm.reportType
            });
            console.log('Report generated:', response.data);
            
            // Show success message
            alert(`Report generated successfully! Download links available.`);
            
            setShowReportModal(false);
        } catch (error) {
            console.error('Error generating report:', error);
            alert(`Failed to generate report: ${error.response?.data?.error || error.message}`);
        } finally {
            setGeneratingReport(false);
        }
    };

    const previewArchive = async () => {
        try {
            const response = await api.post('/compliance/retention/archive', {
                batchSize: 100,
                confirm: false
            });
            setArchivePreview(response.data.preview);
        } catch (error) {
            console.error('Error previewing archive:', error);
            alert(`Failed to preview archive: ${error.response?.data?.error || error.message}`);
        }
    };

    const executeArchive = async () => {
        try {
            setArchiving(true);
            const response = await api.post('/compliance/retention/archive', {
                batchSize: 100,
                confirm: true
            });
            console.log('Archive executed:', response.data);
            
            alert(`Successfully archived ${response.data.archivedCount} records!`);
            
            setShowArchiveModal(false);
            fetchComplianceDashboard();
        } catch (error) {
            console.error('Error executing archive:', error);
            alert(`Failed to execute archive: ${error.response?.data?.error || error.message}`);
        } finally {
            setArchiving(false);
        }
    };

    const exportData = async (format) => {
        try {
            const startDate = new Date(new Date().setDate(new Date().getDate() - 30));
            const endDate = new Date();
            
            const queryParams = new URLSearchParams({
                format: format,
                startDate: startDate.toISOString().split('T')[0],
                endDate: endDate.toISOString().split('T')[0]
            });
            
            // For Excel/PDF, trigger download
            if (format === 'excel') {
                window.open(`/api/compliance/export?${queryParams.toString()}`);
            } else {
                const response = await api.get(`/compliance/export?${queryParams.toString()}`);
                console.log(`${format.toUpperCase()} export initiated`);
            }
            
        } catch (error) {
            console.error('Error exporting data:', error);
            alert(`Failed to export data: ${error.response?.data?.error || error.message}`);
        }
    };

    if (loading) {
        return (
            <Container className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-3">Loading Government Compliance Dashboard...</p>
            </Container>
        );
    }

    // Default data structure if API fails
    const data = dashboardData || {
        summary: {
            totalVisitors: 0,
            todayVisitors: 0,
            activeVisitors: 0,
            overdueVisitors: 0,
            pendingApprovals: 0,
            activeEmergencies: 0,
            totalDepartments: 0,
            totalGates: 0,
            totalUsers: 0,
            auditLogsCount: 0
        },
        compliance: {
            retentionStatus: {
                archived: 0,
                eligibleForArchive: 0,
                percentageArchived: '0.00',
                complianceScore: 0,
                status: 'unknown'
            },
            score: 0,
            status: 'unknown'
        },
        quickActions: [
            {
                action: 'generate_daily_report',
                label: 'Generate Daily Report',
                description: 'Create official daily report',
                icon: '📅',
                color: 'primary'
            },
            {
                action: 'archive_old_records',
                label: 'Archive Old Records',
                description: 'Archive records older than 5 years',
                icon: '🗄️',
                color: 'warning',
                count: 0
            },
            {
                action: 'export_compliance_data',
                label: 'Export Compliance Data',
                description: 'Export for government audit',
                icon: '📊',
                color: 'success'
            },
            {
                action: 'view_audit_trail',
                label: 'View Audit Trail',
                description: 'Complete system audit log',
                icon: '📋',
                color: 'info'
            }
        ],
        recentActivities: []
    };

    const getSummaryCards = () => [
        {
            title: 'Total Visitors',
            value: data.summary?.totalVisitors || 0,
            icon: <FaUsers className="text-primary" size={24} />,
            color: 'primary',
            description: 'All time visitors'
        },
        {
            title: 'Active Visitors',
            value: data.summary?.activeVisitors || 0,
            icon: <FaUsers className="text-success" size={24} />,
            color: 'success',
            description: 'Currently checked in'
        },
        {
            title: 'Departments',
            value: data.summary?.totalDepartments || 0,
            icon: <FaBuilding className="text-warning" size={24} />,
            color: 'warning',
            description: 'Active departments'
        },
        {
            title: 'Gates',
            value: data.summary?.totalGates || 0,
            icon: <FaDoorOpen className="text-info" size={24} />,
            color: 'info',
            description: 'Active gates'
        },
        {
            title: 'Overdue',
            value: data.summary?.overdueVisitors || 0,
            icon: <FaExclamationTriangle className="text-danger" size={24} />,
            color: 'danger',
            description: 'Overdue checkouts'
        },
        {
            title: 'Audit Logs',
            value: data.summary?.auditLogsCount || 0,
            icon: <FaHistory className="text-secondary" size={24} />,
            color: 'secondary',
            description: 'Total audit entries'
        }
    ];

    return (
        <Container fluid className="py-3">
            {/* Header */}
            <Row className="mb-4">
                <Col>
                    <div className="d-flex align-items-center mb-3">
                        <div className="bg-primary p-3 rounded-circle me-3">
                            <FaShieldAlt size={40} className="text-white" />
                        </div>
                        <div>
                            <h1 className="text-primary mb-0">Government Compliance Center</h1>
                            <p className="text-muted mb-0">
                                Nepal Government Visitor Management System - Administrator Dashboard
                            </p>
                            <Badge bg="dark" className="mt-2 px-3 py-2">
                                <FaUserShield className="me-2" />
                                ADMINISTRATOR ACCESS ONLY
                            </Badge>
                        </div>
                    </div>
                    
                    <Alert variant="info" className="mb-0">
                        <FaCheckCircle className="me-2" />
                        <strong>Official Government System:</strong> This dashboard provides comprehensive 
                        compliance monitoring and reporting as per Nepal Public Records Act.
                    </Alert>
                </Col>
            </Row>

            {/* Compliance Status Card */}
            <Row className="mb-4">
                <Col>
                    <Card className="border-primary shadow">
                        <Card.Header className="bg-primary text-white d-flex justify-content-between align-items-center">
                            <h4 className="mb-0">
                                <FaCheckCircle className="me-2" />
                                Compliance Status
                            </h4>
                            <Badge bg={data.compliance.status === 'compliant' ? 'success' : 'warning'}>
                                {data.compliance.status.toUpperCase()}
                            </Badge>
                        </Card.Header>
                        <Card.Body>
                            <Row className="align-items-center">
                                <Col md={4} className="text-center">
                                    <div className="display-1 fw-bold mb-0" style={{
                                        color: data.compliance.score >= 90 ? '#28a745' : 
                                               data.compliance.score >= 70 ? '#ffc107' : '#dc3545'
                                    }}>
                                        {data.compliance.score}%
                                    </div>
                                    <p className="text-muted mb-0">Overall Compliance Score</p>
                                    <small className="text-muted">Nepal Government Standard</small>
                                </Col>
                                <Col md={8}>
                                    <div className="mb-4">
                                        <div className="d-flex justify-content-between mb-1">
                                            <span className="fw-bold">Record Retention Compliance</span>
                                            <span>{data.compliance.retentionStatus.percentageArchived}%</span>
                                        </div>
                                        <ProgressBar 
                                            now={parseFloat(data.compliance.retentionStatus.percentageArchived) || 0} 
                                            variant={
                                                parseFloat(data.compliance.retentionStatus.percentageArchived) >= 90 ? 'success' :
                                                parseFloat(data.compliance.retentionStatus.percentageArchived) >= 70 ? 'warning' : 'danger'
                                            }
                                            animated
                                            style={{ height: '20px' }}
                                        />
                                        <div className="d-flex justify-content-between mt-1">
                                            <small className="text-muted">
                                                Archived: {data.compliance.retentionStatus.archived} records
                                            </small>
                                            <small className="text-muted">
                                                Eligible: {data.compliance.retentionStatus.eligibleForArchive} records
                                            </small>
                                        </div>
                                    </div>
                                    
                                    <Row>
                                        <Col md={6} className="mb-3">
                                            <Card className="h-100 border-success">
                                                <Card.Body className="text-center">
                                                    <FaDatabase className="text-success mb-2" size={30} />
                                                    <h3>{data.compliance.retentionStatus.archived}</h3>
                                                    <p className="text-muted mb-0">Archived Records</p>
                                                    <small>5-year compliant</small>
                                                </Card.Body>
                                            </Card>
                                        </Col>
                                        <Col md={6} className="mb-3">
                                            <Card className="h-100 border-warning">
                                                <Card.Body className="text-center">
                                                    <FaArchive className="text-warning mb-2" size={30} />
                                                    <h3>{data.compliance.retentionStatus.eligibleForArchive}</h3>
                                                    <p className="text-muted mb-0">Eligible for Archive</p>
                                                    <small>Requires attention</small>
                                                </Card.Body>
                                            </Card>
                                        </Col>
                                    </Row>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Summary Statistics */}
            <Row className="mb-4">
                {getSummaryCards().map((card, index) => (
                    <Col md={2} key={index} className="mb-3">
                        <Card className="h-100 shadow-sm hover-shadow">
                            <Card.Body className="text-center p-3">
                                <div className="mb-3">{card.icon}</div>
                                <h2 className={`text-${card.color} fw-bold mb-1`}>{card.value}</h2>
                                <p className="text-muted mb-0" style={{ fontSize: '0.9rem' }}>{card.title}</p>
                                <small className="text-muted">{card.description}</small>
                            </Card.Body>
                        </Card>
                    </Col>
                ))}
            </Row>

            {/* Quick Actions */}
            <Row className="mb-4">
                <Col>
                    <Card className="shadow">
                        <Card.Header className="bg-dark text-white">
                            <h5 className="mb-0">
                                <FaFileContract className="me-2" />
                                Compliance Actions
                            </h5>
                        </Card.Header>
                        <Card.Body>
                            <Row>
                                <Col md={3} className="mb-3">
                                    <Button 
                                        variant="primary" 
                                        className="w-100 py-4 d-flex flex-column align-items-center"
                                        onClick={() => setShowReportModal(true)}
                                    >
                                        <FaFileContract size={30} className="mb-2" />
                                        <div className="fw-bold">Generate Report</div>
                                        <small>Create official reports</small>
                                    </Button>
                                </Col>
                                
                                <Col md={3} className="mb-3">
                                    <Button 
                                        variant="warning" 
                                        className="w-100 py-4 d-flex flex-column align-items-center"
                                        onClick={() => {
                                            setShowArchiveModal(true);
                                            previewArchive();
                                        }}
                                    >
                                        <FaArchive size={30} className="mb-2" />
                                        <div className="fw-bold">Archive Records</div>
                                        <small>5-year retention</small>
                                        {data.compliance.retentionStatus.eligibleForArchive > 0 && (
                                            <Badge bg="light" text="dark" className="position-absolute top-0 end-0 m-2">
                                                {data.compliance.retentionStatus.eligibleForArchive}
                                            </Badge>
                                        )}
                                    </Button>
                                </Col>
                                
                                <Col md={3} className="mb-3">
                                    <div className="d-grid gap-2">
                                        <Button 
                                            variant="success" 
                                            className="py-3"
                                            onClick={() => exportData('excel')}
                                        >
                                            <FaFileExcel className="me-2" />
                                            Export Excel
                                        </Button>
                                        <Button 
                                            variant="danger" 
                                            className="py-3"
                                            onClick={() => exportData('pdf')}
                                        >
                                            <FaFilePdf className="me-2" />
                                            Export PDF
                                        </Button>
                                    </div>
                                </Col>
                                
                                <Col md={3} className="mb-3">
                                    <Button 
                                        variant="info" 
                                        className="w-100 py-4 d-flex flex-column align-items-center"
                                        onClick={() => window.location.href = '/compliance/audit'}
                                    >
                                        <FaHistory size={30} className="mb-2" />
                                        <div className="fw-bold">Audit Trail</div>
                                        <small>View system logs</small>
                                        <Badge bg="light" text="dark" className="mt-1">
                                            {data.summary?.auditLogsCount || 0} logs
                                        </Badge>
                                    </Button>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Recent Activities */}
            {data.recentActivities && data.recentActivities.length > 0 && (
                <Row className="mb-4">
                    <Col>
                        <Card className="shadow">
                            <Card.Header>
                                <h5 className="mb-0">
                                    <FaHistory className="me-2" />
                                    Recent Compliance Activities
                                </h5>
                            </Card.Header>
                            <Card.Body>
                                <div className="table-responsive">
                                    <Table hover striped>
                                        <thead>
                                            <tr>
                                                <th>Timestamp</th>
                                                <th>Action</th>
                                                <th>User</th>
                                                <th>Role</th>
                                                <th>Entity</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {data.recentActivities.slice(0, 5).map((activity, index) => (
                                                <tr key={index}>
                                                    <td>{new Date(activity.timestamp).toLocaleString()}</td>
                                                    <td>
                                                        <Badge bg="info">{activity.action}</Badge>
                                                    </td>
                                                    <td>{activity.user}</td>
                                                    <td>
                                                        <Badge bg="secondary">{activity.role}</Badge>
                                                    </td>
                                                    <td>{activity.entity}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            )}

            {/* Footer */}
            <Row className="mt-4">
                <Col>
                    <Card className="border-0 bg-light">
                        <Card.Body className="text-center">
                            <h5 className="text-primary mb-2">Nepal Government Visitor Management System</h5>
                            <p className="text-muted mb-1">
                                Ministry of Communications and Information Technology
                            </p>
                            <small className="text-muted">
                                Reference: GOV/VMS/{new Date().getFullYear()} • All activities are logged in the government audit trail
                            </small>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Report Generation Modal */}
            <Modal show={showReportModal} onHide={() => setShowReportModal(false)} size="lg">
                <Modal.Header closeButton className="bg-primary text-white">
                    <Modal.Title>
                        <FaFileContract className="me-2" />
                        Generate Compliance Report
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Row className="mb-3">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Start Date</Form.Label>
                                    <DatePicker
                                        selected={reportForm.startDate}
                                        onChange={(date) => setReportForm({...reportForm, startDate: date})}
                                        className="form-control"
                                        dateFormat="yyyy-MM-dd"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>End Date</Form.Label>
                                    <DatePicker
                                        selected={reportForm.endDate}
                                        onChange={(date) => setReportForm({...reportForm, endDate: date})}
                                        className="form-control"
                                        dateFormat="yyyy-MM-dd"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                        <Form.Group className="mb-3">
                            <Form.Label>Report Type</Form.Label>
                            <Form.Select
                                value={reportForm.reportType}
                                onChange={(e) => setReportForm({...reportForm, reportType: e.target.value})}
                            >
                                <option value="comprehensive">Comprehensive Report</option>
                                <option value="detailed">Detailed Report</option>
                                <option value="executive">Executive Summary</option>
                                <option value="audit">Audit Report</option>
                            </Form.Select>
                        </Form.Group>
                        <Alert variant="info">
                            <FaExclamationTriangle className="me-2" />
                            This report will be generated with official government headers and seals.
                        </Alert>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowReportModal(false)}>
                        Cancel
                    </Button>
                    <Button variant="primary" onClick={generateReport} disabled={generatingReport}>
                        {generatingReport ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Generating...
                            </>
                        ) : (
                            <>
                                <FaFileContract className="me-2" />
                                Generate Report
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Archive Modal */}
            <Modal show={showArchiveModal} onHide={() => setShowArchiveModal(false)} size="lg">
                <Modal.Header closeButton className="bg-warning text-white">
                    <Modal.Title>
                        <FaArchive className="me-2" />
                        Archive Old Records
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {archivePreview ? (
                        <>
                            <Alert variant="warning">
                                <strong>{archivePreview.totalCount} records</strong> are eligible for archiving.
                                <br />
                                <small>Oldest record: {archivePreview.oldestRecord ? new Date(archivePreview.oldestRecord).toLocaleDateString() : 'N/A'}</small>
                            </Alert>
                            
                            {archivePreview.records && archivePreview.records.length > 0 ? (
                                <>
                                    <Table striped hover size="sm">
                                        <thead>
                                            <tr>
                                                <th>Visitor ID</th>
                                                <th>Name</th>
                                                <th>Exit Date</th>
                                                <th>Department</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {archivePreview.records.slice(0, 5).map((record, index) => (
                                                <tr key={index}>
                                                    <td>{record.visitorId}</td>
                                                    <td>{record.name}</td>
                                                    <td>{new Date(record.exitDate).toLocaleDateString()}</td>
                                                    <td>{record.department}</td>
                                                </tr>
                                            ))}
                                            {archivePreview.totalCount > 5 && (
                                                <tr>
                                                    <td colSpan={4} className="text-center text-muted">
                                                        ... and {archivePreview.totalCount - 5} more records
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </Table>
                                    <div className="mt-3">
                                        <p className="text-muted">
                                            <FaExclamationTriangle className="me-2" />
                                            Archiving will move these records to long-term storage as per Nepal's 5-year retention policy.
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <p className="text-center text-muted">No records to preview</p>
                            )}
                        </>
                    ) : (
                        <div className="text-center py-4">
                            <Spinner animation="border" variant="warning" />
                            <p className="mt-2">Loading archive preview...</p>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowArchiveModal(false)}>
                        Cancel
                    </Button>
                    <Button variant="warning" onClick={executeArchive} disabled={!archivePreview || archiving}>
                        {archiving ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Archiving...
                            </>
                        ) : (
                            <>
                                <FaArchive className="me-2" />
                                Confirm Archive
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default AdminComplianceDashboard;