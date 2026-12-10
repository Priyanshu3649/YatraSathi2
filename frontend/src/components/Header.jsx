import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { sessionAPI } from '../services/api';
import '../styles/header.css';

const Header = () => {
  const { 
    user, 
    logout, 
    selectedFinancialYear, 
    selectFinancialYear, 
    availableFinancialYears, 
    setAvailableFinancialYears 
  } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && availableFinancialYears.length === 0) {
      sessionAPI.getAvailableYears()
        .then(res => {
          if (res.success) {
            setAvailableFinancialYears(res.data);
          }
        })
        .catch(err => console.error('Failed to fetch years in Header:', err));
    }
  }, [user, availableFinancialYears.length, setAvailableFinancialYears]);

  const handleSwitchFY = async (fy) => {
    try {
      const res = await sessionAPI.selectYear(fy);
      if (res.success) {
        selectFinancialYear(fy);
        // Force full page reload to clear cached page states
        window.location.reload();
      }
    } catch (err) {
      alert(err.message || 'Failed to switch financial year');
    }
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <header className="header panel" style={{ marginBottom: '0' }}>
      <div className="container">
        <Link to="/" className="logo">
          <h1>YatraSathi</h1>
        </Link>
        <nav className="navigation">
          <ul>
            <li><Link to="/" className={isActive('/') ? 'active' : ''}>Home</Link></li>
            {user && (
              <>
                {/* Customer Navigation */}
                {user.us_roid === 'CUS' && (
                  <>
                    <li><Link to="/customer/dashboard" className={isActive('/customer/dashboard') ? 'active' : ''}>Dashboard</Link></li>
                    <li><Link to="/customer/booking/new" className={isActive('/customer/booking/new') ? 'active' : ''}>Book Ticket</Link></li>
                    <li><Link to="/customer/bookings" className={isActive('/customer/bookings') ? 'active' : ''}>My Bookings</Link></li>
                    <li><Link to="/customer/bills-payments" className={isActive('/customer/bills-payments') ? 'active' : ''}>Bills</Link></li>
                    <li><Link to="/customer/profile" className={isActive('/customer/profile') ? 'active' : ''}>Profile</Link></li>
                  </>
                )}

                {/* Employee/Admin Navigation */}
                {(user.us_usertype === 'admin' || user.us_usertype === 'employee' ||
                  user.us_roid === 'ADM' || user.us_roid === 'EMP') && (
                  <>
                    <li><Link to="/dashboard" className={isActive('/dashboard') ? 'active' : ''}>Dashboard</Link></li>
                    <li><Link to="/bookings" className={isActive('/bookings') ? 'active' : ''}>Bookings</Link></li>
                    <li><Link to="/payments" className={isActive('/payments') ? 'active' : ''}>Payments</Link></li>
                    <li><Link to="/billing" className={isActive('/billing') ? 'active' : ''}>Billing</Link></li>
                    <li><Link to="/reports" className={isActive('/reports') ? 'active' : ''}>Reports</Link></li>
                    <li><Link to="/admin/customers-list" className={isActive('/admin/customers-list') ? 'active' : ''}>Customers</Link></li>
                    <li><Link to="/admin/station-boys" className={isActive('/admin/station-boys') ? 'active' : ''}>Station Boys</Link></li>
                  </>
                )}

                {/* Admin Only Navigation */}
                {(user.us_usertype === 'admin' || user.us_roid === 'ADM') && (
                  <>
                    <li><Link to="/admin-dashboard" className={isActive('/admin-dashboard') ? 'active' : ''}>Admin Panel</Link></li>
                    <li>
                      <Link
                        to="/audit"
                        className={location.pathname.startsWith('/audit') ? 'active' : ''}
                        title="Forensic Audit Viewer — ERP Investigation Tool"
                        style={{ position: 'relative' }}
                      >
                        Audit
                      </Link>
                    </li>
                  </>
                )}


                {/* Common for all logged in users */}
                {user.us_roid !== 'CUS' && (
                  <li><Link to="/profile" className={isActive('/profile') ? 'active' : ''}>Profile</Link></li>
                )}

                {user && selectedFinancialYear && (
                  <li style={{ display: 'flex', alignItems: 'center', marginRight: '15px' }}>
                    <span style={{ marginRight: '5px', fontWeight: 'bold', fontSize: '11px', color: '#000' }}>Session:</span>
                    <select
                      value={selectedFinancialYear}
                      onChange={(e) => handleSwitchFY(e.target.value)}
                      className="form-control"
                      style={{ 
                        width: '90px', 
                        height: '22px', 
                        fontSize: '11px',
                        padding: '0 2px',
                        backgroundColor: '#fff',
                        border: '1px solid #000',
                        boxShadow: '1px 1px 0px #808080 inset',
                        color: '#000'
                      }}
                    >
                      {availableFinancialYears.map(fy => (
                        <option key={fy.fy_id} value={fy.fy_name}>{fy.fy_name}</option>
                      ))}
                    </select>
                  </li>
                )}

                <li>
                  <button onClick={handleLogout} className="btn btn-primary" style={{ marginLeft: '10px' }}>
                    Logout
                  </button>
                </li>
              </>
            )}
            {!user && (
              <>
                <li><Link to="/login" className={isActive('/login') ? 'active' : ''}>Login</Link></li>
                <li><Link to="/register" className={isActive('/register') ? 'active' : ''}>Register</Link></li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
};

export default Header;