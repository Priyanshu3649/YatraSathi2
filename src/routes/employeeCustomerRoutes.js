const express = require('express');
const { 
  searchCustomers,
  getCustomerById,
  findCustomerByPhone,
  quickCreateCustomer
} = require('../controllers/customerController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authMiddleware);

// Check if user is an employee (has employee role)
router.use((req, res, next) => {
  // Allow access for employees and admin
  const allowedRoles = ['EMP', 'ADM', 'AGT', 'ACC', 'HR', 'CC', 'MKT', 'MGT'];
  if (!allowedRoles.includes(req.user.us_roid)) {
    return res.status(403).json({ 
      success: false, 
      error: { code: 'FORBIDDEN', message: 'Access denied. Employee role required.' } 
    });
  }
  next();
});

// Employee customer search and access routes
router.post('/quick-create', quickCreateCustomer); // Quick-create from Booking module
router.get('/search', searchCustomers);
router.get('/phone/:phoneNumber', findCustomerByPhone); // MANDATORY: Phone lookup endpoint for employees
router.get('/:id', getCustomerById);

module.exports = router;