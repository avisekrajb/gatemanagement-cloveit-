// src/pages/compliance/ComplianceReports.js
import React from 'react';
import { Row, Col, Card, Button, Badge } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { 
    FaFileAlt, FaCalendarDay, FaCalendarWeek, FaCalendar, 
    FaChartLine, FaDatabase, FaHistory, FaDownload 
} from 'react-icons/fa';
import ComplianceBase from './ComplianceBase';

const ComplianceReports = () => {
    const complianceModules = [
        {
            title: 'Daily Report',
            description: 'Generate detailed daily visitor reports with department-wise analysis',
            icon: <FaCalendarDay size={30} />,
            path: '/compliance/daily-report',
            roles: ['admin', 'super_admin', 'auditor', 'department_officer', 'gate_operator'],
            color: 'primary'
        },
        {
            title: 'Monthly Report',
            description: 'Monthly analysis with trends and department performance',
            icon: <FaCalendarWeek size={30} />,
            path: '/compliance/monthly-report',
            roles: ['admin', 'super_admin', 'auditor', 'department_officer'],
            color: 'success'
        },
        {
            title: 'Yearly Report',
            description: 'Comprehensive yearly report for government documentation',
            icon: <FaCalendar size={30} />,
            path: '/compliance/yearly-report',
            roles: ['admin', 'super_admin', 'auditor'],
            color: 'warning'
        },
        {
            title: 'Time Analysis',
            description: 'Peak hour analysis and visitor flow patterns',
            icon: <FaChartLine size={30} />,
            path: '/compliance/time-analysis',
            roles: ['admin', 'super_admin', 'auditor', 'department_officer'],
            color: 'info'
        },
        {
            title: 'Retention Management',
            description: 'Manage 5-year record retention as per Nepal standards',
            icon: <FaDatabase size={30} />,
            path: '/compliance/retention',
            roles: ['admin', 'super_admin', 'auditor'],
            color: 'secondary'
        },
        {
            title: 'Audit Trail',
            description: 'Complete audit trail of all system activities',
            icon: <FaHistory size={30} />,
            path: '/compliance/audit',
            roles: ['admin', 'super_admin', 'auditor'],
            color: 'danger'
        },
        {
            title: 'Export Tools',
            description: 'Export to Excel/PDF for official documentation',
            icon: <FaDownload size={30} />,
            path: '/compliance/export',
            roles: ['admin', 'super_admin', 'auditor'],
            color: 'dark'
        }
    ];

    return (
        <ComplianceBase 
            title="Government Compliance Dashboard"
            description="Access all government compliance reports and audit tools"
        >
            <Row>
                {complianceModules.map((module, index) => (
                    <Col md={4} key={index} className="mb-4">
                        <Card className="h-100 shadow-sm border-0">
                            <Card.Body className="d-flex flex-column">
                                <div className="d-flex align-items-center mb-3">
                                    <div className={`bg-${module.color} p-3 rounded-circle me-3`}>
                                        <div className="text-white">{module.icon}</div>
                                    </div>
                                    <div>
                                        <Card.Title className="mb-0">{module.title}</Card.Title>
                                        <Badge bg={module.color} className="mt-1">Government</Badge>
                                    </div>
                                </div>
                                <Card.Text className="flex-grow-1">
                                    {module.description}
                                </Card.Text>
                                <div className="mt-auto">
                                    <Link to={module.path}>
                                        <Button variant={module.color} className="w-100">
                                            Access Module
                                        </Button>
                                    </Link>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                ))}
            </Row>
        </ComplianceBase>
    );
};

export default ComplianceReports;