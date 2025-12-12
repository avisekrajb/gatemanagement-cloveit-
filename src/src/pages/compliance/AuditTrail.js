// src/pages/compliance/AuditTrail.js
import React from 'react';
import { Card, Table, Form, Row, Col, Button, Badge } from 'react-bootstrap';
import { FaSearch, FaHistory } from 'react-icons/fa';
import ComplianceBase from './ComplianceBase';

const AuditTrail = () => {
    return (
        <ComplianceBase 
            title="System Audit Trail"
            description="View complete audit trail of all system activities and modifications"
        >
            <Card className="mb-4 shadow-sm">
                <Card.Body>
                    <Row>
                        <Col md={3}>
                            <Form.Group>
                                <Form.Label>Entity Type</Form.Label>
                                <Form.Select>
                                    <option>All</option>
                                    <option>Visitor</option>
                                    <option>User</option>
                                    <option>Department</option>
                                    <option>Gate</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={3}>
                            <Form.Group>
                                <Form.Label>Action Type</Form.Label>
                                <Form.Select>
                                    <option>All</option>
                                    <option>Create</option>
                                    <option>Update</option>
                                    <option>Delete</option>
                                    <option>Check In/Out</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label>Date Range</Form.Label>
                                <Form.Control type="date" />
                            </Form.Group>
                        </Col>
                        <Col md={2} className="d-flex align-items-end">
                            <Button variant="primary" className="w-100">
                                <FaSearch className="me-2" />
                                Search
                            </Button>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            <Card className="shadow-sm">
                <Card.Header className="d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">
                        <FaHistory className="me-2" />
                        Audit Logs
                    </h5>
                    <Badge bg="info">0 Records</Badge>
                </Card.Header>
                <Card.Body>
                    <Table responsive striped hover>
                        <thead>
                            <tr>
                                <th>Timestamp</th>
                                <th>Action</th>
                                <th>Entity</th>
                                <th>User</th>
                                <th>Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td colSpan="5" className="text-center text-muted">
                                    No audit logs found. Use filters to search.
                                </td>
                            </tr>
                        </tbody>
                    </Table>
                </Card.Body>
            </Card>
        </ComplianceBase>
    );
};

export default AuditTrail;