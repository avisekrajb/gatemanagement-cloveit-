import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Form,
  Button,
  Card,
  Alert,
  Row,
  Col,
} from "react-bootstrap";
import { useAuth } from "../../context/AuthContext";

// ICONS
import { FaEnvelope, FaLock, FaUserShield } from "react-icons/fa";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const result = await login(email, password);
    if (result.success) navigate("/dashboard");

    setLoading(false);
  };

  // DEMO USERS + COLORS
  const demoUsers = [
    {
      label: "Super Admin",
      email: "superadmin@system.com",
      password: "superadmin123",
      color: "danger",
    },
    {
      label: "Admin",
      email: "admin@system.com",
      password: "password123",
      color: "primary",
    },
    {
      label: "Security",
      email: "security@gate.com",
      password: "password123",
      color: "warning",
    },
    {
      label: "Operator 1",
      email: "operator1@gate.com",
      password: "password123",
      color: "info",
    },
    {
      label: "Engineering Officer",
      email: "officer@engineering.com",
      password: "password123",
      color: "success",
    },
    {
      label: "Revenue Officer",
      email: "officer@revenue.com",
      password: "password123",
      color: "secondary",
    },
    {
      label: "Ward Officer",
      email: "officer@ward.com",
      password: "password123",
      color: "dark",
    },
    {
      label: "Tax Officer",
      email: "officer@tax.com",
      password: "password123",
      color: "primary",
    },
  ];

  const handleDemoFill = (user) => {
    setEmail(user.email);
    setPassword(user.password);
  };

  return (
    <Container
      className="d-flex align-items-center justify-content-center"
      style={{ minHeight: "100vh", background: "#eef2f7" }}
    >
      <div className="w-100" style={{ maxWidth: "420px" }}>
        <Card className="shadow-lg border-0 rounded-4">
          <Card.Body className="p-4">

            {/* HEADER */}
            <div className="text-center mb-4">
              <FaUserShield size={40} className="text-primary mb-2" />
              <h2 className="fw-bold text-primary">Gate Management System</h2>
              <p className="text-muted m-0">Visitor Management Portal</p>
            </div>

            {/* LOGIN FORM */}
            <Form onSubmit={handleSubmit}>
              <Form.Group className="mb-3">
                <Form.Label>Email Address</Form.Label>
                <div className="input-group">
                  <span className="input-group-text bg-light">
                    <FaEnvelope />
                  </span>
                  <Form.Control
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                    className="py-2"
                  />
                </div>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Password</Form.Label>
                <div className="input-group">
                  <span className="input-group-text bg-light">
                    <FaLock />
                  </span>
                  <Form.Control
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="py-2"
                  />
                </div>
              </Form.Group>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={loading}
                className="w-100 py-2 mt-2 rounded-3"
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    Logging in...
                  </>
                ) : (
                  "Login"
                )}
              </Button>
            </Form>

            {/* DEMO USERS SECTION */}
            <div className="mt-4">
              <Alert variant="light" className="text-center">
                <small>
                  <strong>Demo Accounts</strong> – Click to autofill
                </small>
              </Alert>

              <Row className="g-2">
                {demoUsers.map((user, i) => (
                  <Col xs={6} key={i}>
                    <Button
                      variant={user.color}
                      size="sm"
                      className="w-100 text-white rounded-3"
                      onClick={() => handleDemoFill(user)}
                    >
                      {user.label}
                    </Button>
                  </Col>
                ))}
              </Row>
            </div>

            <div className="text-center mt-4">
              <small className="text-muted">
                Visitor Management System v1.0 <br />
                Use correct credentials based on your role
              </small>
            </div>
          </Card.Body>
        </Card>
      </div>
    </Container>
  );
};

export default Login;
