import React from 'react';
import { Navbar as BootstrapNavbar, Nav, Container, Dropdown, Button } from 'react-bootstrap';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FaHome, FaUserPlus, FaSignInAlt, FaBuilding, FaCog, FaDoorOpen, FaChartBar, FaUsers } from 'react-icons/fa';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleName = (role) => {
    const roles = {
      'gate_operator': 'Gate Operator',
      'department_officer': 'Department Officer',
      'admin': 'Admin',
      'super_admin': 'Super Admin',
      'security_supervisor': 'Security Supervisor'
    };
    return roles[role] || role;
  };

  const getNavItems = () => {
    const commonItems = [
      { to: '/dashboard', icon: <FaHome />, label: 'Dashboard', roles: ['all'] }
    ];

    const roleBasedItems = [
      { to: '/visitor/register', icon: <FaUserPlus />, label: 'Register Visitor', roles: ['gate_operator', 'security_supervisor'] },
      { to: '/visitor/checkinout', icon: <FaSignInAlt />, label: 'Check In/Out', roles: ['gate_operator', 'security_supervisor', 'department_officer'] },
      { to: '/department/dashboard', icon: <FaBuilding />, label: 'Department', roles: ['department_officer'] },
      { to: '/admin', icon: <FaCog />, label: 'Admin', roles: ['admin', 'super_admin'] },
      { to: '/gates', icon: <FaDoorOpen />, label: 'Gates', roles: ['admin', 'super_admin', 'security_supervisor'] },
      { to: '/reports', icon: <FaChartBar />, label: 'Reports', roles: ['admin', 'super_admin', 'department_officer'] }
    ];

    const allItems = [...commonItems, ...roleBasedItems];
    
    return allItems.filter(item => 
      item.roles.includes('all') || item.roles.includes(user?.role)
    );
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <>
      <BootstrapNavbar bg="dark" variant="dark" expand="lg" className="shadow">
        <Container fluid>
          <BootstrapNavbar.Brand href="/dashboard" className="fw-bold">
            <img
              src="/logo.png"
              alt="Logo"
              height="30"
              className="d-inline-block align-top me-2"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
            Gate Management System
          </BootstrapNavbar.Brand>
          
          <BootstrapNavbar.Toggle aria-controls="navbar-nav" />
          
          <BootstrapNavbar.Collapse id="navbar-nav">
            <Nav className="me-auto">
              {getNavItems().map((item, index) => (
                <Nav.Item key={index}>
                  <Nav.Link 
                    as={Link} 
                    to={item.to}
                    active={isActive(item.to)}
                    className={`mx-2 ${isActive(item.to) ? 'active fw-bold' : ''}`}
                  >
                    <span className="me-1">{item.icon}</span>
                    {item.label}
                  </Nav.Link>
                </Nav.Item>
              ))}
            </Nav>
            
            <Dropdown align="end">
              <Dropdown.Toggle variant="outline-light" id="dropdown-user">
                <FaUsers className="me-2" />
                {user?.name}
              </Dropdown.Toggle>
              
              <Dropdown.Menu>
                <Dropdown.Header>
                  <div className="text-center">
                    <strong>{user?.name}</strong><br/>
                    <small className="text-muted">{getRoleName(user?.role)}</small><br/>
                    <small>{user?.email}</small>
                  </div>
                </Dropdown.Header>
                <Dropdown.Divider />
                <Dropdown.Item onClick={handleLogout} className="text-danger">
                  Logout
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </BootstrapNavbar.Collapse>
        </Container>
      </BootstrapNavbar>
    </>
  );
};

export default Navbar;