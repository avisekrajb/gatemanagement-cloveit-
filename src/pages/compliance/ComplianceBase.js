// src/pages/compliance/ComplianceBase.js
import React from 'react';
import { Container, Alert, Badge } from 'react-bootstrap';
import { FaShieldAlt } from 'react-icons/fa';

const ComplianceBase = ({ title, description, children }) => {
    return (
        <Container fluid>
            <div className="mb-4">
                <h2 className="text-primary">
                    <FaShieldAlt className="me-2" />
                    {title}
                </h2>
                <p className="text-muted">{description}</p>
                <Badge bg="info" className="mb-3">Government Compliance Module</Badge>
            </div>

            <Alert variant="warning" className="mb-4">
                <strong>Official Government Document:</strong> This page contains information 
                that is maintained as per Nepal Public Records Act with a 5-year retention period.
                All activities are logged in the audit trail.
            </Alert>

            {children}

            <div className="mt-4 pt-4 border-top text-center">
                <small className="text-muted">
                    Nepal Government Visitor Management System | Ministry of Communications and Information Technology
                    <br />
                    Reference: GVT/VS/{new Date().getFullYear()}
                </small>
            </div>
        </Container>
    );
};

export default ComplianceBase;