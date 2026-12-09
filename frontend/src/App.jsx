import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { RealTimeProvider } from './contexts/RealTimeContext';
import { BookingProvider } from './contexts/BookingContext';
import { PaymentProvider } from './contexts/PaymentContext';
import { ReportProvider } from './contexts/ReportContext';
import { KeyboardNavigationProvider } from './contexts/KeyboardNavigationContext';
import './App.css';
import './styles/dashboard.css';
import './styles/vintage-theme.css';

// Import components
import Header from './components/Header';
import Footer from './components/Footer';
import DynamicAdminPanel from './components/DynamicAdminPanel';
import MessageDisplay from './components/MessageDisplay';
import AdminDashboard from './components/Dashboard/AdminDashboard';
import RoleBasedRoute from './components/RoleBasedRoute';
import ProtectedRoute from './components/ProtectedRoute';

// Import customer components
import CustomerHeader from './components/Customer/CustomerHeader';

// Import auth components

// Import employee components
import EmployeeDashboard from './components/Employee/EmployeeDashboard';

// Import customer components
import CustomerDashboard from './components/Customer/SimpleCustomerDashboard';
import BookingForm from './components/Customer/BookingForm';

// Import pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Bookings from './pages/Bookings';
import Payments from './pages/Payments';
import Profile from './pages/Profile';
import Reports from './pages/Reports';
import ReportCatalog from './pages/ReportCatalog';
import TravelPlans from './pages/TravelPlans';
import TravelPlanDetail from './pages/TravelPlanDetail';
import EditTravelPlan from './pages/EditTravelPlan';
import Billing from './pages/Billing';
import CancellationHistory from './pages/CancellationHistory';
import PrintBill from './pages/PrintBill';
import PrintBooking from './pages/PrintBooking';
import ServiceChargeManager from './pages/ServiceChargeManager';
import CustomerDetails from './pages/CustomerDetails';
import AuditTrail from './pages/AuditTrail';
import AuditRetentionConfig from './pages/AuditRetentionConfig';
import CustomerLedgerPage from './pages/CustomerLedgerPage';
import StationBoyList from './pages/admin/StationBoyList';
import StationBoyLedger from './pages/admin/StationBoyLedger';
import StationBoyReconciliation from './pages/admin/StationBoyReconciliation';

// Import customer pages
import MyBookings from './pages/MyBookings';
import BillsPayments from './pages/BillsPayments';
import CustomerProfile from './pages/CustomerProfile';
import CustomerBookingDetails from './pages/CustomerBookingDetails';

// Import customer components
import MasterPassengerList from './components/Customer/MasterPassengerList';
import MasterPassengerListML from './components/Customer/MasterPassengerListML';

function App() {
  const UnauthorizedPage = () => {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        textAlign: 'center',
        padding: '20px'
      }}>
        <div style={{
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '8px',
          padding: '30px',
          maxWidth: '500px',
          width: '100%'
        }}>
          <h1 style={{
            color: '#dc2626',
            fontSize: '2rem',
            marginBottom: '15px'
          }}>
            Access Denied
          </h1>
          <p style={{
            color: '#6b7280',
            fontSize: '16px',
            marginBottom: '20px'
          }}>
            You don't have permission to access this page.
          </p>
          <div style={{
            marginTop: '20px'
          }}>
            <Link
              to="/dashboard"
              style={{
                backgroundColor: '#3b82f6',
                color: 'white',
                padding: '10px 20px',
                borderRadius: '6px',
                textDecoration: 'none',
                marginRight: '10px',
                display: 'inline-block'
              }}
            >
              Go to Dashboard
            </Link>
            <Link
              to="/"
              style={{
                backgroundColor: '#6b7280',
                color: 'white',
                padding: '10px 20px',
                borderRadius: '6px',
                textDecoration: 'none',
                display: 'inline-block'
              }}
            >
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  };

  // Conditional Header component
  const ConditionalHeader = () => {
    try {
      const { user, loading } = useAuth();
      const location = useLocation();
      const isPrintRoute = location.pathname.startsWith('/print/');

      // Show nothing while loading to prevent flash of incorrect header
      if (loading || isPrintRoute) {
        return null;
      }

      // Show customer header only for customers, otherwise show regular header
      if (user && (user.us_roid === 'CUS')) {
        return <CustomerHeader />;
      }
      return <Header />;
    } catch (error) {
      // If context is not available, return null
      // This can happen during hot module replacement
      console.warn('Auth context not available, skipping header rendering');
      return null;
    }
  };

  const ConditionalFooter = () => {
    const location = useLocation();
    if (location.pathname.startsWith('/print/')) {
      return null;
    }

    return <Footer />;
  };

  return (
    <AuthProvider>
      <RealTimeProvider>
        <BookingProvider>
          <PaymentProvider>
            <ReportProvider>
              <KeyboardNavigationProvider>
                <Router future={{
                  v7_startTransition: true,
                  v7_relativeSplatPath: true
                }}>
                  <div className="App">
                    <MessageDisplay />
                    <ConditionalHeader />
                    <main>
                      <Routes>
                        <Route path="/" element={<Home />} />

                        {/* Authentication Routes */}
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route path="/reset-password" element={<ResetPassword />} />

                        {/* Legacy Routes - Protected */}
                        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                        <Route path="/bookings" element={<ProtectedRoute><Bookings /></ProtectedRoute>} />
                        <Route path="/payments" element={<ProtectedRoute><Payments /></ProtectedRoute>} />
                        <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
                        <Route path="/reports/catalog" element={<ProtectedRoute><ReportCatalog /></ProtectedRoute>} />
                        <Route path="/travel-plans" element={<ProtectedRoute><TravelPlans /></ProtectedRoute>} />
                        <Route path="/travel-plans/:id" element={<ProtectedRoute><TravelPlanDetail /></ProtectedRoute>} />
                        <Route path="/travel-plans/edit/:id" element={<ProtectedRoute><EditTravelPlan /></ProtectedRoute>} />
                        <Route path="/travel-plans/new" element={<ProtectedRoute><EditTravelPlan /></ProtectedRoute>} />
                        <Route path="/billing/cancellations" element={<ProtectedRoute><CancellationHistory /></ProtectedRoute>} />
                        <Route path="/billing" element={<ProtectedRoute><Billing /></ProtectedRoute>} />
                        <Route path="/print/bill/:billId" element={<ProtectedRoute><PrintBill /></ProtectedRoute>} />
                        <Route path="/print/booking/:bookingId" element={<ProtectedRoute><PrintBooking /></ProtectedRoute>} />
                        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

                        {/* Unauthorized Access Route */}
                        <Route path="/unauthorized" element={<UnauthorizedPage />} />

                        {/* Admin Routes — ADM only except station boys and customer list which also allow EMP */}
                        <Route path="/admin-dashboard" element={<RoleBasedRoute requiredRole="ADM"><DynamicAdminPanel /></RoleBasedRoute>} />
                        <Route path="/admin-panel" element={<Navigate to="/admin-dashboard" replace />} />
                        <Route path="/admin/service-charges" element={<RoleBasedRoute requiredRole="ADM"><ServiceChargeManager /></RoleBasedRoute>} />
                        <Route path="/admin/ledger" element={<RoleBasedRoute requiredRole="ADM"><CustomerLedgerPage /></RoleBasedRoute>} />
                        <Route path="/admin/station-boys" element={<RoleBasedRoute requiredRole={['ADM','EMP']}><StationBoyList /></RoleBasedRoute>} />
                        <Route path="/admin/station-boys/reconciliation" element={<RoleBasedRoute requiredRole={['ADM','EMP']}><StationBoyReconciliation /></RoleBasedRoute>} />
                        <Route path="/admin/station-boys/:id/ledger" element={<RoleBasedRoute requiredRole={['ADM','EMP']}><StationBoyLedger /></RoleBasedRoute>} />
                        <Route path="/admin/customers/:customerId" element={<RoleBasedRoute requiredRole={['ADM','EMP']}><CustomerDetails /></RoleBasedRoute>} />
                        <Route path="/admin/customers-list" element={<RoleBasedRoute requiredRole={['ADM','EMP']}><DynamicAdminPanel initialModule="customers" /></RoleBasedRoute>} />
                        <Route path="/admin/*" element={<RoleBasedRoute requiredRole="ADM"><DynamicAdminPanel /></RoleBasedRoute>} />

                        {/* Forensic Audit Module — ADM only */}
                        <Route path="/audit" element={<RoleBasedRoute requiredRole="ADM"><AuditTrail /></RoleBasedRoute>} />
                        <Route path="/audit/retention" element={<RoleBasedRoute requiredRole="ADM"><AuditRetentionConfig /></RoleBasedRoute>} />

                        {/* Employee Routes — all users with EMP role land here */}
                        <Route path="/employee/dashboard" element={<ProtectedRoute><EmployeeDashboard /></ProtectedRoute>} />
                        <Route path="/employee/*" element={<ProtectedRoute><EmployeeDashboard /></ProtectedRoute>} />

                        {/* Customer Portal Routes */}
                        <Route path="/customer/booking/new" element={<BookingForm />} />

                        {/* Customer Routes with Role-Based Access Control */}
                        <Route path="/customer/dashboard" element={<RoleBasedRoute requiredRole="CUS"><CustomerDashboard /></RoleBasedRoute>} />
                        <Route path="/customer/booking/new" element={<RoleBasedRoute requiredRole="CUS"><BookingForm /></RoleBasedRoute>} />
                        <Route path="/customer/bookings" element={<RoleBasedRoute requiredRole="CUS"><MyBookings /></RoleBasedRoute>} />
                        <Route path="/customer/bookings/:bookingId" element={<RoleBasedRoute requiredRole="CUS"><CustomerBookingDetails /></RoleBasedRoute>} />
                        <Route path="/customer/bills-payments" element={<RoleBasedRoute requiredRole="CUS"><BillsPayments /></RoleBasedRoute>} />
                        <Route path="/customer/master-passengers" element={<RoleBasedRoute requiredRole="CUS"><MasterPassengerList /></RoleBasedRoute>} />
                        <Route path="/customer/master-list" element={<RoleBasedRoute requiredRole="CUS"><MasterPassengerListML /></RoleBasedRoute>} />
                        <Route path="/customer/profile" element={<RoleBasedRoute requiredRole="CUS"><CustomerProfile /></RoleBasedRoute>} />

                        {/* Catch-all route for 404 handling - MUST be LAST */}
                        <Route path="*" element={
                          <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            minHeight: '60vh',
                            textAlign: 'center',
                            padding: '20px'
                          }}>
                            <div style={{
                              backgroundColor: '#fef2f2',
                              border: '1px solid #fecaca',
                              borderRadius: '8px',
                              padding: '30px',
                              maxWidth: '500px',
                              width: '100%'
                            }}>
                              <h1 style={{
                                color: '#dc2626',
                                fontSize: '2rem',
                                marginBottom: '15px'
                              }}>
                                Page Not Found
                              </h1>
                              <p style={{
                                color: '#6b7280',
                                fontSize: '16px',
                                marginBottom: '20px'
                              }}>
                                The page you're looking for doesn't exist.
                              </p>
                              <div style={{
                                marginTop: '20px'
                              }}>
                                <Link
                                  to="/dashboard"
                                  style={{
                                    backgroundColor: '#3b82f6',
                                    color: 'white',
                                    padding: '10px 20px',
                                    borderRadius: '6px',
                                    textDecoration: 'none',
                                    marginRight: '10px',
                                    display: 'inline-block'
                                  }}
                                >
                                  Go to Dashboard
                                </Link>
                                <Link
                                  to="/"
                                  style={{
                                    backgroundColor: '#6b7280',
                                    color: 'white',
                                    padding: '10px 20px',
                                    borderRadius: '6px',
                                    textDecoration: 'none',
                                    display: 'inline-block'
                                  }}
                                >
                                  Go Home
                                </Link>
                              </div>
                            </div>
                          </div>
                        } />
                      </Routes>
                    </main>
                    <ConditionalFooter />
                  </div>
                </Router>
              </KeyboardNavigationProvider>
            </ReportProvider>
          </PaymentProvider>
        </BookingProvider>
      </RealTimeProvider>
    </AuthProvider>
  );
}

export default App;
