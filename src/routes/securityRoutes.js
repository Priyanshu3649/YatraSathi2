const express = require('express');
const router = express.Router();
const securityController = require('../controllers/securityController');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Apply authentication middleware to all routes
router.use(authMiddleware);

// ── Role guards ─────────────────────────────────────────────────────────────
// Admin = full access. Employee = customer list only. Customer = nothing here.
const isAdmin = (req) => {
  const userType = (req.user.us_usertype || req.user.usertype || '').toLowerCase();
  return userType === 'admin' || req.user.us_roid === 'ADM';
};
const isEmployee = (req) => {
  const userType = (req.user.us_usertype || req.user.usertype || '').toLowerCase();
  return userType === 'employee' || req.user.us_roid === 'EMP';
};

const adminOnly = (req, res, next) => {
  if (!isAdmin(req)) {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Admin access required.' } });
  }
  next();
};

const adminOrEmployee = (req, res, next) => {
  if (!isAdmin(req) && !isEmployee(req)) {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Employee or Admin access required.' } });
  }
  next();
};

// Customers section: employees + admins
router.use('/customers', adminOrEmployee);

// Everything else in /security: admins only
// (skip /customers which is already guarded by adminOrEmployee above)
router.use((req, res, next) => {
  if (req.path.startsWith('/customers')) return next();
  return adminOnly(req, res, next);
});

// ==================== APPLICATION ROUTES ====================
router.get('/applications', securityController.getAllApplications);
router.post('/applications', securityController.createApplication);
router.put('/applications/:id', securityController.updateApplication);
router.delete('/applications/:id', securityController.deleteApplication);

// ==================== MODULE ROUTES ====================
router.get('/modules', securityController.getAllModules);
router.get('/modules/by-app/:appId', securityController.getModulesByApplication);
router.post('/modules', securityController.createModule);
router.put('/modules/:appId/:moduleId', securityController.updateModule);
router.delete('/modules/:appId/:moduleId', securityController.deleteModule);

// ==================== OPERATION ROUTES ====================
router.get('/operations', securityController.getAllOperations);
router.post('/operations', securityController.createOperation);
router.put('/operations/:appId/:moduleId/:opId', securityController.updateOperation);
router.delete('/operations/:appId/:moduleId/:opId', securityController.deleteOperation);

// ==================== ROLE ROUTES ====================
router.get('/roles', securityController.getAllRoles);
router.post('/roles', securityController.createRole);
router.put('/roles/:id', securityController.updateRole);
router.delete('/roles/:id', securityController.deleteRole);

// ==================== USER ROUTES ====================
router.get('/users', securityController.getAllUsers);
router.post('/users', securityController.createUser);
router.put('/users/:id', securityController.updateUser);
router.delete('/users/:id', securityController.deleteUser);

// ==================== CUSTOMER ROUTES ====================
const customerController = require('../controllers/customerController');
const customerDetailsController = require('../controllers/customerDetailsController');
router.get('/customers', securityController.getAllCustomers);
router.post('/customers', customerController.createCustomer);
// Detail sub-routes must come before generic :id routes
router.get('/customers/:id/details', customerDetailsController.getCustomerDetails);
router.get('/customers/:id/bookings', customerDetailsController.getCustomerBookings);
router.get('/customers/:id/bills', customerDetailsController.getCustomerBills);
router.get('/customers/:id/payments', customerDetailsController.getCustomerPayments);
router.get('/customers/:id/ledger', customerDetailsController.getCustomerLedger);
router.get('/customers/:id/receipts', customerDetailsController.getCustomerReceipts);
router.put('/customers/:id', securityController.updateCustomer);
router.delete('/customers/:id', securityController.deleteCustomer);

// ==================== EMPLOYEE ROUTES ====================
// Use upload.single('photo') middleware for employee routes to handle photo uploads
router.get('/employees', securityController.getAllEmployees);
router.post('/employees', upload.single('photo'), securityController.createEmployee);
router.put('/employees/:id', upload.single('photo'), securityController.updateEmployee);
router.delete('/employees/:id', securityController.deleteEmployee);

// ==================== ROLE PERMISSION ROUTES ====================
router.get('/role-permissions', securityController.getAllRolePermissions);
router.post('/role-permissions', securityController.createRolePermission);
router.put('/role-permissions/:roleId/:opId', securityController.updateRolePermission);
router.delete('/role-permissions/:roleId/:opId', securityController.deleteRolePermission);
router.post('/role-permissions/bulk', securityController.bulkAssignRolePermissions);

// ==================== USER PERMISSION ROUTES ====================
router.get('/user-permissions', securityController.getAllUserPermissions);
router.post('/user-permissions', securityController.createUserPermission);
router.put('/user-permissions/:userId/:opId', securityController.updateUserPermission);
router.delete('/user-permissions/:userId/:opId', securityController.deleteUserPermission);
router.get('/user-permissions/effective/:userId', securityController.getEffectivePermissions);

module.exports = router;