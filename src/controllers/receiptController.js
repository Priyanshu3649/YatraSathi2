const { Receipt, User } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const queryHelper = require('../utils/queryHelper');
const Audit = require('../services/forensicAuditService');
const { validateUtrUniqueness, saveUtrReference } = require('../utils/utrValidation');


/**
 * Receipt Controller
 * Handles all receipt CRUD operations
 */
class ReceiptController {
  constructor() {
    this.createReceipt = this.createReceipt.bind(this);
    this.getAllReceipts = this.getAllReceipts.bind(this);
    this.getReceiptById = this.getReceiptById.bind(this);
    this.updateReceipt = this.updateReceipt.bind(this);
    this.deleteReceipt = this.deleteReceipt.bind(this);
  }

  async getAllReceipts(req, res) {
    try {
      const { limit, offset, page } = queryHelper.getPaginationOptions(req.query);
      const sortBy = req.query.sortBy || 'rc_date';
      const sortOrder = (req.query.sortOrder || 'DESC').toUpperCase();
      
      const filterMap = {
        dateColumn: 'rc_date',
        amountColumn: 'rc_amount',
        statusColumn: 'rc_status',
        searchColumns: ['rc_entry_no', 'rc_customer_name', 'rc_customer_phone'],
        customFilters: {}
      };
      
      const whereClause = queryHelper.buildWhereClause(req.query, filterMap);
      
      if (!req.query.status) {
        whereClause.rc_status = 'Active';
      }
      
      // Reconciliation filter
      const reconciliationStatus = req.query.reconciliationStatus || 'ACTIVE';
      if (reconciliationStatus === 'ACTIVE') {
        whereClause.is_reconciled = { [Op.not]: 1 };
      } else if (reconciliationStatus === 'RECONCILED') {
        whereClause.is_reconciled = 1;
      }
      
      const { count, rows: receipts } = await Receipt.findAndCountAll({
        where: whereClause,
        include: [{
          model: User,
          as: 'creator',
          attributes: ['us_usid', 'us_fname', 'us_lname']
        }],
        order: [[sortBy, sortOrder]],
        limit,
        offset
      });
      
      res.json(queryHelper.formatPaginatedResponse(count, receipts, page, limit));
    } catch (error) {
      console.error('Get receipts error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve receipts',
        error: error.message
      });
    }
  }
  
  async getReceiptById(req, res) {
    try {
      const { id } = req.params;
      const receipt = await Receipt.findOne({
        where: { rc_rcid: id, rc_status: 'Active' },
        include: [{ model: User, as: 'creator' }]
      });
      
      if (!receipt) {
        return res.status(404).json({ success: false, message: 'Receipt not found' });
      }
      
      res.json({ success: true, data: receipt, message: 'Receipt retrieved successfully' });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve receipt',
        error: error.message
      });
    }
  }
  
  async createReceipt(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }
      
      const { 
        rc_customer_name, 
        rc_customer_phone, 
        rc_amount, 
        rc_payment_mode, 
        rc_ref_number, 
        rc_bank_account,
        rc_narration,
        utr_number,
        rc_discount_input
      } = req.body;
      
      try {
        await validateUtrUniqueness(utr_number);
      } catch (validationErr) {
        return res.status(400).json({
          success: false,
          message: validationErr.message
        });
      }

      let attachment_path = null;
      let attachment_mime = null;
      if (req.file) {
        attachment_path = `/uploads/payments/${req.file.filename}`;
        attachment_mime = req.file.mimetype;
      }
      
      const entryNo = this.generateEntryNo('RC');
      
      const baseAmount = parseFloat(rc_amount) || 0;
      const rawDiscount = rc_discount_input !== undefined && rc_discount_input !== null ? String(rc_discount_input).trim() : '';
      let discountAmount = 0;
      if (rawDiscount.endsWith('%')) {
        const pct = parseFloat(rawDiscount.slice(0, -1)) || 0;
        discountAmount = Math.round(((baseAmount * pct) / 100) * 100) / 100;
      } else if (rawDiscount !== '') {
        discountAmount = Math.round((parseFloat(rawDiscount) || 0) * 100) / 100;
      }
      discountAmount = Math.max(0, Math.min(discountAmount, baseAmount));
      const netAmount = Math.round((baseAmount - discountAmount) * 100) / 100;

      const receipt = await Receipt.create({
        rc_entry_no: entryNo,
        rc_date: new Date(),
        rc_customer_name,
        rc_customer_phone,
        rc_amount: netAmount,
        rc_discount_input: rawDiscount || null,
        rc_discount_amount: discountAmount,
        rc_payment_mode,
        rc_ref_number,
        rc_bank_account,
        rc_narration,
        utr_number: utr_number || null,
        attachment_path,
        attachment_mime,
        rc_created_by: req.user.us_usid,
        rc_status: 'Active'
      }, {
        userId: req.user.us_usid
      });
      
      if (utr_number) {
        await saveUtrReference(utr_number, 'RECEIPT', receipt.rc_rcid);
      }
      
      // ── Forensic Audit: INSERT (async) ─────────────────────────────────────────────
      Audit.logAction({ module: Audit.MODULES.RECEIPT, recordId: receipt.rc_rcid,
        action: Audit.ACTIONS.INSERT, req, fieldName: 'rc_amount',
        oldValue: null, newValue: String(receipt.rc_amount) });
      // ───────────────────────────────────────────────────────────────
      res.status(201).json({
        success: true,
        data: receipt,
        message: 'Receipt created successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to create receipt',
        error: error.message
      });
    }
  }
  
  async updateReceipt(req, res) {
    try {
      const { id } = req.params;
      const errors = validationResult(req);
      
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }
      
      const receipt = await Receipt.findOne({ where: { rc_rcid: id, rc_status: 'Active' } });
      if (!receipt) {
        return res.status(404).json({ success: false, message: 'Receipt not found' });
      }
      
      const receiptBefore = receipt.toJSON();
      
      const updateData = { ...req.body };
      
      if (updateData.utr_number !== undefined) {
        try {
          await validateUtrUniqueness(updateData.utr_number, 'RECEIPT', id);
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
      
      const updatedReceipt = await receipt.update({
        ...updateData,
        rc_modified_by: req.user.us_usid,
        rc_modified_dt: new Date(),
        modified_by: req.user.us_usid,
        modified_on: new Date()
      }, {
        userId: req.user.us_usid
      });
      // ── Forensic Audit: UPDATE (async) ─────────────────────────────────────────
      Audit.logFieldChanges(receiptBefore, updatedReceipt.toJSON(), {
        module: Audit.MODULES.RECEIPT, recordId: receipt.rc_rcid, req });
      // ───────────────────────────────────────────────────────────────────────
      
      if (updatedReceipt.utr_number) {
        await saveUtrReference(updatedReceipt.utr_number, 'RECEIPT', updatedReceipt.rc_rcid);
      }
      
      res.json({
        success: true,
        data: updatedReceipt,
        message: 'Receipt updated successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to update receipt',
        error: error.message
      });
    }
  }
  
  async deleteReceipt(req, res) {
    try {
      const { id } = req.params;
      const receipt = await Receipt.findOne({ where: { rc_rcid: id, rc_status: 'Active' } });
      
      if (!receipt) {
        return res.status(404).json({ success: false, message: 'Receipt not found' });
      }
      
      await receipt.update({
        rc_status: 'Deleted',
        rc_modified_by: req.user.us_usid,
        rc_modified_dt: new Date()
      });
      
      // Forensic Audit: DELETE
      Audit.logAction({ module: Audit.MODULES.RECEIPT, recordId: receipt.rc_rcid,
        action: Audit.ACTIONS.DELETE, req });
      
      res.json({ success: true, message: 'Receipt deleted successfully' });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to delete receipt',
        error: error.message
      });
    }
  }
  
  generateEntryNo(prefix) {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${year}${month}${day}${random}`;
  }
}

module.exports = new ReceiptController();