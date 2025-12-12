// src/pages/compliance/MonthlyReport.js
import React from 'react';
import { Card, Row, Col, Form, Button } from 'react-bootstrap';
import { FaChartBar } from 'react-icons/fa';
import ComplianceBase from './ComplianceBase';

const MonthlyReport = () => {
    return (
        <ComplianceBase 
            title="Monthly Government Report"
            description="Generate comprehensive monthly analysis for government review"
        >
            <Card className="mb-4 shadow-sm">
                <Card.Body>
                    <Row>
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label>Year</Form.Label>
                                <Form.Select>
                                    <option>{new Date().getFullYear()}</option>
                                    <option>{new Date().getFullYear() - 1}</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label>Month</Form.Label>
                                <Form.Select>
                                    <option value="1">January</option>
                                    <option value="2">February</option>
                                    <option value="3">March</option>
                                    <option value="4">April</option>
                                    <option value="5">May</option>
                                    <option value="6">June</option>
                                    <option value="7">July</option>
                                    <option value="8">August</option>
                                    <option value="9">September</option>
                                    <option value="10">October</option>
                                    <option value="11">November</option>
                                    <option value="12">December</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={4} className="d-flex align-items-end">
                            <Button variant="primary" className="w-100">
                                <FaChartBar className="me-2" />
                                Generate Monthly Report
                            </Button>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            <Card className="shadow-sm">
                <Card.Header>
                    <h5>Monthly Statistics</h5>
                </Card.Header>
                <Card.Body>
                    <p className="text-center text-muted">
                        Select month and year to generate report
                    </p>
                </Card.Body>
            </Card>
        </ComplianceBase>
    );
};

export default MonthlyReport;