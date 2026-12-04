import React from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import ProtectedRoute from '../components/common/ProtectedRoute';

// Public Pages
import Home from '../pages/public/Home';
import Properties from '../pages/public/Properties';
import PropertyDetails from '../pages/public/PropertyDetails';
import About from '../pages/public/About';
import Contact from '../pages/public/Contact';
import NotFound from '../pages/public/NotFound';

// Auth Pages
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';
import ResetPassword from '../pages/auth/ResetPassword';
import VerifyEmail from '../pages/auth/VerifyEmail';
import KycVerification from '../pages/auth/KycVerification';

// Host Pages
import HostDashboard from '../pages/host/HostDashboard';
import MyProperties from '../pages/host/MyProperties';
import AddProperty from '../pages/host/AddProperty';
import EditProperty from '../pages/host/EditProperty';
import HostAppointments from '../pages/host/HostAppointments';
import HostEarnings from '../pages/host/HostEarnings';
import HostLeads from '../pages/host/HostLeads';
import HostProfile from '../pages/host/HostProfile';

// Admin Pages
import AdminDashboard from '../pages/admin/AdminDashboard';
import ManageProperties from '../pages/admin/ManageProperties';
import ManageDeals from '../pages/admin/ManageDeals';
import Disputes from '../pages/admin/Disputes';
import ManageReviews from '../pages/admin/ManageReviews';
import ManageAgents from '../pages/admin/ManageAgents';
import ManageCommissions from '../pages/admin/ManageCommissions';
import AuditLogs from '../pages/admin/AuditLogs';
import AdminSettings from '../pages/admin/AdminSettings';

// Agent Pages
import AgentDashboard from '../pages/agent/AgentDashboard';
import AssignedLeads from '../pages/agent/AssignedLeads';
import AgentAppointments from '../pages/agent/AgentAppointments';
import Negotiations from '../pages/agent/Negotiations';
import AgentDeals from '../pages/agent/AgentDeals';
import AgentProfile from '../pages/agent/AgentProfile';

// Buyer Pages
import BuyerDashboard from '../pages/buyer/BuyerDashboard';
import MyAppointments from '../pages/buyer/MyAppointments';
import MyDeals from '../pages/buyer/MyDeals';
import MyAgreements from '../pages/buyer/MyAgreements';
import SavedProperties from '../pages/buyer/SavedProperties';
import BuyerProfile from '../pages/buyer/BuyerProfile';

const BuyerCleanShell = () => (
  <main style={{ maxWidth: '1320px', margin: '0 auto', padding: '96px 24px 32px', minHeight: '75vh' }}>
    <Outlet />
  </main>
);

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Home />} />
      <Route path="/properties" element={<Properties />} />
      <Route path="/properties/:id" element={<PropertyDetails />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />

      {/* Auth Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/kyc-verification" element={<KycVerification />} />

      {/* HOST WORKSPACE */}
      <Route
        path="/host"
        element={
          <ProtectedRoute allowedRoles={['HOST', 'ADMIN']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/host/dashboard" replace />} />
        <Route path="dashboard" element={<HostDashboard />} />
        <Route path="my-properties" element={<MyProperties />} />
        <Route path="add-property" element={<AddProperty />} />
        <Route path="edit-property/:id" element={<EditProperty />} />
        <Route path="appointments" element={<HostAppointments />} />
        <Route path="earnings" element={<HostEarnings />} />
        <Route path="leads" element={<HostLeads />} />
        <Route path="profile" element={<HostProfile />} />
      </Route>

      {/* ADMIN WORKSPACE */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="properties" element={<ManageProperties />} />
        <Route path="deals" element={<ManageDeals />} />
        <Route path="disputes" element={<Disputes />} />
        <Route path="reviews" element={<ManageReviews />} />
        <Route path="agents" element={<ManageAgents />} />
        <Route path="commissions" element={<ManageCommissions />} />
        <Route path="audit-logs" element={<AuditLogs />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      {/* AGENT WORKSPACE */}
      <Route
        path="/agent"
        element={
          <ProtectedRoute allowedRoles={['AGENT', 'ADMIN']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/agent/dashboard" replace />} />
        <Route path="dashboard" element={<AgentDashboard />} />
        <Route path="leads" element={<AssignedLeads />} />
        <Route path="appointments" element={<AgentAppointments />} />
        <Route path="negotiations" element={<Negotiations />} />
        <Route path="deals" element={<AgentDeals />} />
        <Route path="profile" element={<AgentProfile />} />
      </Route>

      {/* BUYER ROUTES (No Sidebar — Uses Top Navbar & Profile Dropdown + Footer) */}
      <Route
        path="/buyer"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'HOST', 'ADMIN']}>
            <BuyerCleanShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/buyer/my-appointments" replace />} />
        <Route path="dashboard" element={<BuyerDashboard />} />
        <Route path="my-appointments" element={<MyAppointments />} />
        <Route path="my-deals" element={<MyDeals />} />
        <Route path="my-agreements" element={<MyAgreements />} />
        <Route path="saved-properties" element={<SavedProperties />} />
        <Route path="profile" element={<BuyerProfile />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;