// src/pages/compliance/VisitorAuditTrail.js
import React from 'react';
import { useParams } from 'react-router-dom';
import { Card, Table, Badge, Alert } from 'react-bootstrap';
import { FaUser, FaHistory, FaEye } from 'react-icons/fa';
import ComplianceBase from './ComplianceBase';

const VisitorAuditTrail = () => {
    const { visitorId } = useParams();

    return (
        <ComplianceBase 
            title="Visitor Audit Trail"
            description={`Complete audit history for Visitor ID: ${visitorId || 'Unknown'}`}
        >
            <Alert variant="info" className="mb-4">
                <FaEye className="me-2" />
                Showing complete audit trail for this visitor. All actions are permanently logged.
            </Alert>

            <Card className="mb-4 shadow-sm">
                <Card.Header>
                    <h5>
                        <FaUser className="me-2" />
                        Visitor Information
                    </h5>
                </Card.Header>
                <Card.Body>
                    <Row className="mb-3">
                        <Col md={3}>
                            <strong>Visitor ID:</strong> {visitorId || 'N/A'}
                        </Col>
                        <Col md={3}>
                            <strong>Status:</strong> <Badge bg="info">Loading...</Badge>
                        </Col>
                        <Col md={3}>
                            <strong>Created:</strong> Loading...
                        </Col>
                        <Col md={3}>
                            <strong>Last Modified:</strong> Loading...
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            <Card className="shadow-sm">
                <Card.Header className="d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">
                        <FaHistory className="me-2" />
                        Audit History
                    </h5>
                    <Badge bg="secondary">0 Actions</Badge>
                </Card.Header>
                <Card.Body>
                    <Table responsive striped hover>
                        <thead>
                            <tr>
                                <th>Timestamp</th>
                                <th>Action</th>
                                <th>Performed By</th>
                                <th>Details</th>
                                <th>IP Address</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td colSpan="5" className="text-center text-muted">
                                    No audit history found for this visitor.
                                </td>
                            </tr>
                        </tbody>
                    </Table>
                </Card.Body>
            </Card>
        </ComplianceBase>
    );
};

export default VisitorAuditTrail;