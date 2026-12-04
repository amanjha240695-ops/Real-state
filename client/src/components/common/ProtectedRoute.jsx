import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Loader from './Loader';

export const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <Loader
        fullScreen
        text="Verifying your workspace..."
        subtext="Checking session & role permissions"
      />
    );
  }

  if (!isAuthenticated || !user) {
    const redirectPath = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirectPath}`} replace />;
  }

  const currentRole = String(user.role || 'BUYER').toUpperCase();
  const normalizedAllowed = allowedRoles.map((role) => String(role).toUpperCase());

  if (normalizedAllowed.length > 0 && !normalizedAllowed.includes(currentRole)) {
    const fallbackRoute =
      currentRole === 'ADMIN'
        ? '/admin/dashboard'
        : currentRole === 'HOST'
        ? '/host/dashboard'
        : currentRole === 'AGENT'
        ? '/agent/dashboard'
        : '/buyer/dashboard';

    return <Navigate to={fallbackRoute} replace />;
  }

  return children;
};

export default ProtectedRoute;