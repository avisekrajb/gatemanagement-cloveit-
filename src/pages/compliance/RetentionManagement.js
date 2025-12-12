// src/pages/compliance/RetentionManagement.js
import React from 'react';
import { Card, Alert, Button, Badge, Row, Col } from 'react-bootstrap';
import { FaDatabase, FaArchive, FaExclamationTriangle } from 'react-icons/fa';
import ComplianceBase from './ComplianceBase';

const RetentionManagement = () => {
    return (
        <ComplianceBase 
            title="Record Retention Management"
            description="Manage 5-year record retention as per Nepal Public Records Act"
        >
            <Alert variant="info" className="mb-4">
                <FaDatabase className="me-2" />
                <strong>5-Year Retention Policy:</strong> All visitor records must be maintained 
                for a minimum of 5 years as per Nepal government regulations.
            </Alert>

            <Row className="mb-4">
                <Col md={4}>
                    <Card className="shadow-sm h-100">
                        <Card.Body className="text-center">
                            <FaArchive size={40} className="text-primary mb-3" />
                            <h3>0</h3>
                            <p className="text-muted">Records to Archive</p>
                            <Badge bg="warning">Action Required</Badge>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={4}>
                    <Card className="shadow-sm h-100">
                        <Card.Body className="text-center">
                            <FaDatabase size={40} className="text-success mb-3" />
                            <h3>0</h3>
                            <p className="text-muted">Archived Records</p>
                            <Badge bg="success">Compliant</Badge>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={4}>
                    <Card className="shadow-sm h-100">
                        <Card.Body className="text-center">
                            <FaExclamationTriangle size={40} className="text-danger mb-3" />
                            <h3>0</h3>
                            <p className="text-muted">Expired Records</p>
                            <Badge bg="danger">Review Needed</Badge>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <Card className="shadow-sm">
                <Card.Header className="d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">Retention Management Actions</h5>
                    <Button variant="primary" size="sm">
                        Run Archive Process
                    </Button>
                </Card.Header>
                <Card.Body>
                    <p className="text-center text-muted">
                        Archive functionality will be implemented with backend integration
                    </p>
                </Card.Body>
            </Card>
        </ComplianceBase>
    );
};

export default RetentionManagement;