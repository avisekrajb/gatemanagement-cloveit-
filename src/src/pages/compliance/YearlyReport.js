// src/pages/compliance/YearlyReport.js
import React from 'react';
import { Card, Form, Button, Row, Col } from 'react-bootstrap';
import { FaFileContract } from 'react-icons/fa';
import ComplianceBase from './ComplianceBase';

const YearlyReport = () => {
    return (
        <ComplianceBase 
            title="Yearly Government Report"
            description="Generate official yearly reports for government archives and compliance"
        >
            <Card className="mb-4 shadow-sm">
                <Card.Body>
                    <Row>
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label>Select Year</Form.Label>
                                <Form.Select>
                                    <option>{new Date().getFullYear()}</option>
                                    <option>{new Date().getFullYear() - 1}</option>
                                    <option>{new Date().getFullYear() - 2}</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={8} className="d-flex align-items-end gap-2">
                            <Button variant="primary">
                                Generate Yearly Report
                            </Button>
                            <Button variant="secondary">
                                Export Complete Archive
                            </Button>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            <Card className="shadow-sm">
                <Card.Header>
                    <h5>Yearly Report Archive</h5>
                </Card.Header>
                <Card.Body>
                    <p className="text-center text-muted">
                        Yearly reports contain comprehensive data for government audit purposes
                    </p>
                    <div className="text-center">
                        <FaFileContract size={50} className="text-muted" />
                    </div>
                </Card.Body>
            </Card>
        </ComplianceBase>
    );
};

export default YearlyReport;