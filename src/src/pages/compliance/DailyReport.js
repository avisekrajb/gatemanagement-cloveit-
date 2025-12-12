// src/pages/compliance/DailyReport.js
import React, { useState } from 'react';
import { Card, Button, Form, Row, Col, Badge } from 'react-bootstrap';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { FaCalendar, FaDownload, FaPrint } from 'react-icons/fa';
import ComplianceBase from './ComplianceBase';

const DailyReport = () => {
    const [reportDate, setReportDate] = useState(new Date());

    return (
        <ComplianceBase 
            title="Daily Government Report"
            description="Generate official daily visitor reports for government documentation"
        >
            <Card className="mb-4 shadow-sm">
                <Card.Body>
                    <Row className="align-items-center">
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label>Select Date</Form.Label>
                                <DatePicker
                                    selected={reportDate}
                                    onChange={(date) => setReportDate(date)}
                                    className="form-control"
                                    dateFormat="yyyy-MM-dd"
                                />
                            </Form.Group>
                        </Col>
                        <Col md={8} className="d-flex gap-2 align-items-end">
                            <Button variant="primary">
                                Generate Report
                            </Button>
                            <Button variant="success">
                                <FaDownload className="me-2" />
                                Export Excel
                            </Button>
                            <Button variant="danger">
                                <FaPrint className="me-2" />
                                Export PDF
                            </Button>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            <Card className="mb-4 shadow-sm">
                <Card.Header>
                    <h5>Report Summary</h5>
                </Card.Header>
                <Card.Body>
                    <Row>
                        <Col md={3} className="text-center">
                            <h1>0</h1>
                            <p className="text-muted">Total Visitors</p>
                        </Col>
                        <Col md={3} className="text-center">
                            <h1>0</h1>
                            <p className="text-muted">Active Visitors</p>
                        </Col>
                        <Col md={3} className="text-center">
                            <h1>0</h1>
                            <p className="text-muted">Departments</p>
                        </Col>
                        <Col md={3} className="text-center">
                            <h1>0</h1>
                            <p className="text-muted">Busiest Dept</p>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            <Card className="shadow-sm">
                <Card.Body>
                    <p className="text-center text-muted">
                        Generate a report to see detailed statistics
                    </p>
                </Card.Body>
            </Card>
        </ComplianceBase>
    );
};

export default DailyReport;