import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'bootstrap/dist/css/bootstrap.min.css';

// Context
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';

// Components
import PrivateRoute from './components/auth/PrivateRoute';
import RoleRoute from './components/auth/RoleRoute';
import Login from './components/auth/Login';
import Layout from './components/layout/Layout';

// Pages
import Dashboard from './pages/Dashboard';
import VisitorRegistration from './pages/VisitorRegistration';
import VisitorCheckInOut from './pages/VisitorCheckInOut';
import DepartmentDashboard from './pages/DepartmentDashboard';
import AdminPanel from './pages/AdminPanel';
import UserManagement from './pages/UserManagement';
import GateManagement from './pages/GateManagement';
import Reports from './pages/Reports';

// New Components for Added Routes
import GateDashboard from './pages/GateDashboard';
import AllVisitors from './pages/AllVisitors';
import EmergencyOverride from './pages/EmergencyOverride';
import DepartmentVisitors from './pages/DepartmentVisitors';
import ApprovalsDashboard from './pages/ApprovalsDashboard';
import DepartmentsList from './pages/DepartmentsList';

// ============ ADD THESE IMPORTS ============
import ComplianceReports from './pages/compliance/ComplianceReports';
import DailyReport from './pages/compliance/DailyReport';
import MonthlyReport from './pages/compliance/MonthlyReport';
import YearlyReport from './pages/compliance/YearlyReport';
import TimeAnalysis from './pages/compliance/TimeAnalysis';
import RetentionManagement from './pages/compliance/RetentionManagement';
import AuditTrail from './pages/compliance/AuditTrail';
import ExportTools from './pages/compliance/ExportTools';
import VisitorAuditTrail from './pages/compliance/VisitorAuditTrail';
import AdminComplianceDashboard from './pages/compliance/AdminComplianceDashboard'; // ADD THIS LINE

function App() {
  return (
    <LanguageProvider>
      <Router>
        <AuthProvider>
          <ToastContainer />
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            
            {/* Protected Routes */}
            <Route path="/" element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }>
              <Route index element={<Navigate to="/dashboard" />} />
              <Route path="dashboard" element={<Dashboard />} />
              
              {/* Gate Operator Routes */}
              <Route path="visitor/register" element={
                <RoleRoute allowedRoles={['gate_operator', 'security_supervisor']}>
                  <VisitorRegistration />
                </RoleRoute>
              } />
              
              <Route path="visitor/checkinout" element={
                <RoleRoute allowedRoles={['gate_operator', 'security_supervisor', 'department_officer']}>
                  <VisitorCheckInOut />
                </RoleRoute>
              } />

              {/* Gate Operator Dashboard */}
              <Route path="gate/dashboard" element={
                <RoleRoute allowedRoles={['gate_operator', 'security_supervisor']}>
                  <GateDashboard />
                </RoleRoute>
              } />

              {/* All Visitors View */}
              <Route path="visitor/all" element={
                <RoleRoute allowedRoles={['gate_operator', 'security_supervisor', 'admin', 'super_admin']}>
                  <AllVisitors />
                </RoleRoute>
              } />
              
              {/* Security Supervisor Routes */}
              <Route path="security/emergency" element={
                <RoleRoute allowedRoles={['security_supervisor']}>
                  <EmergencyOverride />
                </RoleRoute>
              } />
              
              {/* Department Officer Routes */}
              <Route path="department/dashboard" element={
                <RoleRoute allowedRoles={['department_officer']}>
                  <DepartmentDashboard />
                </RoleRoute>
              } />

              <Route path="department/visitors" element={
                <RoleRoute allowedRoles={['department_officer', 'admin', 'super_admin']}>
                  <DepartmentVisitors />
                </RoleRoute>
              } />

              <Route path="department/approvals" element={
                <RoleRoute allowedRoles={['department_officer']}>
                  <ApprovalsDashboard />
                </RoleRoute>
              } />
              
              {/* Departments List (Admin only) */}
              <Route path="departments" element={
                <RoleRoute allowedRoles={['admin', 'super_admin']}>
                  <DepartmentsList />
                </RoleRoute>
              } />
              
              {/* Admin Routes */}
              <Route path="admin" element={
                <RoleRoute allowedRoles={['admin', 'super_admin']}>
                  <AdminPanel />
                </RoleRoute>
              } />
              
              {/* User Management (Super Admin and Admin) */}
              <Route path="users" element={
                <RoleRoute allowedRoles={['admin', 'super_admin']}>
                  <UserManagement />
                </RoleRoute>
              } />
              
              <Route path="gates" element={
                <RoleRoute allowedRoles={['admin', 'super_admin', 'security_supervisor']}>
                  <GateManagement />
                </RoleRoute>
              } />

              <Route path="reports" element={
                <RoleRoute allowedRoles={['admin', 'super_admin', 'department_officer']}>
                  <Reports />
                </RoleRoute>
              } />
              
              {/* ============ COMPLIANCE & GOVERNANCE ROUTES ============ */}
              
              {/* Admin Compliance Dashboard (Only for Admin) */}
              <Route path="compliance/admin" element={
                <RoleRoute allowedRoles={['admin', 'super_admin']}>
                  <AdminComplianceDashboard /> {/* ADD THIS LINE */}
                </RoleRoute>
              } />
              
              {/* Compliance Reports Hub */}
              <Route path="compliance/reports" element={
                <RoleRoute allowedRoles={['admin', 'super_admin', 'auditor', 'department_officer']}>
                  <ComplianceReports />
                </RoleRoute>
              } />
              
              {/* Daily Report */}
              <Route path="compliance/daily-report" element={
                <RoleRoute allowedRoles={['admin', 'super_admin', 'auditor', 'department_officer', 'gate_operator']}>
                  <DailyReport />
                </RoleRoute>
              } />
              
              {/* Monthly Report */}
              <Route path="compliance/monthly-report" element={
                <RoleRoute allowedRoles={['admin', 'super_admin', 'auditor', 'department_officer']}>
                  <MonthlyReport />
                </RoleRoute>
              } />
              
              {/* Yearly Report */}
              <Route path="compliance/yearly-report" element={
                <RoleRoute allowedRoles={['admin', 'super_admin', 'auditor']}>
                  <YearlyReport />
                </RoleRoute>
              } />
              
              {/* Time Analysis */}
              <Route path="compliance/time-analysis" element={
                <RoleRoute allowedRoles={['admin', 'super_admin', 'auditor', 'department_officer']}>
                  <TimeAnalysis />
                </RoleRoute>
              } />
              
              {/* Retention Management */}
              <Route path="compliance/retention" element={
                <RoleRoute allowedRoles={['admin', 'super_admin', 'auditor']}>
                  <RetentionManagement />
                </RoleRoute>
              } />
              
              {/* Audit Trail System */}
              <Route path="compliance/audit" element={
                <RoleRoute allowedRoles={['admin', 'super_admin', 'auditor']}>
                  <AuditTrail />
                </RoleRoute>
              } />
              
              {/* Specific Visitor Audit Trail */}
              <Route path="compliance/audit/visitor/:visitorId" element={
                <RoleRoute allowedRoles={['admin', 'super_admin', 'auditor', 'gate_operator', 'department_officer']}>
                  <VisitorAuditTrail />
                </RoleRoute>
              } />
              
              {/* Export Tools */}
              <Route path="compliance/export" element={
                <RoleRoute allowedRoles={['admin', 'super_admin', 'auditor']}>
                  <ExportTools />
                </RoleRoute>
              } />
              
              {/* Catch all - redirect to dashboard */}
              <Route path="*" element={<Navigate to="/dashboard" />} />
            </Route>
          </Routes>
        </AuthProvider>
      </Router>
    </LanguageProvider>
  );
}

export default App;