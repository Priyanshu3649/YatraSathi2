// API service for making HTTP requests to the backend
// Use relative /api path so requests go through Vite's proxy to the backend
const API_BASE_URL =
  import.meta.env.VITE_API_URL || '/api';
// Create headers for requests
const getHeaders = (includeAuth = false) => {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (includeAuth) {
    const token = localStorage.getItem('token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const financialYear = localStorage.getItem('financialYear');
  if (financialYear) {
    headers['X-Financial-Year'] = financialYear;
  }

  return headers;
};

// Helper function to get user role from localStorage
const getUserRole = () => {
  try {
    // Try to get user data from localStorage (set by AuthContext)
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      if (user.us_usertype === 'admin' || user.usertype === 'admin') return 'ADM';
      if (user.us_usertype === 'employee' || user.usertype === 'employee') return 'EMP';
      return user.us_roid || user.role || 'CUS';
    }

    // Fallback: try to decode token (though it may not have role info)
    const token = localStorage.getItem('token');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.role) return payload.role;
      if (payload.us_roid) return payload.us_roid;
      if (payload.id) {
        if (payload.id.startsWith('CUS')) return 'CUS';
        if (payload.id.startsWith('EMP')) return 'EMP';
        return 'ADM'; // Default non-customer fallback to 'ADM'
      }
    }
  } catch (e) {
    console.warn('Could not determine user role:', e);
  }
  return 'CUS'; // Default to customer
};

// Authentication API calls
export const authAPI = {
  // Login user
  login: async (email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Login failed');
    }

    return data;
  },

  // Employee Login
  employeeLogin: async (email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/employee-login`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || 'Login failed');
    }

    return data;
  },

  // Register user
  register: async (userData) => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(userData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Registration failed');
    }

    return data;
  },

  // Get user profile
  getProfile: async () => {
    const response = await fetch(`${API_BASE_URL}/profile`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    let data;
    try {
      data = await response.json();
    } catch {
      data = { message: 'Invalid response from server' };
    }

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get profile');
    }

    return data;
  },

  // Logout user
  logout: async () => {
    const sessionId = localStorage.getItem('sessionId');
    // Only send sessionId if it exists, backend will handle TVL users appropriately
    const requestBody = sessionId ? { sessionId } : {};

    const response = await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Logout failed');
    }

    return data;
  },

  // Update user profile
  updateProfile: async (profileData) => {
    const response = await fetch(`${API_BASE_URL}/profile`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify(profileData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to update profile');
    }

    return data;
  },

  // Upload profile image
  uploadProfileImage: async (imageFile) => {
    const formData = new FormData();
    formData.append('image', imageFile);

    const token = localStorage.getItem('token');

    const response = await fetch(`${API_BASE_URL}/profile/upload-image`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to upload image');
    }

    return data;
  },

  // Customer Login
  customerLogin: async (email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Login failed');
    }

    return data;
  },

  // Request password reset
  requestPasswordReset: async (email) => {
    const response = await fetch(`${API_BASE_URL}/auth/request-password-reset`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to request password reset');
    }

    return data;
  },

  // Reset password with token
  resetPassword: async (token, newPassword) => {
    const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ token, newPassword })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to reset password');
    }

    return data;
  },

  // Verify email
  verifyEmail: async (token) => {
    const response = await fetch(`${API_BASE_URL}/auth/verify-email/${token}`, {
      method: 'GET',
      headers: getHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to verify email');
    }

    return data;
  }
};

// Dashboard API calls
export const dashboardAPI = {
  // Get admin dashboard stats
  getAdminStats: async () => {
    const response = await fetch(`${API_BASE_URL}/dashboard/admin`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get admin stats');
    }

    return data;
  },

  // Role-specific dashboards
  getAgentDashboard: async () => {
    const response = await fetch(`${API_BASE_URL}/employee/agent/dashboard`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get dashboard');
    return data;
  },

  getAccountsDashboard: async () => {
    const response = await fetch(`${API_BASE_URL}/employee/accounts/dashboard`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get dashboard');
    return data;
  },

  getHRDashboard: async () => {
    const response = await fetch(`${API_BASE_URL}/employee/hr/dashboard`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get dashboard');
    return data;
  },

  getCallCenterDashboard: async () => {
    const response = await fetch(`${API_BASE_URL}/employee/callcenter/dashboard`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get dashboard');
    return data;
  },

  getMarketingDashboard: async () => {
    const response = await fetch(`${API_BASE_URL}/employee/marketing/dashboard`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get dashboard');
    return data;
  },

  getManagementDashboard: async () => {
    const response = await fetch(`${API_BASE_URL}/employee/management/dashboard`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get dashboard');
    return data;
  },

  // Get employee dashboard stats
  getEmployeeStats: async () => {
    const response = await fetch(`${API_BASE_URL}/dashboard/employee`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get employee stats');
    }

    return data;
  },

  // Get customer dashboard stats
  getCustomerStats: async () => {
    const response = await fetch(`${API_BASE_URL}/dashboard/customer`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customer stats');
    }

    return data;
  }
};

// Booking API calls
export const bookingAPI = {
  // Create a new booking
  createBooking: async (bookingData) => {
    const response = await fetch(`${API_BASE_URL}/bookings`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(bookingData)
    });

    const data = await response.json();

    if (!response.ok) {
      const errorMessage = data.message || (data.error && data.error.message) || 'Failed to create booking';
      throw new Error(errorMessage);
    }

    return data;
  },

  // Get all bookings for current user
  getMyBookings: async (params = {}) => {
    const userStr = localStorage.getItem('user');
    let isCustomer = false;
    try {
      const u = JSON.parse(userStr || '{}');
      if (u.us_usertype === 'customer' || u.us_roid === 'CUS' || u.userType === 'customer') {
        isCustomer = true;
      }
    } catch (_) {}

    const queryParams = new URLSearchParams(params).toString();
    const baseUrl = isCustomer ? `${API_BASE_URL}/customer/bookings` : `${API_BASE_URL}/bookings/my-bookings`;
    const url = queryParams ? `${baseUrl}?${queryParams}` : baseUrl;
    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get bookings');
    }

    return data;
  },

  // Alias for backward compatibility
  getBookings: async (params = {}) => {
    return bookingAPI.getAllBookings(params);
  },

  // Get all bookings (admin and employees) - accepts user role to avoid localStorage inconsistencies
  getAllBookings: async (params = {}) => {
    const userRole = getUserRole();

    // Use employee-specific endpoint for employee roles
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const queryParams = new URLSearchParams(params).toString();
    const baseUrl = isEmployee
      ? `${API_BASE_URL}/employee/bookings`
      : `${API_BASE_URL}/bookings`;
    const url = queryParams ? `${baseUrl}?${queryParams}` : baseUrl;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get all bookings');
    }

    return data;
  },

  // Get booking by ID
  getBookingById: async (id) => {
    const userStr = localStorage.getItem('user');
    let isCustomer = false;
    try {
      const u = JSON.parse(userStr || '{}');
      if (u.us_usertype === 'customer' || u.us_roid === 'CUS' || u.userType === 'customer') {
        isCustomer = true;
      }
    } catch (_) {}

    const primaryUrl = isCustomer ? `${API_BASE_URL}/customer/bookings/${id}` : `${API_BASE_URL}/bookings/${id}`;
    let response = await fetch(primaryUrl, {
      method: 'GET',
      headers: getHeaders(true)
    });

    if (!response.ok && isCustomer) {
      // Fallback to general bookings endpoint if customer endpoint returned 404
      response = await fetch(`${API_BASE_URL}/bookings/${id}`, {
        method: 'GET',
        headers: getHeaders(true)
      });
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || data.error?.message || 'Failed to get booking');
    }

    return data;
  },

  // Update booking
  updateBooking: async (id, bookingData) => {
    const response = await fetch(`${API_BASE_URL}/bookings/${id}`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify(bookingData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to update booking');
    }

    return data;
  },

  // Update booking status
  updateBookingStatus: async (id, status) => {
    const response = await fetch(`${API_BASE_URL}/bookings/${id}/status`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify({ status })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to update booking status');
    }

    return data;
  },

  // Cancel booking
  cancelBooking: async (id) => {
    const response = await fetch(`${API_BASE_URL}/bookings/${id}/cancel`, {
      method: 'POST',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to cancel booking');
    }

    return data;
  },

  // Delete booking
  deleteBooking: async (id) => {
    const response = await fetch(`${API_BASE_URL}/bookings/${id}`, {
      method: 'DELETE',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to delete booking');
    }

    return data;
  },

  // Assign booking to employee
  assignBooking: async (bookingId, employeeId) => {
    const response = await fetch(`${API_BASE_URL}/bookings/assign`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ bookingId, employeeId })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to assign booking');
    }

    return data;
  },

  // Get bookings by status
  getBookingsByStatus: async (status) => {
    const response = await fetch(`${API_BASE_URL}/bookings/status/${status}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get bookings by status');
    }

    return data;
  },

  // Search bookings
  searchBookings: async (searchParams) => {
    const queryParams = new URLSearchParams(searchParams).toString();
    const response = await fetch(`${API_BASE_URL}/bookings/search?${queryParams}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to search bookings');
    }

    return data;
  },

  // Get passengers for a specific booking

  getLatestPassengers: async () => {
    const response = await fetch(`${API_BASE_URL}/bookings/latest-passengers`, {
      headers: getHeaders(true)
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch latest passengers');
    }
    
    return data;
  },
  getBookingPassengers: async (bookingId) => {
    // Determine user role to use correct endpoint
    let userRole = 'CUS'; // default to customer
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        userRole = user.us_roid || user.role || 'CUS';
      }
    } catch (e) {
      console.warn('Could not determine user role for passenger endpoint');
    }

    // Use appropriate endpoint based on user role
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const url = isEmployee
      ? `${API_BASE_URL}/employee/bookings/${bookingId}/passengers`  // Employee/Admin route
      : `${API_BASE_URL}/customer/bookings/${bookingId}/passengers`; // Customer route

    console.log(`Fetching passengers for booking ${bookingId} using ${isEmployee ? 'employee' : 'customer'} endpoint: ${url}`);

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get booking passengers');
    }

    console.log('Passenger data received:', data);
    return data;
  }
};

// Payment API calls
export const paymentAPI = {
  // Create a new payment
  createPayment: async (paymentData) => {
    const isFormData = paymentData instanceof FormData;
    const headers = getHeaders(true);
    if (isFormData) {
      delete headers['Content-Type'];
    }

    const fetchOptions = {
      method: 'POST',
      headers,
      body: isFormData ? paymentData : JSON.stringify({
        py_entry_type: paymentData.py_entry_type,
        py_customer_name: paymentData.py_customer_name,
        py_customer_phone: paymentData.py_customer_phone,
        py_amount: paymentData.py_amount,
        py_ref_number: paymentData.py_ref_number,
        py_bank_account: paymentData.py_bank_account,
        py_narration: paymentData.py_narration
      })
    };
    const response = await fetch(`${API_BASE_URL}/payments`, fetchOptions);

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to create payment');
    return data;
  },

  // Get all payments
  getAllPayments: async (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const url = queryParams ? `${API_BASE_URL}/payments?${queryParams}` : `${API_BASE_URL}/payments`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get payments');
    return data;
  },

  // Get all voucher payments specifically (bypasses employee booking payment routing)
  getAllVoucherPayments: async (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const url = queryParams ? `${API_BASE_URL}/payments?${queryParams}` : `${API_BASE_URL}/payments`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get payments');
    return data;
  },

  // Get all payments for current user (kept for backward compatibility if used elsewhere)
  getMyPayments: async () => {
    const response = await fetch(`${API_BASE_URL}/payments/my-payments`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get payments');
    return data;
  },

  // Get payments by booking ID
  getPaymentsByBookingId: async (bookingId) => {
    const response = await fetch(`${API_BASE_URL}/payments/booking/${bookingId}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get payments for booking');
    }

    return data;
  },

  // Get all payments (admin and employees)
  getAllPayments: async (params = {}) => {
    // Always use /api/payments for Payment Vouchers (pyXpayment table)
    // Employee-specific filtering is handled on the backend via auth/permissions
    const queryParams = new URLSearchParams(params).toString();
    const url = queryParams 
      ? `${API_BASE_URL}/payments?${queryParams}` 
      : `${API_BASE_URL}/payments`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get all payments');
    }

    return data;
  },

  // Get payment by ID
  getPaymentById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/payments/${id}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get payment');
    }

    return data;
  },

  // Get customer payments
  getCustomerPayments: async (customerId) => {
    const response = await fetch(`${API_BASE_URL}/payments/customer/${customerId}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customer payments');
    }

    return data;
  },

  // Get payment allocations
  getPaymentAllocations: async (paymentId) => {
    const response = await fetch(`${API_BASE_URL}/payments/${paymentId}/allocations`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get payment allocations');
    }

    return data;
  },

  // Allocate payment to PNRs
  allocatePayment: async (paymentId, allocationData) => {
    const response = await fetch(`${API_BASE_URL}/payments/${paymentId}/allocate`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(allocationData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to allocate payment');
    }

    return data;
  },

  // Get PNR payment history
  getPNRPayments: async (pnrNumber) => {
    const response = await fetch(`${API_BASE_URL}/payments/pnr/${pnrNumber}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get PNR payment history');
    }

    return data;
  },

  // Get customer pending PNRs
  getCustomerPendingPNRs: async (customerId) => {
    const response = await fetch(`${API_BASE_URL}/payments/customer/${customerId}/pending-pnrs`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customer pending PNRs');
    }

    return data;
  },

  // Get customer advance balance
  getCustomerAdvance: async (customerId, fyear = null) => {
    const params = fyear ? `?fyear=${fyear}` : '';
    const response = await fetch(`${API_BASE_URL}/payments/customer/${customerId}/advance${params}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customer advance');
    }

    return data;
  },

  // Update payment
  updatePayment: async (id, paymentData) => {
    const isFormData = paymentData instanceof FormData;
    const headers = getHeaders(true);
    if (isFormData) {
      delete headers['Content-Type'];
    }

    const fetchOptions = {
      method: 'PUT',
      headers,
      body: isFormData ? paymentData : JSON.stringify(paymentData)
    };
    const response = await fetch(`${API_BASE_URL}/payments/${id}`, fetchOptions);

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to update payment');
    }

    return data;
  },

  // Process refund (updated to match new backend API)
  refundPayment: async (paymentId, refundData) => {
    const response = await fetch(`${API_BASE_URL}/payments/${paymentId}/refund`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({
        refundAmount: refundData.refundAmount,
        pnrNumber: refundData.pnrNumber,
        remarks: refundData.remarks || null
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to process refund');
    }

    return data;
  },

  // Delete payment
  deletePayment: async (id) => {
    const response = await fetch(`${API_BASE_URL}/payments/${id}`, {
      method: 'DELETE',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to delete payment');
    }

    return data;
  },

  // Get payment history for a specific payment (using allocations as history)
  getPaymentHistory: async (paymentId) => {
    // Using the existing allocations endpoint as payment history
    return await paymentAPI.getPaymentAllocations(paymentId);
  },

  // Search customers for dropdown
  searchCustomers: async (searchTerm) => {
    const userRole = getUserRole();

    // Use employee-specific endpoint for non-customer roles
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const url = isEmployee
      ? `${API_BASE_URL}/employee/customers/search?q=${encodeURIComponent(searchTerm)}`
      : `${API_BASE_URL}/customer/search?q=${encodeURIComponent(searchTerm)}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to search customers');
    }

    return data;
  },

  // Get customer by ID
  getCustomerById: async (customerId) => {
    const userRole = getUserRole();

    // Use employee-specific endpoint for non-customer roles
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const url = isEmployee
      ? `${API_BASE_URL}/employee/customers/${customerId}`
      : `${API_BASE_URL}/customer/${customerId}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customer by ID');
    }

    return data;
  },

  // Quick-create a customer record (for employees/admin) from booking module
  quickCreateCustomer: async ({ name, phone }) => {
    const response = await fetch(`${API_BASE_URL}/employee/customers/quick-create`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ name: name?.trim(), phone: phone?.trim() || '' })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to create customer');
    }

    return data;
  }
};

// Report API calls
export const reportAPI = {
  // Get booking report
  getBookingReport: async (filters = {}) => {
    const queryParams = new URLSearchParams(filters).toString();
    const url = queryParams
      ? `${API_BASE_URL}/reports/bookings?${queryParams}`
      : `${API_BASE_URL}/reports/bookings`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get booking report');
    }

    return data;
  },

  // Get employee performance report
  getEmployeePerformanceReport: async () => {
    const response = await fetch(`${API_BASE_URL}/reports/employee-performance`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get employee performance report');
    }

    return data;
  },

  // Get financial report
  getFinancialReport: async (filters = {}) => {
    const queryParams = new URLSearchParams(filters).toString();
    const url = queryParams
      ? `${API_BASE_URL}/reports/financial?${queryParams}`
      : `${API_BASE_URL}/reports/financial`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get financial report');
    }

    return data;
  },

  // Get corporate customer report
  getCorporateCustomerReport: async () => {
    const response = await fetch(`${API_BASE_URL}/reports/corporate-customers`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get corporate customer report');
    }

    return data;
  },

  // Get customer analytics report
  getCustomerAnalyticsReport: async (filters = {}) => {
    const queryParams = new URLSearchParams(filters).toString();
    const url = queryParams
      ? `${API_BASE_URL}/reports/customer-analytics?${queryParams}`
      : `${API_BASE_URL}/reports/customer-analytics`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customer analytics report');
    }

    return data;
  },

  // ── Report Catalog API ──────────────────────────────────
  getCatalog: async () => {
    const response = await fetch(`${API_BASE_URL}/reports/catalog`, {
      method: 'GET', headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to load report catalog');
    return data;
  },

  runCatalogReport: async (reportId, params = {}) => {
    const queryParams = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null))
    ).toString();
    const url = `${API_BASE_URL}/reports/catalog/${reportId}${queryParams ? '?' + queryParams : ''}`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to run report');
    return data;
  },

  exportCatalogReport: async (reportId, format, params = {}) => {
    const queryParams = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null))
    ).toString();
    const url = `${API_BASE_URL}/reports/catalog/${reportId}/export?format=${format}${queryParams ? '&' + queryParams : ''}`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(true) });
    if (!response.ok) {
      const errData = await response.json().catch(() => ({ message: 'Export failed' }));
      throw new Error(errData.message || 'Export failed');
    }
    const blob = await response.blob();
    const contentDisposition = response.headers.get('Content-Disposition');
    const fileName = contentDisposition?.split('filename=')[1] || `${reportId}.${format === 'EXCEL' ? 'xlsx' : 'pdf'}`;
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(downloadUrl);
  }
};

// Employee API calls
export const employeeAPI = {
  // Get all employees (admin only)
  getAllEmployees: async (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const url = queryParams ? `${API_BASE_URL}/employees?${queryParams}` : `${API_BASE_URL}/employees`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get employees');
    }

    return data;
  },

  // Get employee by ID (admin only)
  getEmployeeById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/employees/${id}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get employee');
    }

    return data;
  },

  // Create employee (admin only) - handles both regular data and file uploads
  createEmployee: async (employeeData) => {
    // Send as JSON — the backend route uses express.json() not multer,
    // so multipart/form-data would result in an empty req.body.
    // Photo uploads (if any) should be handled via a separate endpoint.
    const { photo, ...jsonData } = employeeData; // strip the File object if present

    const response = await fetch(`${API_BASE_URL}/employees`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(jsonData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to create employee');
    }

    return data;
  },

  // Update employee (admin only) - handles both regular data and file uploads
  updateEmployee: async (id, employeeData) => {
    const formData = new FormData();

    // Append all fields to FormData for multipart upload
    Object.keys(employeeData).forEach(key => {
      if (employeeData[key] !== null && employeeData[key] !== undefined) {
        formData.append(key, employeeData[key]);
      }
    });

    const response = await fetch(`${API_BASE_URL}/employees/${id}`, {
      method: 'PUT',
      headers: {
        // Don't set Content-Type header - let browser set it with boundary
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to update employee');
    }

    return data;
  },

  // Delete employee (admin only)
  deleteEmployee: async (id) => {
    const response = await fetch(`${API_BASE_URL}/employees/${id}`, {
      method: 'DELETE',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to delete employee');
    }

    return data;
  },

  // Change employee password
  changeEmployeePassword: async (id, passwordData) => {
    const response = await fetch(`${API_BASE_URL}/employees/${id}/password`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify(passwordData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to change password');
    }

    return data;
  }
};

// Billing API calls
export const billingAPI = {
  // Create a new bill
  createBill: async (billData) => {
    const response = await fetch(`${API_BASE_URL}/billing`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(billData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to create bill');
    }

    return data;
  },

  // Split a bill
  splitBill: async (id, splits) => {
    const response = await fetch(`${API_BASE_URL}/billing/${id}/split`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ splits })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to split bill');
    return data;
  },
  // Merge bills
  mergeBills: async (billIds) => {
    const response = await fetch(`${API_BASE_URL}/billing/merge`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ billIds })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to merge bills');
    return data;
  },
  // Generate a combined PDF for selected bills (READ-ONLY — no DB changes)
  mergeBillsPDF: async (billIds) => {
    const response = await fetch(`${API_BASE_URL}/billing/merge-pdf`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ billIds })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to generate merged PDF');
    }

    // Return as blob for download/print
    return response.blob();
  },


  fetchBookingForBilling: async (id) => {
    const response = await fetch(`${API_BASE_URL}/billing/fetch-booking/${id}`, {
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to fetch booking');
    return data.data;
  },

  // Get all bills for current user
  getMyBills: async (params = {}) => {
    const userRole = getUserRole();

    // Use employee-specific endpoint for employee roles
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const baseUrl = isEmployee
      ? `${API_BASE_URL}/employee/billing`
      : `${API_BASE_URL}/billing/my-bills`;

    const queryParams = new URLSearchParams(params).toString();
    const url = queryParams ? `${baseUrl}?${queryParams}` : baseUrl;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get bills');
    }

    return data;
  },

  // Get all bills (admin and employees)
  getAllBills: async (params = {}) => {
    const userRole = getUserRole();

    // Use employee-specific endpoint for employee roles
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const queryParams = new URLSearchParams(params).toString();
    const baseUrl = isEmployee
      ? `${API_BASE_URL}/employee/billing`
      : `${API_BASE_URL}/billing`;
    const url = queryParams ? `${baseUrl}?${queryParams}` : baseUrl;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get all bills');
    }

    return data;
  },

  // Get bill by ID
  getBillById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/billing/${id}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get bill');
    }

    return data;
  },

  getPrintableBill: async (billId) => {
    const userRole = getUserRole();
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const basePath = isEmployee ? `${API_BASE_URL}/employee/billing` : `${API_BASE_URL}/billing`;
    const response = await fetch(`${basePath}/print/${encodeURIComponent(billId)}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      const msg = data.message || data.error?.message || 'Failed to get printable bill';
      throw new Error(msg);
    }

    return data;
  },

  // Download bill as PDF (PDFKit server-side, triggers browser download)
  downloadBillPDF: async (billId, billNumber) => {
    const userRole = getUserRole();
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const basePath = isEmployee ? `${API_BASE_URL}/employee/billing` : `${API_BASE_URL}/billing`;

    const response = await fetch(`${basePath}/download/${encodeURIComponent(billId)}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || 'Failed to download PDF');
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${billNumber || `BILL-${billId}`}.pdf`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); document.body.removeChild(a); }, 300);
  },

  // Update bill
  updateBill: async (id, billData) => {
    const response = await fetch(`${API_BASE_URL}/billing/${id}`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify(billData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to update bill');
    }

    return data;
  },

  // Finalize bill
  finalizeBill: async (id) => {
    const response = await fetch(`${API_BASE_URL}/billing/${id}/finalize`, {
      method: 'PUT',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to finalize bill');
    }

    return data;
  },

  // Delete bill
  deleteBill: async (id) => {
    const response = await fetch(`${API_BASE_URL}/billing/${id}`, {
      method: 'DELETE',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to delete bill');
    }

    return data;
  },

  // Cancel bill
  cancelBill: async (id, cancellationData) => {
    const userRole = getUserRole();
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const basePath = isEmployee ? `${API_BASE_URL}/employee/billing` : `${API_BASE_URL}/billing`;
    const response = await fetch(`${basePath}/${id}/cancel`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(cancellationData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.message || 'Failed to cancel bill');
    }

    return data;
  },

  getCancellationHistory: async (params = {}) => {
    const userRole = getUserRole();
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const basePath = isEmployee ? `${API_BASE_URL}/employee/billing` : `${API_BASE_URL}/billing`;
    const query = new URLSearchParams(params).toString();
    const url = query ? `${basePath}/cancellations/history?${query}` : `${basePath}/cancellations/history`;
    const response = await fetch(url, { headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to load cancellation history');
    }
    return data;
  },

  // Export bill as PDF
  exportBill: async (id) => {
    const response = await fetch(`${API_BASE_URL}/billing/${id}/export`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to export bill');
    }

    return response.blob();
  },

  // Get customer ledger
  getCustomerLedger: async (customerId) => {
    const response = await fetch(`${API_BASE_URL}/billing/customer/${customerId}/ledger`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customer ledger');
    }

    return data;
  },

  // Get customer balance
  getCustomerBalance: async (customerId) => {
    const response = await fetch(`${API_BASE_URL}/billing/customer/${customerId}/balance`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customer balance');
    }

    return data;
  },

  // Search bills
  searchBills: async (searchParams) => {
    const queryParams = new URLSearchParams(searchParams).toString();
    const response = await fetch(`${API_BASE_URL}/billing/search?${queryParams}`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to search bills');
    }

    return data;
  },

  // Get bill by booking ID
  getBillByBookingId: async (bookingId) => {
    const userRole = getUserRole();

    // Use employee-specific endpoint for employee roles
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const url = isEmployee
      ? `${API_BASE_URL}/employee/billing/booking/${bookingId}`
      : `${API_BASE_URL}/billing/booking/${bookingId}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get bill by booking ID');
    }

    return data;
  }
};


// Customer API calls
export const customerAPI = {
  // Search customers (accessible to admin and employees)
  searchCustomers: async (searchTerm) => {
    const userRole = getUserRole();

    // Use employee-specific endpoint for non-customer roles
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const url = isEmployee
      ? `${API_BASE_URL}/employee/customers/search?q=${encodeURIComponent(searchTerm)}`
      : `${API_BASE_URL}/customer/search?q=${encodeURIComponent(searchTerm)}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to search customers');
    }

    return data;
  },

  // MANDATORY: Find customer by phone number (for booking auto-fetch)
  findByPhone: async (phoneNumber) => {
    const userRole = getUserRole();

    // Use employee-specific endpoint for non-customer roles
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const url = isEmployee
      ? `${API_BASE_URL}/employee/customers/phone/${encodeURIComponent(phoneNumber)}`
      : `${API_BASE_URL}/customer/phone/${encodeURIComponent(phoneNumber)}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      // Return not found instead of throwing error for graceful handling
      if (response.status === 404) {
        return { success: false, data: null, message: 'Customer not found' };
      }
      throw new Error(data.message || 'Failed to lookup customer by phone');
    }

    return data;
  },

  // Get customer by ID
  getCustomerById: async (customerId) => {
    const userRole = getUserRole();

    // Use employee-specific endpoint for non-customer roles
    const isEmployee = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'].includes(userRole);
    const url = isEmployee
      ? `${API_BASE_URL}/employee/customers/${customerId}`
      : `${API_BASE_URL}/customer/${customerId}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customer by ID');
    }

    return data;
  },

  // Create new customer (admin only)
  createCustomer: async (customerData) => {
    const response = await fetch(`${API_BASE_URL}/customer`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(customerData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to create customer');
    }

    return data;
  },

  // Get customer details
  getCustomerDetails: async (customerId) => {
    const response = await fetch(`${API_BASE_URL}/customer/${customerId}/details`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customer details');
    }

    return data;
  },

  // Get customer ledger
  getCustomerLedger: async (customerId) => {
    const response = await fetch(`${API_BASE_URL}/customer/${customerId}/ledger`, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customer ledger');
    }

    return data;
  },

  // Get all customers (admin only)
  getAllCustomers: async (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const url = queryParams ? `${API_BASE_URL}/customers?${queryParams}` : `${API_BASE_URL}/customers`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get customers');
    }

    return data;
  }
};

// Receipt API calls
export const receiptAPI = {
  getAllReceipts: async (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const url = queryParams ? `${API_BASE_URL}/receipts?${queryParams}` : `${API_BASE_URL}/receipts`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get receipts');
    return data;
  },
  getReceiptById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/receipts/${id}`, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get receipt');
    return data;
  },
  createReceipt: async (receiptData) => {
    const isFormData = receiptData instanceof FormData;
    const headers = getHeaders(true);
    if (isFormData) {
      delete headers['Content-Type'];
    }

    const fetchOptions = {
      method: 'POST',
      headers,
      body: isFormData ? receiptData : JSON.stringify(receiptData)
    };
    const response = await fetch(`${API_BASE_URL}/receipts`, fetchOptions);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to create receipt');
    return data;
  },
  updateReceipt: async (id, receiptData) => {
    const isFormData = receiptData instanceof FormData;
    const headers = getHeaders(true);
    if (isFormData) {
      delete headers['Content-Type'];
    }

    const fetchOptions = {
      method: 'PUT',
      headers,
      body: isFormData ? receiptData : JSON.stringify(receiptData)
    };
    const response = await fetch(`${API_BASE_URL}/receipts/${id}`, fetchOptions);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to update receipt');
    return data;
  },
  deleteReceipt: async (id) => {
    const response = await fetch(`${API_BASE_URL}/receipts/${id}`, { method: 'DELETE', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to delete receipt');
    return data;
  }
};

// Contra API calls
export const contraAPI = {
  getAllContras: async (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const url = queryParams ? `${API_BASE_URL}/contra?${queryParams}` : `${API_BASE_URL}/contra`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get contra entries');
    return data;
  },
  getContraById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/contra/${id}`, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get contra entry');
    return data;
  },
  createContra: async (contraData) => {
    const isFormData = contraData instanceof FormData;
    const headers = getHeaders(true);
    if (isFormData) {
      delete headers['Content-Type'];
    }

    const fetchOptions = {
      method: 'POST',
      headers,
      body: isFormData ? contraData : JSON.stringify(contraData)
    };
    const response = await fetch(`${API_BASE_URL}/contra`, fetchOptions);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to create contra entry');
    return data;
  },
  updateContra: async (id, contraData) => {
    const isFormData = contraData instanceof FormData;
    const headers = getHeaders(true);
    if (isFormData) {
      delete headers['Content-Type'];
    }

    const fetchOptions = {
      method: 'PUT',
      headers,
      body: isFormData ? contraData : JSON.stringify(contraData)
    };
    const response = await fetch(`${API_BASE_URL}/contra/${id}`, fetchOptions);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to update contra entry');
    return data;
  },
  deleteContra: async (id) => {
    const response = await fetch(`${API_BASE_URL}/contra/${id}`, { method: 'DELETE', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to delete contra entry');
    return data;
  }
};

// Journal API calls
export const journalAPI = {
  getAllJournals: async (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const url = queryParams ? `${API_BASE_URL}/journal?${queryParams}` : `${API_BASE_URL}/journal`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get journal entries');
    return data;
  },
  getJournalById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/journal/${id}`, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get journal entry');
    return data;
  },
  createJournal: async (journalData) => {
    const isFormData = journalData instanceof FormData;
    const headers = getHeaders(true);
    if (isFormData) {
      delete headers['Content-Type'];
    }

    const fetchOptions = {
      method: 'POST',
      headers,
      body: isFormData ? journalData : JSON.stringify(journalData)
    };
    const response = await fetch(`${API_BASE_URL}/journal`, fetchOptions);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to create journal entry');
    return data;
  },
  updateJournal: async (id, journalData) => {
    const isFormData = journalData instanceof FormData;
    const headers = getHeaders(true);
    if (isFormData) {
      delete headers['Content-Type'];
    }

    const fetchOptions = {
      method: 'PUT',
      headers,
      body: isFormData ? journalData : JSON.stringify(journalData)
    };
    const response = await fetch(`${API_BASE_URL}/journal/${id}`, fetchOptions);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to update journal entry');
    return data;
  },
  deleteJournal: async (id) => {
    const response = await fetch(`${API_BASE_URL}/journal/${id}`, { method: 'DELETE', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to delete journal entry');
    return data;
  }
};

// Master Passenger API calls
export const masterPassengerAPI = {
  // Functions for cmpXmasterpassenger table

  // Get all master passengers for current customer
  getMasterPassengers: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/customer/master-passengers`, {
        method: 'GET',
        headers: getHeaders(true)
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle different error statuses
        if (response.status === 401) {
          // Unauthorized - likely token issue
          throw new Error(data.message || 'Authentication required. Please log in again.');
        } else if (response.status === 403) {
          // Forbidden - access denied
          throw new Error(data.message || 'Access forbidden. Insufficient permissions.');
        } else if (response.status === 404) {
          // Not found - likely endpoint doesn't exist
          throw new Error(data.message || 'Master passengers endpoint not found. Please contact support.');
        } else {
          // Other error
          throw new Error(data.message || `Failed to get master passengers (${response.status}). Please try again.`);
        }
      }

      return data;
    } catch (error) {
      // Handle network errors or other exceptions
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error: Unable to connect to the server. Please check your connection and try again.');
      }
      throw error;
    }
  },

  // Create a new master passenger
  createMasterPassenger: async (passengerData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/customer/master-passengers`, {
        method: 'POST',
        headers: getHeaders(true),
        body: JSON.stringify(passengerData)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(data.message || 'Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error(data.message || 'Access forbidden. Insufficient permissions.');
        } else if (response.status === 400) {
          throw new Error(data.message || 'Invalid data provided. Please check your inputs.');
        } else {
          throw new Error(data.message || `Failed to create master passenger (${response.status}). Please try again.`);
        }
      }

      return data;
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error: Unable to connect to the server. Please check your connection and try again.');
      }
      throw error;
    }
  },

  // Get master passenger by ID
  getMasterPassengerById: async (passengerId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/customer/master-passengers/${passengerId}`, {
        method: 'GET',
        headers: getHeaders(true)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(data.message || 'Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error(data.message || 'Access forbidden. Insufficient permissions.');
        } else if (response.status === 404) {
          throw new Error(data.message || 'Master passenger not found.');
        } else {
          throw new Error(data.message || `Failed to get master passenger (${response.status}). Please try again.`);
        }
      }

      return data;
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error: Unable to connect to the server. Please check your connection and try again.');
      }
      throw error;
    }
  },

  // Update master passenger
  updateMasterPassenger: async (passengerId, passengerData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/customer/master-passengers/${passengerId}`, {
        method: 'PUT',
        headers: getHeaders(true),
        body: JSON.stringify(passengerData)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(data.message || 'Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error(data.message || 'Access forbidden. Insufficient permissions.');
        } else if (response.status === 400) {
          throw new Error(data.message || 'Invalid data provided. Please check your inputs.');
        } else if (response.status === 404) {
          throw new Error(data.message || 'Master passenger not found.');
        } else {
          throw new Error(data.message || `Failed to update master passenger (${response.status}). Please try again.`);
        }
      }

      return data;
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error: Unable to connect to the server. Please check your connection and try again.');
      }
      throw error;
    }
  },

  // Delete (deactivate) master passenger
  deleteMasterPassenger: async (passengerId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/customer/master-passengers/${passengerId}`, {
        method: 'DELETE',
        headers: getHeaders(true)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(data.message || 'Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error(data.message || 'Access forbidden. Insufficient permissions.');
        } else if (response.status === 404) {
          throw new Error(data.message || 'Master passenger not found.');
        } else {
          throw new Error(data.message || `Failed to delete master passenger (${response.status}). Please try again.`);
        }
      }

      return data;
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error: Unable to connect to the server. Please check your connection and try again.');
      }
      throw error;
    }
  },

  // Functions for mlXmasterlist table
  getMasterPassengersML: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/customer/master-list`, {
        method: 'GET',
        headers: getHeaders(true)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(data.message || 'Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error(data.message || 'Access forbidden. Insufficient permissions.');
        } else if (response.status === 404) {
          throw new Error(data.message || 'Master passengers endpoint not found. Please contact support.');
        } else {
          throw new Error(data.message || `Failed to get master passengers (${response.status}). Please try again.`);
        }
      }

      return data;
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error: Unable to connect to the server. Please check your connection and try again.');
      }
      throw error;
    }
  },

  createMasterPassengerML: async (passengerData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/customer/master-list`, {
        method: 'POST',
        headers: getHeaders(true),
        body: JSON.stringify(passengerData)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(data.message || 'Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error(data.message || 'Access forbidden. Insufficient permissions.');
        } else if (response.status === 400) {
          throw new Error(data.message || 'Invalid data provided. Please check your inputs.');
        } else {
          throw new Error(data.message || `Failed to create master passenger (${response.status}). Please try again.`);
        }
      }

      return data;
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error: Unable to connect to the server. Please check your connection and try again.');
      }
      throw error;
    }
  },

  getMasterPassengerByIdML: async (passengerId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/customer/master-list/${passengerId}`, {
        method: 'GET',
        headers: getHeaders(true)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(data.message || 'Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error(data.message || 'Access forbidden. Insufficient permissions.');
        } else if (response.status === 404) {
          throw new Error(data.message || 'Master passenger not found.');
        } else {
          throw new Error(data.message || `Failed to get master passenger (${response.status}). Please try again.`);
        }
      }

      return data;
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error: Unable to connect to the server. Please check your connection and try again.');
      }
      throw error;
    }
  },

  updateMasterPassengerML: async (passengerId, passengerData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/customer/master-list/${passengerId}`, {
        method: 'PUT',
        headers: getHeaders(true),
        body: JSON.stringify(passengerData)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(data.message || 'Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error(data.message || 'Access forbidden. Insufficient permissions.');
        } else if (response.status === 400) {
          throw new Error(data.message || 'Invalid data provided. Please check your inputs.');
        } else if (response.status === 404) {
          throw new Error(data.message || 'Master passenger not found.');
        } else {
          throw new Error(data.message || `Failed to update master passenger (${response.status}). Please try again.`);
        }
      }

      return data;
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error: Unable to connect to the server. Please check your connection and try again.');
      }
      throw error;
    }
  },

  deleteMasterPassengerML: async (passengerId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/customer/master-list/${passengerId}`, {
        method: 'DELETE',
        headers: getHeaders(true)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(data.message || 'Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error(data.message || 'Access forbidden. Insufficient permissions.');
        } else if (response.status === 404) {
          throw new Error(data.message || 'Master passenger not found.');
        } else {
          throw new Error(data.message || `Failed to delete master passenger (${response.status}). Please try again.`);
        }
      }

      return data;
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error: Unable to connect to the server. Please check your connection and try again.');
      }
      throw error;
    }
  }
};

// Audit API calls
export const auditAPI = {
  // Get all audit logs (with filters) — paginated
  getAuditLogs: async (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const url = queryParams ? `${API_BASE_URL}/audit/logs?${queryParams}` : `${API_BASE_URL}/audit/logs`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get audit logs');
    return data;
  },

  // Get full chronological history for a specific record (drilldown)
  getRecordHistory: async (module, recordId) => {
    const url = `${API_BASE_URL}/audit/record/${encodeURIComponent(module)}/${encodeURIComponent(recordId)}`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get record history');
    return data;
  },

  // Get all logs for a module
  getModuleLogs: async (module, params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const url = queryParams
      ? `${API_BASE_URL}/audit/module/${encodeURIComponent(module)}?${queryParams}`
      : `${API_BASE_URL}/audit/module/${encodeURIComponent(module)}`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get module audit logs');
    return data;
  },

  // Get audit logs by entity (legacy alias)
  getAuditLogsByEntity: async (entityName, entityId, params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const baseUrl = `${API_BASE_URL}/audit/logs/${encodeURIComponent(entityName)}/${encodeURIComponent(entityId)}`;
    const url = queryParams ? `${baseUrl}?${queryParams}` : baseUrl;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(true) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get entity audit logs');
    return data;
  },

  // Get single audit log
  getAuditLogById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/audit/logs/${id}`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get audit log');
    return data;
  },

  // Get live queue metrics (for dashboard widget)
  getMetrics: async () => {
    const response = await fetch(`${API_BASE_URL}/audit/metrics`, {
      method: 'GET', headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get audit metrics');
    return data;
  },

  // Retention policy
  getRetentionPolicy: async () => {
    const response = await fetch(`${API_BASE_URL}/audit/retention`, {
      method: 'GET', headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to get retention policy');
    return data;
  },

  updateRetentionPolicy: async (policy) => {
    const response = await fetch(`${API_BASE_URL}/audit/retention`, {
      method: 'PUT', headers: getHeaders(true), body: JSON.stringify(policy)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to update retention policy');
    return data;
  },

  archiveOldLogs: async () => {
    const response = await fetch(`${API_BASE_URL}/audit/retention/archive`, {
      method: 'POST', headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to archive logs');
    return data;
  },
};


// ==================== STATION BOY API ====================
export const stationBoyAPI = {
  getAll: async () => {
    const response = await fetch(`${API_BASE_URL}/station-boys`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to fetch station boys');
    return data;
  },

  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/station-boys/${id}`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to fetch station boy details');
    return data;
  },

  create: async (boyData) => {
    const response = await fetch(`${API_BASE_URL}/station-boys`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(boyData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to create station boy');
    return data;
  },

  update: async (id, boyData) => {
    const response = await fetch(`${API_BASE_URL}/station-boys/${id}`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify(boyData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to update station boy');
    return data;
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/station-boys/${id}`, {
      method: 'DELETE',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to delete station boy');
    return data;
  },

  getActive: async () => {
    const response = await fetch(`${API_BASE_URL}/station-boys/active`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to fetch active station boys');
    return data;
  },

  getAllPayments: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/station-boys/payments?${query}`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to fetch station boy payments');
    return data;
  },

  addPayment: async (id, paymentData) => {
    const response = await fetch(`${API_BASE_URL}/station-boys/${id}/payments`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(paymentData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to record payment');
    return data;
  },

  getLedger: async (id, params = {}) => {
    const query = new URLSearchParams(params).toString();
    const url = query ? `${API_BASE_URL}/station-boys/${id}/ledger?${query}` : `${API_BASE_URL}/station-boys/${id}/ledger`;
    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to fetch station boy ledger');
    return data;
  }
};


// ==================== CUSTOMER DETAILS API ====================

/** Safely parse JSON from a fetch Response, falling back to an error object. */
const safeJson = async (response) => {
  try { return await response.json(); } catch { return { message: 'Invalid response from server' }; }
};

export const customerDetailsAPI = {
  getSummary: async (customerId) => {
    const response = await fetch(`${API_BASE_URL}/security/customers/${encodeURIComponent(customerId)}/details`, {
      headers: getHeaders(true)
    });
    const data = await safeJson(response);
    if (!response.ok) throw new Error(data.message || 'Failed to fetch customer details');
    return data;
  },

  getBookings: async (customerId, params = {}) => {
    const query = new URLSearchParams({ page: params.page || 1, limit: params.limit || 20, ...params }).toString();
    const response = await fetch(`${API_BASE_URL}/security/customers/${encodeURIComponent(customerId)}/bookings?${query}`, {
      headers: getHeaders(true)
    });
    const data = await safeJson(response);
    if (!response.ok) throw new Error(data.message || 'Failed to fetch customer bookings');
    return data;
  },

  getBills: async (customerId, params = {}) => {
    const query = new URLSearchParams({ page: params.page || 1, limit: params.limit || 20, ...params }).toString();
    const response = await fetch(`${API_BASE_URL}/security/customers/${encodeURIComponent(customerId)}/bills?${query}`, {
      headers: getHeaders(true)
    });
    const data = await safeJson(response);
    if (!response.ok) throw new Error(data.message || 'Failed to fetch customer bills');
    return data;
  },

  getPayments: async (customerId, params = {}) => {
    const query = new URLSearchParams({ page: params.page || 1, limit: params.limit || 20, ...params }).toString();
    const response = await fetch(`${API_BASE_URL}/security/customers/${encodeURIComponent(customerId)}/payments?${query}`, {
      headers: getHeaders(true)
    });
    const data = await safeJson(response);
    if (!response.ok) throw new Error(data.message || 'Failed to fetch customer payments');
    return data;
  },

  getLedger: async (customerId) => {
    const response = await fetch(`${API_BASE_URL}/security/customers/${encodeURIComponent(customerId)}/ledger`, {
      headers: getHeaders(true)
    });
    const data = await safeJson(response);
    if (!response.ok) throw new Error(data.message || 'Failed to fetch customer ledger');
    return data;
  },

  getReceipts: async (customerId, params = {}) => {
    const query = new URLSearchParams({ page: params.page || 1, limit: params.limit || 20, ...params }).toString();
    const response = await fetch(`${API_BASE_URL}/security/customers/${encodeURIComponent(customerId)}/receipts?${query}`, {
      headers: getHeaders(true)
    });
    const data = await safeJson(response);
    if (!response.ok) throw new Error(data.message || 'Failed to fetch customer receipts');
    return data;
  },
};

// Session/Financial Year API calls
export const sessionAPI = {
  getAvailableYears: async () => {
    const response = await fetch(`${API_BASE_URL}/session/financial-years`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    
    let data;
    try {
      data = await response.json();
    } catch {
      data = { message: 'Invalid response from server' };
    }
    
    if (!response.ok) {
      throw new Error(data.error?.message || data.message || 'Failed to get financial years');
    }
    
    return data;
  },

  selectYear: async (financialYear) => {
    const response = await fetch(`${API_BASE_URL}/session/select-year`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ financialYear })
    });
    
    let data;
    try {
      data = await response.json();
    } catch {
      data = { message: 'Invalid response from server' };
    }
    
    if (!response.ok) {
      throw new Error(data.error?.message || data.message || 'Failed to select financial year');
    }
    
    return data;
  }
};

// Named exports for individual API functions
export const getAuditLogs = auditAPI.getAuditLogs;
export const getAuditLogsByEntity = auditAPI.getAuditLogsByEntity;
export const getAuditLogById = auditAPI.getAuditLogById;
export const reconciliationAPI = {
  bulkReconcileBills: async (ids, remarks) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/bills/bulk-reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ ids, remarks })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to bulk reconcile bills');
    return data;
  },
  bulkReconcileBookings: async (bookingIds, remarks) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/bookings/bulk-reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ bookingIds, remarks })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to bulk reconcile');
    return data;
  },
  bulkReconcilePayments: async (ids, remarks) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/payments/bulk-reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ ids, remarks })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to bulk reconcile payments');
    return data;
  },
  bulkReconcileReceipts: async (ids, remarks) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/receipts/bulk-reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ ids, remarks })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to bulk reconcile receipts');
    return data;
  },
  bulkReconcileContras: async (ids, remarks) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/contras/bulk-reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ ids, remarks })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to bulk reconcile contras');
    return data;
  },
  bulkReconcileJournals: async (ids, remarks) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/journals/bulk-reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ ids, remarks })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to bulk reconcile journals');
    return data;
  },
  bulkReconcileStationBoyPayments: async (ids, remarks) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/station-boy-payments/bulk-reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ ids, remarks })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to bulk reconcile station boy payments');
    return data;
  },
  reconcileBooking: async (id, remarks) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/bookings/${id}/reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ remarks })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to reconcile');
    return data;
  },
  unreconcileBooking: async (id) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/bookings/${id}/unreconcile`, {
      method: 'POST',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to unreconcile');
    return data;
  },
  reconcileBill: async (id, remarks) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/bills/${id}/reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ remarks })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to reconcile');
    return data;
  },
  unreconcileBill: async (id) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/bills/${id}/unreconcile`, {
      method: 'POST',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to unreconcile');
    return data;
  },
  reconcilePayment: async (id, remarks, bankStatementRef) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/payments/${id}/reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ remarks, bankStatementRef })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to reconcile');
    return data;
  },
  unreconcilePayment: async (id) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/payments/${id}/unreconcile`, {
      method: 'POST',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to unreconcile');
    return data;
  },
  reconcileReceipt: async (id, remarks, bankStatementRef) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/receipts/${id}/reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ remarks, bankStatementRef })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to reconcile');
    return data;
  },
  unreconcileReceipt: async (id) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/receipts/${id}/unreconcile`, {
      method: 'POST',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to unreconcile');
    return data;
  },
  reconcileContra: async (id, remarks, bankStatementRef) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/contras/${id}/reconcile`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ remarks, bankStatementRef })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to reconcile');
    return data;
  },
  unreconcileContra: async (id) => {
    const response = await fetch(`${API_BASE_URL}/reconciliation/contras/${id}/unreconcile`, {
      method: 'POST',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || data.error || 'Failed to unreconcile');
    return data;
  }
};

export const serviceChargeAPI = {
  getCustomerConfig: async (customerId) => {
    const response = await fetch(`${API_BASE_URL}/service-charge/customer/${customerId}`, {
      method: 'GET',
      headers: getHeaders(true)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to fetch customer service charges');
    return data;
  },
  saveCustomerConfig: async (customerId, config) => {
    const response = await fetch(`${API_BASE_URL}/service-charge/customer/${customerId}`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ config })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Failed to save customer service charges');
    return data;
  }
};

export default {
  authAPI,
  dashboardAPI,
  bookingAPI,
  paymentAPI,
  reportAPI,
  employeeAPI,
  billingAPI,
  customerAPI,
  masterPassengerAPI,
  receiptAPI,
  contraAPI,
  auditAPI,
  journalAPI,
  customerDetailsAPI,
  stationBoyAPI,
  sessionAPI,
  reconciliationAPI,
  serviceChargeAPI
};
