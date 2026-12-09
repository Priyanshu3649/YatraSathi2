import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardAPI } from '../../services/api';
import '../../styles/vintage-erp-theme.css';
import '../../styles/dynamic-admin-panel.css';

const EmployeeDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      dashboardAPI.getEmployeeStats()
        .then(data => {
          const d = data?.data || data;
          setStats(d);
        })
        .catch(err => setError(err.message))
        .finally(() => setLoading(false));
    }
  }, [user]);

  if (!user) {
    navigate('/login');
    return null;
  }

  const handleLogout = async () => {
    try { await logout(); } catch (_) {}
    navigate('/login');
  };

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(path + '/');

  const navItems = [
    { label: '🏠 Dashboard',    path: '/dashboard' },
    { label: '📋 Bookings',     path: '/bookings' },
    { label: '💳 Payments',     path: '/payments' },
    { label: '🧾 Billing',      path: '/billing' },
    { label: '📊 Reports',      path: '/reports' },
    { label: '✈️ Travel Plans', path: '/travel-plans' },
    { label: '👥 Customers',    path: '/admin/customers-list' },
    { label: '🚉 Station Boys', path: '/admin/station-boys' },
  ];

  const userName = `${user.us_fname || ''} ${user.us_lname || ''}`.trim() || user.us_email || 'Employee';

  return (
    <div className="erp-admin-container">
      {/* Menu Bar */}
      <div className="erp-menu-bar">
        <div className="erp-menu-item" style={{ fontWeight: 'bold', letterSpacing: '1px' }}>
          YatraSathi — Employee Portal
        </div>
        {navItems.map(item => (
          <div
            key={item.path}
            className={`erp-menu-item ${isActive(item.path) ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
            style={{ cursor: 'pointer' }}
          >
            {item.label}
          </div>
        ))}
        <div className="erp-user-info">{userName.toUpperCase()} [EMP]</div>
      </div>

      {/* Toolbar */}
      <div className="erp-toolbar">
        {navItems.slice(0, 5).map(item => (
          <button key={item.path} className="erp-button" onClick={() => navigate(item.path)}>
            {item.label}
          </button>
        ))}
        <div className="erp-tool-separator" />
        <button className="erp-button" onClick={() => navigate('/profile')}>👤 Profile</button>
        <button className="erp-button" style={{ color: '#c0392b' }} onClick={handleLogout}>
          Logout
        </button>
      </div>

      {/* Main Content */}
      <div style={{ padding: '20px', overflowY: 'auto' }}>
        <h2 style={{ marginBottom: '16px', fontFamily: 'monospace', fontSize: '16px' }}>
          Welcome, {userName}
        </h2>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', padding: '10px', borderRadius: '4px', marginBottom: '16px', color: '#dc2626' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>Loading dashboard...</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
            {/* Quick Stats */}
            {[
              { label: 'Total Bookings',  value: stats?.totalBookings  ?? stats?.bookings  ?? '—', icon: '📋', path: '/bookings' },
              { label: 'Pending Bills',   value: stats?.pendingBills   ?? stats?.billing   ?? '—', icon: '🧾', path: '/billing' },
              { label: 'Total Payments',  value: stats?.totalPayments  ?? stats?.payments  ?? '—', icon: '💳', path: '/payments' },
              { label: 'Active Customers',value: stats?.activeCustomers ?? stats?.customers ?? '—', icon: '👥', path: '/admin/customers-list' },
            ].map(card => (
              <div
                key={card.label}
                onClick={() => navigate(card.path)}
                style={{
                  background: '#fff',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  padding: '20px',
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                  transition: 'box-shadow 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.15)'}
                onMouseLeave={e => e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)'}
              >
                <div style={{ fontSize: '28px', marginBottom: '8px' }}>{card.icon}</div>
                <div style={{ fontSize: '24px', fontWeight: 'bold', fontFamily: 'monospace' }}>{card.value}</div>
                <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>{card.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Quick Navigation */}
        <div style={{ marginTop: '32px' }}>
          <h3 style={{ fontFamily: 'monospace', fontSize: '14px', marginBottom: '12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '6px' }}>
            Quick Actions
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
            {[
              { label: 'New Booking',    path: '/bookings',           icon: '➕' },
              { label: 'Create Bill',    path: '/billing',            icon: '🧾' },
              { label: 'Add Payment',    path: '/payments',           icon: '💰' },
              { label: 'View Reports',   path: '/reports',            icon: '📊' },
              { label: 'Station Boys',   path: '/admin/station-boys', icon: '🚉' },
              { label: 'Customer List',  path: '/admin/customers-list', icon: '👥' },
            ].map(item => (
              <button
                key={item.path}
                className="erp-button"
                onClick={() => navigate(item.path)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 14px',
                  justifyContent: 'flex-start',
                  fontSize: '12px',
                }}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="erp-status-bar">
        <div className="erp-status-item">Employee Portal</div>
        <div className="erp-status-item">{userName}</div>
        <div className="erp-status-panel">Ready</div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
