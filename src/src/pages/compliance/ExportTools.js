// src/pages/compliance/ExportTools.js
import React from 'react';
import { Card, Row, Col, Form, Button, Alert } from 'react-bootstrap';
import { FaFileExcel, FaFilePdf, FaDownload } from 'react-icons/fa';
import ComplianceBase from './ComplianceBase';

const ExportTools = () => {
    return (
        <ComplianceBase 
            title="Export Tools"
            description="Export data to Excel and PDF formats for official government documentation"
        >
            <Alert variant="success" className="mb-4">
                <strong>Government Export Tools:</strong> Export official reports in formats 
                accepted by Nepal government departments and ministries.
            </Alert>

            <Row>
                <Col md={6}>
                    <Card className="mb-4 shadow-sm h-100">
                        <Card.Header className="bg-success text-white">
                            <FaFileExcel className="me-2" />
                            Excel Export
                        </Card.Header>
                        <Card.Body>
                            <Form>
                                <Form.Group className="mb-3">
                                    <Form.Label>Date Range</Form.Label>
                                    <Form.Control type="date" />
                                    <Form.Text className="text-muted">
                                        Start date for export
                                    </Form.Text>
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>End Date</Form.Label>
                                    <Form.Control type="date" />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Report Type</Form.Label>
                                    <Form.Select>
                                        <option>Daily Report</option>
                                        <option>Monthly Report</option>
                                        <option>Yearly Report</option>
                                        <option>Complete Export</option>
                                    </Form.Select>
                                </Form.Group>
                                <Button variant="success" className="w-100">
                                    <FaDownload className="me-2" />
                                    Export to Excel
                                </Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={6}>
                    <Card className="mb-4 shadow-sm h-100">
                        <Card.Header className="bg-danger text-white">
                            <FaFilePdf className="me-2" />
                            PDF Export
                        </Card.Header>
                        <Card.Body>
                            <Form>
                                <Form.Group className="mb-3">
                                    <Form.Label>PDF Type</Form.Label>
                                    <Form.Select>
                                        <option>Official Daily Report</option>
                                        <option>Monthly Summary</option>
                                        <option>Yearly Archive</option>
                                        <option>Audit Trail</option>
                                    </Form.Select>
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Include Government Seal</Form.Label>
                                    <Form.Check 
                                        type="checkbox"
                                        defaultChecked
                                        label="Add official government seal"
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Watermark</Form.Label>
                                    <Form.Check 
                                        type="checkbox"
                                        defaultChecked
                                        label="Add 'Official Document' watermark"
                                    />
                                </Form.Group>
                                <Button variant="danger" className="w-100">
                                    <FaDownload className="me-2" />
                                    Generate PDF
                                </Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <Card className="shadow-sm">
                <Card.Header>
                    <h5>Export History</h5>
                </Card.Header>
                <Card.Body>
                    <p className="text-center text-muted">
                        No exports yet. Export reports will appear here.
                    </p>
                </Card.Body>
            </Card>
        </ComplianceBase>
    );
};

export default ExportTools;