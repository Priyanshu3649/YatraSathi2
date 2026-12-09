import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * Three-role permission model:
 *   ADM  – Administrator    : full access to everything
 *   EMP  – Employee         : all core modules; limited admin (station boys + customer list only)
 *   CUS  – Customer         : customer portal only
 *
 * requiredRole  – exact role string or array of role strings
 * requiredModule – 'admin' | 'billing' | 'bookings' | 'payments' | 'reports' | 'employee' | 'customer'
 */

const ROLE_MODULES = {
  ADM: ['dashboard', 'bookings', 'payments', 'billing', 'reports', 'travel-plans',
        'admin', 'employee', 'customer', 'config', 'audit'],
  EMP: ['dashboard', 'bookings', 'payments', 'billing', 'reports', 'travel-plans',
        'customer',
        // restricted admin sub-modules allowed for employees:
        'admin-station-boys', 'admin-customers'],
  CUS: ['customer'],
};

const isAdmin = (user) =>
  user?.us_roid === 'ADM' || user?.us_usertype === 'admin';

const isEmployee = (user) =>
  user?.us_roid === 'EMP' || user?.us_usertype === 'employee';

const hasModuleAccess = (user, module) => {
  if (!user) return false;
  if (isAdmin(user)) return true;          // admin gets everything
  const role = isEmployee(user) ? 'EMP' : (user.us_roid || 'CUS');
  return (ROLE_MODULES[role] || []).includes(module);
};

const RoleBasedRoute = ({
  children,
  requiredRole,
  requiredModule,
  fallbackPath = '/unauthorized',
}) => {
  const location = useLocation();
  const { user, isAuthenticated, loading, selectedFinancialYear } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex', justifyContent: 'center',
        alignItems: 'center', height: '100vh',
        fontSize: '16px', color: '#666',
      }}>
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Only customers need a financial year; employees/admins do not
  const isCustomerUser = user?.us_roid === 'CUS' || user?.us_usertype === 'customer';
  if (isCustomerUser && !selectedFinancialYear && location.pathname !== '/login') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Role check
  if (requiredRole) {
    const allowed = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    // Treat 'ADM' requirement as matching both us_roid='ADM' and us_usertype='admin'
    const userRole = user?.us_roid;
    const userType = (user?.us_usertype || '').toLowerCase();
    const passes = allowed.some(r => {
      if (r === 'ADM') return userRole === 'ADM' || userType === 'admin';
      if (r === 'EMP') return userRole === 'EMP' || userType === 'employee';
      if (r === 'CUS') return userRole === 'CUS' || userType === 'customer';
      return userRole === r;
    });
    if (!passes) return <Navigate to={fallbackPath} replace />;
  }

  // Module check
  if (requiredModule && !hasModuleAccess(user, requiredModule)) {
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
};

// ── Helper hook ──────────────────────────────────────────────────────────────
export const usePermissions = () => {
  const { user } = useAuth();
  return {
    isAdmin:    () => isAdmin(user),
    isEmployee: () => isEmployee(user),
    isCustomer: () => user?.us_roid === 'CUS' || user?.us_usertype === 'customer',
    can:        (module) => hasModuleAccess(user, module),
    userRole:   user?.us_roid,
  };
};

// ── Conditional render helper ─────────────────────────────────────────────────
export const RoleBasedElement = ({ allowedRoles, children }) => {
  const { user } = useAuth();
  if (!user) return null;
  const allowed = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  const ok = allowed.some(r => {
    if (r === 'ADM') return isAdmin(user);
    if (r === 'EMP') return isEmployee(user);
    if (r === 'CUS') return user?.us_roid === 'CUS';
    return user?.us_roid === r;
  });
  return ok ? children : null;
};

export default RoleBasedRoute;
