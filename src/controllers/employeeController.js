const { UserTVL: User, EmployeeTVL: Employee, BookingTVL: Booking, CorporateCustomer, LoginTVL: Login } = require('../models');
const { Op } = require('sequelize');
const bcrypt = require('bcryptjs');
const queryHelper = require('../utils/queryHelper');
const Audit = require('../services/forensicAuditService');


// Get all employees (admin only)
const getAllEmployees = async (req, res) => {
  try {
    // Only admin can get all employees
    if (req.user.us_usertype !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { limit, offset, page } = queryHelper.getPaginationOptions(req.query);
    const sortBy = req.query.sortBy || 'em_joindt';
    const sortOrder = (req.query.sortOrder || 'DESC').toUpperCase();
    
    // Build search filters
    const whereClause = {};
    if (req.query.search) {
      whereClause[Op.or] = [
        { em_empno: { [Op.like]: `%${req.query.search}%` } },
        { em_dept: { [Op.like]: `%${req.query.search}%` } }
      ];
    }
    
    const { count, rows: employees } = await Employee.findAndCountAll({ 
      where: whereClause,
      attributes: [
        'em_usid', 'em_empno', 'em_dept', 'em_salary', 
        'em_joindt', 'em_status', 'em_manager', 'em_address', 'em_city', 
        'em_state', 'em_pincode'
      ], 
      include: [ 
        { 
          model: User, 
          attributes: ['us_fname', 'us_lname', 'us_email', 'us_phone', 'us_aadhaar'], 
          as: 'user' 
        }
      ],
      order: [[sortBy, sortOrder]],
      limit,
      offset
    });
    
    // Get manager details separately for each employee
    const employeesWithManagers = [];
    for (const emp of employees) {
      const employeeWithManager = emp.toJSON();
      if (emp.em_manager) {
        const manager = await Employee.findByPk(emp.em_manager, {
          attributes: ['em_empno', 'em_usid'],
          include: [{
            model: User,
            attributes: ['us_fname', 'us_lname'],
            as: 'user'
          }]
        });
        employeeWithManager.manager = manager;
      }
      employeesWithManagers.push(employeeWithManager);
    }
    
    res.json(queryHelper.formatPaginatedResponse(count, employeesWithManagers, page, limit));
  } catch (error) {
    console.error('Get all employees error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: error.message } });
  }
};

// Get employee by ID (admin only)
const getEmployeeById = async (req, res) => {
  try {
    // Only admin can get employee details
    if (req.user.us_usertype !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const employee = await User.findByPk(req.params.id, {
      include: [{
        model: Employee,
        required: false
      }]
    });
    
    if (!employee || employee.us_usertype !== 'employee') {
      return res.status(404).json({ message: 'Employee not found' });
    }
    
    res.json(employee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create employee (admin only)
const createEmployee = async (req, res) => {
  try {
    // Only admin can create employees
    if (req.user.us_usertype !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const {
      name,
      email,
      phone,
      password,
      department,
      aadhaarNumber,
      salary,
      joinDate,
      address,
      city,
      state,
      pincode,
      roleId,         // role submitted from the form (e.g. 'AGT', 'ACC', 'HR')
      us_roid         // also accept the mapped field name from the frontend
    } = req.body;

    // Validate required fields
    if (!email || !name) {
      return res.status(400).json({ message: 'Name and email are required' });
    }
    
    // Normalize email to lowercase — must match how employeeLogin queries it
    const normalizedEmail = email.trim().toLowerCase();
    
    // Check if employee already exists
    const { Op } = require('sequelize');
    const existingEmployee = await User.findOne({ 
      where: {
        [Op.or]: [
          { us_email: normalizedEmail },
          ...(phone ? [{ us_phone: phone }] : []),
          ...(aadhaarNumber ? [{ us_aadhaar: aadhaarNumber }] : [])
        ]
      }
    });
    
    if (existingEmployee) {
      return res.status(400).json({ message: 'Employee with this email, phone, or aadhaar already exists' });
    }
    
    // Generate unique employee ID and employee number
    const timestamp = Date.now().toString().slice(-6); // Last 6 digits of timestamp
    const employeeId = `EMP${timestamp}`;
    const employeeNumber = `E${Math.floor(1000 + Math.random() * 9000)}${timestamp.slice(-3)}`; // E + 4 digit number + 3 digits from timestamp
    
    // Determine role — use form-submitted roleId, fall back to 'AGT'
    const assignedRole = roleId || us_roid || 'AGT';

    // Create new user
    const user = await User.create({
      us_usid: employeeId,
      us_fname: name,
      us_email: normalizedEmail,
      us_phone: phone || null,
      us_aadhaar: aadhaarNumber || null,
      us_usertype: 'employee',
      us_roid: assignedRole,
      us_coid: 'TRV', // Default company
      us_active: 1,
      us_eby: req.user.us_usid,
      us_mby: req.user.us_usid
    });
    
    // Create login credentials — email stored lowercased to match login lookup
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash((password || 'employee123').trim(), salt);
    
    await Login.create({
      lg_usid: employeeId,
      lg_email: normalizedEmail,
      lg_passwd: hashedPassword,
      lg_salt: salt,
      lg_active: 1,
      eby: req.user.us_usid,
      mby: req.user.us_usid
    });
    
    // Create employee record
    const employee = await Employee.create({
      em_usid: employeeId,
      em_empno: employeeNumber,
      em_dept: department || null,
      em_salary: salary || null,
      em_joindt: joinDate ? new Date(joinDate) : new Date(),
      em_status: 'ACTIVE',
      em_address: address || null,
      em_city: city || null,
      em_state: state || null,
      em_pincode: pincode || null,
      eby: req.user.us_usid,
      mby: req.user.us_usid
    });
    
    // ── Forensic Audit: INSERT Employee (async) ────────────────────────────────
    Audit.logAction({ module: Audit.MODULES.EMPLOYEE, recordId: user.us_usid,
      action: Audit.ACTIONS.INSERT, req, fieldName: 'em_empno',
      oldValue: null, newValue: employee.em_empno });
    Audit.logAction({ module: Audit.MODULES.EMPLOYEE, recordId: user.us_usid,
      action: Audit.ACTIONS.INSERT, req, fieldName: 'em_dept',
      oldValue: null, newValue: employee.em_dept });
    // ───────────────────────────────────────────────────────────────────────
    res.status(201).json({
      user,
      employee
    });
  } catch (error) {
    console.error('createEmployee error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Update employee (admin only)
const updateEmployee = async (req, res) => {
  try {
    // Only admin can update employees
    if (req.user.us_usertype !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const user = await User.findByPk(req.params.id);
    
    if (!user || user.us_usertype !== 'employee') {
      return res.status(404).json({ message: 'Employee not found' });
    }
    
    // Find employee record
    const employee = await Employee.findOne({ where: { em_usid: req.params.id } });
    
    if (!employee) {
      return res.status(404).json({ message: 'Employee record not found' });
    }
    
    const {
      name,
      email,
      phone,
      department,
      aadhaarNumber,
      salary,
      joinDate,
      status,
      address,
      city,
      state,
      pincode,
      isActive
    } = req.body;
    
    // Snapshot before update for forensic diff
    const employeeBeforeUpdate = employee.toJSON();

    // Update user fields if provided
    if (name) user.us_fname = name;
    if (email) user.us_email = email;
    if (phone) user.us_phone = phone;
    if (aadhaarNumber) user.us_aadhaar = aadhaarNumber;
    if (isActive !== undefined) user.us_active = isActive ? 1 : 0;
    
    user.mby = req.user.us_usid;
    user.modified_by = req.user.us_usid;
    user.modified_on = new Date();
    await user.save();
    
    // Update employee fields if provided
    if (department) employee.em_dept = department;
    if (salary !== undefined) employee.em_salary = salary;
    if (joinDate) employee.em_joindt = new Date(joinDate);
    if (status) employee.em_status = status;
    if (address) employee.em_address = address;
    if (city) employee.em_city = city;
    if (state) employee.em_state = state;
    if (pincode) employee.em_pincode = pincode;
    
    employee.mby = req.user.us_usid;
    employee.modified_by = req.user.us_usid;
    employee.modified_on = new Date();
    await employee.save();
    
    // ── Forensic Audit: UPDATE Employee (async) ────────────────────────────────
    Audit.logFieldChanges(employeeBeforeUpdate, employee.toJSON(), {
      module: Audit.MODULES.EMPLOYEE, recordId: user.us_usid, req });
    // ───────────────────────────────────────────────────────────────────────
    
    res.json({
      user,
      employee
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete employee (admin only)
const deleteEmployee = async (req, res) => {
  try {
    // Only admin can delete employees
    if (req.user.us_usertype !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const user = await User.findByPk(req.params.id);
    
    if (!user || user.us_usertype !== 'employee') {
      return res.status(404).json({ message: 'Employee not found' });
    }
    
    // Delete employee record first
    await Employee.destroy({ where: { em_usid: req.params.id } });
    
    // Forensic Audit: DELETE
    Audit.logAction({ module: Audit.MODULES.EMPLOYEE, recordId: user.us_usid,
      action: Audit.ACTIONS.DELETE, req });
    
    // Delete user
    await user.destroy();
    
    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get employee's assigned bookings
const getEmployeeBookings = async (req, res) => {
  try {
    // Check if user is employee or admin
    if (req.user.us_usertype !== 'employee' && req.user.us_usertype !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    // If employee, they can only see their own bookings
    // If admin, they can see all bookings
    const query = req.user.us_usertype === 'employee' 
      ? { where: { bk_agent: req.user.us_usid } }
      : {};
    
    const bookings = await Booking.findAll({ 
      ...query,
      order: [['edtm', 'DESC']]
    });
    
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get corporate customers (for relationship managers)
const getCorporateCustomers = async (req, res) => {
  try {
    // Check if user is employee (relationship manager) or admin
    if (req.user.us_usertype !== 'employee' && req.user.us_usertype !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    // Relationship managers and admins can view corporate customers
    const corporateCustomers = await CorporateCustomer.findAll({
      include: [{
        model: User,
        attributes: ['us_fname', 'us_email', 'us_phone']
      }]
    });
    
    res.json(corporateCustomers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Change employee password (admin or employee themselves)
const changeEmployeePassword = async (req, res) => {
  try {
    const employeeId = req.params.id;
    
    // Check if user is admin OR changing their own password
    if (req.user.us_usertype !== 'admin' && req.user.us_usid !== employeeId) {
      return res.status(403).json({ 
        success: false, 
        error: { code: 'FORBIDDEN', message: 'Access denied' } 
      });
    }

    const { currentPassword, newPassword } = req.body;
    
    // Validate required fields
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        success: false, 
        error: { code: 'MISSING_FIELDS', message: 'Current password and new password are required' } 
      });
    }

    // Get employee's login record
    const login = await require('../models').LoginTVL.findOne({ 
      where: { lg_usid: employeeId } 
    });

    if (!login) {
      return res.status(404).json({ 
        success: false, 
        error: { code: 'NOT_FOUND', message: 'Login record not found' } 
      });
    }

    // Verify current password if user is not admin
    if (req.user.us_usertype !== 'admin') {
      const isPasswordValid = await bcrypt.compare(currentPassword, login.lg_passwd);
      if (!isPasswordValid) {
        return res.status(401).json({ 
          success: false, 
          error: { code: 'UNAUTHORIZED', message: 'Current password is incorrect' } 
        });
      }
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update login record
    login.lg_passwd = hashedPassword;
    login.lg_salt = salt;
    login.mby = req.user.us_usid;
    login.mdtm = new Date();
    await login.save();

    // Forensic Audit: Password Change
    Audit.logAction({ 
      module: Audit.MODULES.EMPLOYEE, 
      recordId: employeeId,
      action: Audit.ACTIONS.UPDATE, 
      req, 
      fieldName: 'password',
      oldValue: null,
      newValue: 'Password Changed' 
    });

    res.json({ 
      success: true, 
      message: 'Password updated successfully' 
    });
  } catch (error) {
    console.error('Change employee password error:', error);
    res.status(500).json({ 
      success: false, 
      error: { code: 'SERVER_ERROR', message: error.message } 
    });
  }
};

module.exports = {
  getAllEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getEmployeeBookings,
  getCorporateCustomers,
  changeEmployeePassword
};