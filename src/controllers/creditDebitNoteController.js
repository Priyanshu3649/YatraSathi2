const { CreditNote, DebitNote } = require('../models');

const generateEntryNo = (prefix) => {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${ts}${rand}`;
};

exports.getCreditNotes = async (req, res) => {
  try {
    const notes = await CreditNote.findAll({ order: [['cn_date', 'DESC'], ['cn_id', 'DESC']] });
    res.json({ success: true, data: notes });
  } catch (error) {
    console.error('Error fetching credit notes:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCreditNote = async (req, res) => {
  try {
    const { cn_date, cn_customer_id, cn_customer_name, cn_customer_phone, cn_bill_no, cn_amount, cn_reason } = req.body;
    if (!cn_customer_name || !cn_amount) {
      return res.status(400).json({ success: false, message: 'Customer name and amount are required' });
    }
    const note = await CreditNote.create({
      cn_entry_no: generateEntryNo('CN'),
      cn_date: cn_date || new Date(),
      cn_customer_id: cn_customer_id || null,
      cn_customer_name,
      cn_customer_phone: cn_customer_phone || null,
      cn_bill_no: cn_bill_no || null,
      cn_amount: parseFloat(cn_amount) || 0,
      cn_reason: cn_reason || null,
      cn_created_by: req.user?.us_usid || null
    });
    res.status(201).json({ success: true, data: note });
  } catch (error) {
    console.error('Error creating credit note:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteCreditNote = async (req, res) => {
  try {
    const deleted = await CreditNote.destroy({ where: { cn_id: req.params.id } });
    if (!deleted) return res.status(404).json({ success: false, message: 'Credit note not found' });
    res.json({ success: true, message: 'Credit note deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDebitNotes = async (req, res) => {
  try {
    const notes = await DebitNote.findAll({ order: [['dn_date', 'DESC'], ['dn_id', 'DESC']] });
    res.json({ success: true, data: notes });
  } catch (error) {
    console.error('Error fetching debit notes:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createDebitNote = async (req, res) => {
  try {
    const { dn_date, dn_customer_id, dn_customer_name, dn_customer_phone, dn_bill_no, dn_amount, dn_reason } = req.body;
    if (!dn_customer_name || !dn_amount) {
      return res.status(400).json({ success: false, message: 'Customer name and amount are required' });
    }
    const note = await DebitNote.create({
      dn_entry_no: generateEntryNo('DN'),
      dn_date: dn_date || new Date(),
      dn_customer_id: dn_customer_id || null,
      dn_customer_name,
      dn_customer_phone: dn_customer_phone || null,
      dn_bill_no: dn_bill_no || null,
      dn_amount: parseFloat(dn_amount) || 0,
      dn_reason: dn_reason || null,
      dn_created_by: req.user?.us_usid || null
    });
    res.status(201).json({ success: true, data: note });
  } catch (error) {
    console.error('Error creating debit note:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteDebitNote = async (req, res) => {
  try {
    const deleted = await DebitNote.destroy({ where: { dn_id: req.params.id } });
    if (!deleted) return res.status(404).json({ success: false, message: 'Debit note not found' });
    res.json({ success: true, message: 'Debit note deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
