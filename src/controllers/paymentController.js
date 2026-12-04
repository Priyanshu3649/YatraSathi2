const { Payment, Contra, Receipt, Journal, User } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const queryHelper = require('../utils/queryHelper');
const RealTimeService = require('../services/realTimeService');
const Audit = require('../services/forensicAuditService');
const { validateUtrUniqueness, saveUtrReference } = require('../utils/utrValidation');


/**
 * Payment Controller
 * Handles all payment-related CRUD operations
 */
class PaymentController {
  constructor() {
    this.createPayment = this.createPayment.bind(this);
    this.getAllPayments = this.getAllPayments.bind(this);
    this.getPaymentById = this.getPaymentById.bind(this);
    this.updatePayment = this.updatePayment.bind(this);
    this.deletePayment = this.deletePayment.bind(this);
  }

  /**
   * Get all payment records
   * GET /api/payments
   */
  async getAllPayments(req, res) {
    try {
      const { limit, offset, page } = queryHelper.getPaginationOptions(req.query);
      const order = queryHelper.getSortingOptions(req.query, 'py_date', 'DESC');
      
      const filterMap = {
        dateColumn: 'py_date',
        amountColumn: 'py_amount',
        statusColumn: 'py_status',
        searchColumns: ['py_entry_no', 'py_customer_name', 'py_customer_phone'],
        customFilters: {
          type: 'py_entry_type'
        }
      };
      
      const where = queryHelper.buildWhereClause(req.query, filterMap);
      
      // Default filter for active payments if not specified
      if (!req.query.status) {
        where.py_status = 'Active';
      }
      
      // Reconciliation filter
      const reconciliationStatus = req.query.reconciliationStatus || 'ACTIVE';
      if (reconciliationStatus === 'ACTIVE') {
        where.is_reconciled = { [Op.not]: 1 };
      } else if (reconciliationStatus === 'RECONCILED') {
        where.is_reconciled = 1;
      }
      
      const { count, rows: payments } = await Payment.findAndCountAll({
        where,
        include: [{
          model: User,
          as: 'creator',
          attributes: ['us_usid', 'us_fname', 'us_lname']
        }],
        order,
        limit,
        offset
      });
      
      // Handle Export Request
      if (req.query.export === 'csv') {
        const columns = [
          { label: 'Entry No', key: 'py_entry_no' },
          { label: 'Date', key: 'py_date' },
          { label: 'Customer', key: 'py_customer_name' },
          { label: 'Phone', key: 'py_customer_phone' },
          { label: 'Amount', key: 'py_amount' },
          { label: 'Type', key: 'py_entry_type' },
          { label: 'Status', key: 'py_status' }
        ];
        const csv = queryHelper.convertToCSV(payments.map(p => p.toJSON()), columns);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=payments.csv');
        return res.send(csv);
      }
      
      res.json(queryHelper.formatPaginatedResponse(count, payments, page, limit));
      
    } catch (error) {
      console.error('Get payments error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve payments',
        error: error.message
      });
    }
  }
  
  /**
   * Get payment by ID
   * GET /api/payments/:id
   */
  async getPaymentById(req, res) {
    try {
      const { id } = req.params;
      
      const payment = await Payment.findOne({
        where: { 
          py_pymtid: id,
          py_status: 'Active'
        },
        include: [{
          model: User,
          as: 'creator',
          attributes: ['us_usid', 'us_fname', 'us_lname']
        }]
      });
      
      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }
      
      res.json({
        success: true,
        data: payment,
        message: 'Payment retrieved successfully'
      });
      
    } catch (error) {
      console.error('Get payment by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve payment',
        error: error.message
      });
    }
  }
  
  /**
   * Create new payment
   * POST /api/payments
   */
  async createPayment(req, res) {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }
      
      const { 
        py_entry_type, 
        py_customer_name, 
        py_customer_phone, 
        py_amount, 
        py_ref_number, 
        py_bank_account,
        py_payment_mode,
        py_narration,
        utr_number
      } = req.body;

      try {
        await validateUtrUniqueness(utr_number);
      } catch (validationErr) {
        return res.status(400).json({
          success: false,
          message: validationErr.message
        });
      }

      // Handle file upload
      let attachment_path = null;
      let attachment_mime = null;
      if (req.file) {
        attachment_path = `/uploads/payments/${req.file.filename}`;
        attachment_mime = req.file.mimetype;
      }

      // Import customer management utility
      const { getOrCreateCustomer, linkPaymentToCustomer } = require('../utils/customerManagement');
      
      // Get or create customer by name + phone combination
      let customer = null;
      if (py_customer_name && py_customer_phone) {
        try {
          customer = await getOrCreateCustomer(
            py_customer_name,
            py_customer_phone,
            req.user.us_usid
          );
        } catch (customerError) {
          console.error('Warning: Could not create/find customer:', customerError.message);
          // Continue without customer link if automatic creation fails
        }
      }
      
      // Generate entry number
      const entryNo = this.generateEntryNo('PY');
      
      // Calculate totals
      let totalDebit = 0;
      let totalCredit = 0;
      let balance = 0;
      
      const baseAmount = parseFloat(py_amount) || 0;
      const rawDiscount = req.body.py_discount_input !== undefined && req.body.py_discount_input !== null
        ? String(req.body.py_discount_input).trim()
        : '';
      let discountAmount = 0;
      if (rawDiscount.endsWith('%')) {
        const pct = parseFloat(rawDiscount.slice(0, -1)) || 0;
        discountAmount = Math.round(((baseAmount * pct) / 100) * 100) / 100;
      } else if (rawDiscount !== '') {
        discountAmount = Math.round((parseFloat(rawDiscount) || 0) * 100) / 100;
      }
      discountAmount = Math.max(0, Math.min(discountAmount, baseAmount));
      const amount = Math.round((baseAmount - discountAmount) * 100) / 100;
      
      if (py_entry_type === 'Debit') {
        totalDebit = amount;
        balance = totalDebit - totalCredit;
      } else {
        totalCredit = amount;
        balance = totalCredit - totalDebit;
      }
      
      const payment = await Payment.create({
        py_entry_no: entryNo,
        py_date: new Date(),
        py_entry_type,
        py_customer_name,
        py_customer_phone,
        py_cusid: customer ? customer.cu_cusid : null,  // Link to customer if available
        py_amount: amount,
        py_discount_input: rawDiscount || null,
        py_discount_amount: discountAmount,
        py_ref_number,
        py_bank_account,
        py_payment_mode: py_payment_mode || null,
        py_narration: py_narration || null,
        utr_number: utr_number || null,
        attachment_path,
        attachment_mime,
        py_balance: balance,
        py_total_credit: totalCredit,
        py_total_debit: totalDebit,
        py_created_by: req.user.us_usid,
        py_status: 'Active'
      }, {
        userId: req.user.us_usid
      });
      
      if (utr_number) {
        await saveUtrReference(utr_number, 'PAYMENT', payment.py_pymtid);
      }
      
      // Emit real-time update
      RealTimeService.emitPaymentUpdate(payment.toJSON());
      // ── Forensic Audit: INSERT (async) ─────────────────────────────────────────────
      Audit.logAction({ module: Audit.MODULES.PAYMENT, recordId: payment.py_pymtid,
        action: Audit.ACTIONS.INSERT, req, fieldName: 'py_entry_no',
        oldValue: null, newValue: payment.py_entry_no });
      Audit.logAction({ module: Audit.MODULES.PAYMENT, recordId: payment.py_pymtid,
        action: Audit.ACTIONS.INSERT, req, fieldName: 'py_amount',
        oldValue: null, newValue: String(payment.py_amount) });
      if (customer) {
        Audit.logAction({ module: Audit.MODULES.PAYMENT, recordId: payment.py_pymtid,
          action: Audit.ACTIONS.INSERT, req, fieldName: 'py_cusid',
          oldValue: null, newValue: customer.cu_cusid });
      }
      // ───────────────────────────────────────────────────────────────

      res.status(201).json({
        success: true,
        data: payment,
        message: customer 
          ? `Payment created successfully and linked to ${customer ? 'new' : 'existing'} customer`
          : 'Payment created successfully (customer auto-linking not available)'
      });
      
    } catch (error) {
      console.error('Create payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create payment',
        error: error.message
      });
    }
  }
  
  /**
   * Update payment
   * PUT /api/payments/:id
   */
  async updatePayment(req, res) {
    try {
      const { id } = req.params;
      const errors = validationResult(req);
      
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }
      
      const payment = await Payment.findOne({
        where: { 
          py_pymtid: id,
          py_status: 'Active'
        }
      });
      
      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }
      
      // Handle file upload and UTR
      const updateData = { ...req.body };
      
      if (updateData.utr_number !== undefined) {
        try {
          await validateUtrUniqueness(updateData.utr_number, 'PAYMENT', id);
        } catch (validationErr) {
          return res.status(400).json({
            success: false,
            message: validationErr.message
          });
        }
      }

      if (req.file) {
        updateData.attachment_path = `/uploads/payments/${req.file.filename}`;
        updateData.attachment_mime = req.file.mimetype;
      }

      // Update payment data
      const paymentBefore = payment.toJSON();
      const updatedPayment = await payment.update({
        ...updateData,
        py_modified_by: req.user.us_usid,
        py_modified_dt: new Date(),
        modified_by: req.user.us_usid,
        modified_on: new Date()
      }, {
        userId: req.user.us_usid
      });
      // ── Forensic Audit: UPDATE (async) ─────────────────────────────────────────
      Audit.logFieldChanges(paymentBefore, updatedPayment.toJSON(), {
        module: Audit.MODULES.PAYMENT, recordId: payment.py_pymtid, req });
      // ──────────────────────────────────────────────────────────────────────
      
      if (updatedPayment.utr_number) {
        await saveUtrReference(updatedPayment.utr_number, 'PAYMENT', updatedPayment.py_pymtid);
      }

      // Emit real-time update
      RealTimeService.broadcast('payment_update', {
        type: 'PAYMENT_UPDATED',
        data: updatedPayment.toJSON()
      });

      res.json({
        success: true,
        data: updatedPayment,
        message: 'Payment updated successfully'
      });
      
    } catch (error) {
      console.error('Update payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update payment',
        error: error.message
      });
    }
  }
  
  /**
   * Delete payment (soft delete)
   * DELETE /api/payments/:id
   */
  async deletePayment(req, res) {
    try {
      const { id } = req.params;
      
      const payment = await Payment.findOne({
        where: { 
          py_pymtid: id,
          py_status: 'Active'
        }
      });
      
      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }
      
      await payment.update({
        py_status: 'Deleted',
        py_modified_by: req.user.us_usid,
        py_modified_dt: new Date()
      });
      
      // Forensic Audit: DELETE
      Audit.logAction({ module: Audit.MODULES.PAYMENT, recordId: payment.py_pymtid,
        action: Audit.ACTIONS.DELETE, req });
      
      res.json({
        success: true,
        message: 'Payment deleted successfully'
      });
      
    } catch (error) {
      console.error('Delete payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete payment',
        error: error.message
      });
    }
  }
  
  /**
   * Generate entry number
   */
  generateEntryNo(prefix) {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${year}${month}${day}${random}`;
  }
  
  /**
   * Get payment statistics
   * GET /api/payments/stats
   */
  async getPaymentStats(req, res) {
    try {
      const totalPayments = await Payment.count({
        where: { py_status: 'Active' }
      });
      
      const totalAmount = await Payment.sum('py_amount', {
        where: { py_status: 'Active' }
      }) || 0;
      
      const debitTotal = await Payment.sum('py_total_debit', {
        where: { py_status: 'Active' }
      }) || 0;
      
      const creditTotal = await Payment.sum('py_total_credit', {
        where: { py_status: 'Active' }
      }) || 0;
      
      res.json({
        success: true,
        data: {
          totalPayments,
          totalAmount,
          debitTotal,
          creditTotal,
          balance: debitTotal - creditTotal
        },
        message: 'Payment statistics retrieved successfully'
      });
      
    } catch (error) {
      console.error('Get payment stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve payment statistics',
        error: error.message
      });
    }
  }
}

module.exports = new PaymentController();