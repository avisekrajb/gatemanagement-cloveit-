import React from 'react';
import { Nav } from 'react-bootstrap';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
    FaTachometerAlt,
    FaUserPlus,
    FaSignInAlt,
    FaBuilding,
    FaCog,
    FaDoorOpen,
    FaChartBar,
    FaUsers,
    FaQrcode,
    FaShieldAlt,
    FaPrint,
    FaListAlt
} from 'react-icons/fa';

const Sidebar = () => {
    const { user } = useAuth();

    const getNavItems = () => {
        const commonItems = [
            { to: '/dashboard', icon: <FaTachometerAlt />, label: 'Dashboard' }
        ];

        // Gate Operator - Can view ALL gates
        if (user?.role === 'gate_operator') {
            return [
                ...commonItems,
                { to: '/gate/dashboard', icon: <FaDoorOpen />, label: 'Gate Dashboard' },
                { to: '/visitor/register', icon: <FaUserPlus />, label: 'Register Visitor' },
                { to: '/visitor/checkinout', icon: <FaSignInAlt />, label: 'Check In/Out' },
                { to: '/visitor/all', icon: <FaListAlt />, label: 'All Visitors' },
                { to: '/reports/gate', icon: <FaPrint />, label: 'Gate Reports' }
            ];
        }

        // Department Officer
        if (user?.role === 'department_officer') {
            return [
                ...commonItems,
                { to: '/department/dashboard', icon: <FaBuilding />, label: 'Department Dashboard' },
                { to: '/department/visitors', icon: <FaUsers />, label: 'Department Visitors' },
                { to: '/department/approvals', icon: <FaQrcode />, label: 'Approvals' },
                { to: '/reports/department', icon: <FaChartBar />, label: 'Department Reports' }
            ];
        }

        // Security Supervisor
        if (user?.role === 'security_supervisor') {
            return [
                ...commonItems,
                { to: '/gate/dashboard', icon: <FaDoorOpen />, label: 'Gate Dashboard' },
                { to: '/visitor/register', icon: <FaUserPlus />, label: 'Register Visitor' },
                { to: '/visitor/checkinout', icon: <FaSignInAlt />, label: 'Check In/Out' },
                { to: '/security/emergency', icon: <FaShieldAlt />, label: 'Emergency Override' },
                { to: '/gates', icon: <FaDoorOpen />, label: 'Manage Gates' },
                { to: '/reports/security', icon: <FaChartBar />, label: 'Security Reports' }
            ];
        }

        // Admin
        if (user?.role === 'admin' || user?.role === 'super_admin') {
            return [
                ...commonItems,
                { to: '/admin', icon: <FaCog />, label: 'Admin Panel' },
                { to: '/gates', icon: <FaDoorOpen />, label: 'Gate Management' },
                { to: '/departments', icon: <FaBuilding />, label: 'Department Management' },
                { to: '/users', icon: <FaUsers />, label: 'User Management' },
                { to: '/reports', icon: <FaChartBar />, label: 'System Reports' }
            ];
        }

        return commonItems;
    };

    return (
        <div className="sidebar bg-dark text-white" style={{ width: '250px', minHeight: '100vh' }}>
            <div className="p-3 border-bottom">
                <h5 className="mb-0">Gate Management</h5>
                <small className="text-muted">
                    {user?.role?.replace('_', ' ').toUpperCase()}
                </small>
            </div>
            
            <Nav className="flex-column p-3">
                {getNavItems().map((item, index) => (
                    <Nav.Item key={index} className="mb-2">
                        <NavLink
                            to={item.to}
                            className={({ isActive }) =>
                                `nav-link text-white d-flex align-items-center ${isActive ? 'bg-primary' : ''}`
                            }
                            style={{ borderRadius: '5px', padding: '10px 15px' }}
                        >
                            <span className="me-3">{item.icon}</span>
                            {item.label}
                        </NavLink>
                    </Nav.Item>
                ))}
            </Nav>
            
            <div className="p-3 border-top mt-auto">
                <small className="text-muted d-block">
                    <strong>Logged in as:</strong><br/>
                    {user?.name}
                </small>
                {user?.gate && (
                    <small className="text-info d-block mt-1">
                        Gate: {user.gate.gateNumber}
                    </small>
                )}
                {user?.department && (
                    <small className="text-info d-block mt-1">
                        Dept: {user.department.name}
                    </small>
                )}
            </div>
        </div>
    );
};

export default Sidebar;