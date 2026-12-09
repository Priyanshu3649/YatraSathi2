import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useKeyboardNavigation } from '../../contexts/KeyboardNavigationContext';
import { usePagination } from '../../hooks/usePagination';
import useERPFilters from '../../hooks/useERPFilters';
import PaginationControls from '../common/PaginationControls';
import SaveConfirmationModal from '../common/SaveConfirmationModal';
import AuditHistoryButton from '../common/AuditHistoryButton';
import { paymentAPI, reconciliationAPI } from '../../services/api';
import { printVoucher } from '../../utils/paymentPrintUtils';
import '../../styles/vintage-erp-theme.css';

const PaymentForm = ({ onBack }) => {
  const { user } = useAuth();
  const {
    registerForm,
    unregisterForm,
    setActiveForm,
    handleManualFocus
  } = useKeyboardNavigation();
  
  const [formData, setFormData] = useState({
    utr_number: '',
    payment_proof: null,
    receipt_no: '',
    date: new Date().toISOString().split('T')[0],
    type: 'Debit',
    customer_name: '',
    customer_id: '',
    customer_phone: '',
    account_name: '',
    amount: '',
    payment_mode: 'Cash',
    ref_number: '',
    narration: ''
  });

  const [paymentRecords, setPaymentRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isReconciling, setIsReconciling] = useState(false);
  const [auditData, setAuditData] = useState({
    enteredOn: '',
    enteredBy: '',
    modifiedOn: '',
    modifiedBy: ''
  });
  
  const {
    page,
    limit,
    pagination,
    updatePagination,
    setPage,
    setLimit,
    nextPage,
    prevPage,
    changeLimit
  } = usePagination(1, 50);

  const {
    draftFilters: inlineFilters,
    activeFilters,
    handleFilterChange: handleInlineFilterChange,
    applyFiltersManual: applyFilters,
    clearFiltersManual: clearFilters
  } = useERPFilters({
    py_date: '',
    py_entry_no: '',
    py_customer_name: '',
    py_customer_phone: '',
    py_bank_account: '',
    py_payment_mode: '',
    py_amount: '',
    py_entry_type: '',
    py_ref_number: '',
    utr_number: ''
  }, () => {
    setPage(1);
  }, { 
    realTime: true, 
    debounceMs: 500 
  });

  const [accounts] = useState([
    'Cash Account',
    'Bank Account - SBI',
    'Bank Account - HDFC',
    'Customer Account',
    'Supplier Account'
  ]);

  const fieldOrder = useMemo(() => [
    'date', 
    'type', 
    'customer_name', 
    'customer_phone', 
    'account_name', 
    'amount', 
    'payment_mode', 
    'ref_number', 
    'narration'
  ], []);

  // Registry for keyboard navigation
  useEffect(() => {
    registerForm('payment', fieldOrder);
    setActiveForm('payment');
    return () => unregisterForm('payment');
  }, [fieldOrder, registerForm, unregisterForm, setActiveForm]);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit,
        type: 'Debit',
        ...activeFilters
      };
      const response = await paymentAPI.getAllPayments(params);
      setPaymentRecords(response.data || []);
      updatePagination(response.pagination);
    } catch (err) {
      console.error('Error fetching payments:', err);
      setError('Failed to load payment history');
    } finally {
      setLoading(false);
    }
  }, [page, limit, activeFilters, updatePagination]);

  useEffect(() => {
    fetchPayments();
  }, [page, limit, fetchPayments]);

  const generateTempReceiptNo = useCallback((type) => {
    const date = new Date();
    const prefix = type === 'Debit' ? 'DR' : 'CR';
    return `${prefix}${date.getTime().toString().slice(-8)}`;
  }, []);

  useEffect(() => {
    if (!formData.receipt_no && isEditing && !selectedRecord) {
      setFormData(prev => ({
        ...prev,
        receipt_no: generateTempReceiptNo(prev.type)
      }));
    }
  }, [isEditing, selectedRecord, formData.receipt_no, formData.type, generateTempReceiptNo]);

  const handleInputChange = (e) => {
    const { name, value, files } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: files ? files[0] : value };
      if (name === 'type' && isEditing && !selectedRecord) {
        updated.receipt_no = generateTempReceiptNo(value);
      }
      return updated;
    });
    setError('');
  };

  const handleRecordSelect = useCallback((record) => {
    if (!record) return;
    setSelectedRecord(record);
    setFormData({
      receipt_no: record.py_entry_no || '',
      date: record.py_date || record.date || '',
      type: record.py_entry_type || 'Debit',
      customer_name: record.py_customer_name || '',
      customer_id: record.py_customer_id || '',
      customer_phone: record.py_customer_phone || '',
      account_name: record.py_bank_account || record.account_name || '',
      amount: record.py_amount || record.amount || '',
      payment_mode: record.py_payment_mode || record.payment_mode || 'Cash',
      ref_number: record.py_ref_number || record.ref_number || '',
      narration: record.py_narration || record.narration || '',
      utr_number: record.utr_number || '',
      payment_proof: null
    });
    setAuditData({
      enteredOn: record.edtm ? new Date(record.edtm).toLocaleString() : '',
      enteredBy: record.eby || '',
      modifiedOn: record.mdtm ? new Date(record.mdtm).toLocaleString() : '',
      modifiedBy: record.mby || ''
    });
    setIsEditing(false);
    setError('');
    setSuccess('');
  }, []);

  const handleNew = () => {
    setSelectedRecord(null);
    setIsEditing(true);
    setFormData({
      receipt_no: generateTempReceiptNo('Debit'),
      date: new Date().toISOString().split('T')[0],
      type: 'Debit',
      customer_name: '',
      customer_id: '',
      customer_phone: '',
      account_name: '',
      amount: '',
      payment_mode: 'Cash',
      ref_number: '',
      narration: '',
      utr_number: '',
      payment_proof: null
    });
    setAuditData({
      enteredOn: new Date().toLocaleString(),
      enteredBy: user?.us_usid || 'ADMIN',
      modifiedOn: '',
      modifiedBy: ''
    });
    setError('');
    setSuccess('');
  };

  const handleEdit = () => {
    if (selectedRecord) {
      setIsEditing(true);
    }
  };

  const handleCancel = () => {
    if (selectedRecord) {
      setFormData({
        receipt_no: selectedRecord.py_entry_no || '',
        date: selectedRecord.py_date || selectedRecord.date || '',
        type: selectedRecord.py_entry_type || 'Debit',
        customer_name: selectedRecord.py_customer_name || '',
        customer_id: selectedRecord.py_customer_id || '',
        customer_phone: selectedRecord.py_customer_phone || '',
        account_name: selectedRecord.py_bank_account || selectedRecord.account_name || '',
        amount: selectedRecord.py_amount || selectedRecord.amount || '',
        payment_mode: selectedRecord.py_payment_mode || selectedRecord.payment_mode || 'Cash',
        ref_number: selectedRecord.py_ref_number || selectedRecord.ref_number || '',
        narration: selectedRecord.py_narration || selectedRecord.narration || '',
        utr_number: selectedRecord.utr_number || '',
        payment_proof: null
      });
      setIsEditing(false);
    } else {
      if (paymentRecords.length > 0) {
        handleRecordSelect(paymentRecords[0]);
      } else {
        setIsEditing(false);
      }
    }
    setError('');
    setSuccess('');
  };

  const handleDelete = async () => {
    if (!selectedRecord) return;
    if (window.confirm('Are you sure you want to delete this payment entry?')) {
      try {
        setLoading(true);
        await paymentAPI.deletePayment(selectedRecord.py_pymtid);
        setSuccess('Payment entry deleted successfully');
        setSelectedRecord(null);
        handleNew();
        fetchPayments();
      } catch (err) {
        console.error('Error deleting payment:', err);
        setError(err.message || 'Failed to delete payment entry');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleReconcile = async () => {
    if (!selectedRecord) return;
    const remarks = window.prompt('Enter reconciliation remarks (optional):', 'Reconciled');
    if (remarks === null) return;
    const bankRef = window.prompt('Enter Bank Statement Reference (optional):', '');
    if (bankRef === null) return;

    try {
      setLoading(true);
      await reconciliationAPI.reconcilePayment(selectedRecord.py_pymtid, remarks, bankRef);
      setSuccess('Payment reconciled successfully');
      // If we are filtering out reconciled, deselect. Otherwise, fetch to update.
      if (inlineFilters['reconciliationStatus'] === 'ACTIVE' || !inlineFilters['reconciliationStatus']) {
        setSelectedRecord(null);
        handleNew();
      }
      fetchPayments();
    } catch (err) {
      console.error('Error reconciling payment:', err);
      setError(err.message || 'Failed to reconcile payment');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkReconcile = async () => {
    if (selectedIds.length === 0) return;
    try {
      setIsReconciling(true);
      await reconciliationAPI.bulkReconcilePayments(selectedIds, 'Reconciled');
      setSuccess(`${selectedIds.length} payment(s) reconciled successfully`);
      setSelectedIds([]);
      fetchPayments();
    } catch (err) {
      console.error('Reconciliation error:', err);
      setError(err.message || 'Failed to reconcile payments');
    } finally {
      setIsReconciling(false);
    }
  };

  const handleSave = async () => {
    if (!formData.customer_name || !formData.amount || !formData.account_name) {
      setError('Required fields are missing (Customer, Account, Amount)');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const payload = new FormData();
      payload.append('py_entry_type', formData.type);
      payload.append('py_customer_name', formData.customer_name);
      payload.append('py_customer_phone', formData.customer_phone);
      payload.append('py_amount', formData.amount);
      payload.append('py_ref_number', formData.utr_number);
      payload.append('py_bank_account', formData.account_name);
      payload.append('py_payment_mode', formData.payment_mode);
      payload.append('py_narration', formData.narration || `Payment for ${formData.customer_name}`);
      if (formData.utr_number) {
        payload.append('utr_number', formData.utr_number);
      }
      if (formData.payment_proof) {
        payload.append('payment_proof', formData.payment_proof);
      }
      if (formData.py_discount_input) {
        payload.append('py_discount_input', formData.py_discount_input);
      }

      let response;
      if (selectedRecord) {
        // Edit Mode -> Update
        response = await paymentAPI.updatePayment(selectedRecord.py_pymtid, payload);
        setSuccess('Payment entry updated successfully');
      } else {
        // New Mode -> Create
        response = await paymentAPI.createPayment(payload);
        setSuccess('Payment entry saved successfully');
      }
      
      setShowSaveModal(false);
      setTimeout(() => {
        setSuccess('');
        setIsEditing(false);
        if (response && response.data) {
          handleRecordSelect(response.data);
        } else {
          handleNew();
        }
        fetchPayments();
      }, 1500);
    } catch (err) {
      console.error('Error saving payment:', err);
      setError(err.message || 'Failed to save payment');
    } finally {
      setLoading(false);
    }
  };

  const handleNavigation = useCallback((direction) => {
    if (paymentRecords.length === 0) return;
    let newIndex = 0;
    if (selectedRecord) {
      const currentIndex = paymentRecords.findIndex(r => r.py_pymtid === selectedRecord.py_pymtid);
      switch(direction) {
        case 'first': newIndex = 0; break;
        case 'prev': newIndex = currentIndex > 0 ? currentIndex - 1 : 0; break;
        case 'next': newIndex = currentIndex < paymentRecords.length - 1 ? currentIndex + 1 : paymentRecords.length - 1; break;
        case 'last': newIndex = paymentRecords.length - 1; break;
        default: break;
      }
    }
    handleRecordSelect(paymentRecords[newIndex]);
  }, [paymentRecords, selectedRecord, handleRecordSelect]);

  // Scroll selected row into view
  useEffect(() => {
    if (selectedRecord) {
      setTimeout(() => {
        const selectedRow = document.querySelector('.selected-row');
        if (selectedRow) {
          selectedRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 50);
    }
  }, [selectedRecord]);

  // Keyboard navigation handler
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isInFormField = e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA';
      
      if (!isInFormField) {
        switch (e.key) {
          case 'ArrowUp':
            e.preventDefault();
            if (paymentRecords.length > 0) {
              const currentIdx = selectedRecord ? paymentRecords.findIndex(r => r.py_pymtid === selectedRecord.py_pymtid) : -1;
              const newIdx = currentIdx > 0 ? currentIdx - 1 : 0;
              handleRecordSelect(paymentRecords[newIdx]);
            }
            break;
          case 'ArrowDown':
            e.preventDefault();
            if (paymentRecords.length > 0) {
              const currentIdx = selectedRecord ? paymentRecords.findIndex(r => r.py_pymtid === selectedRecord.py_pymtid) : -1;
              const newIdx = currentIdx < paymentRecords.length - 1 ? currentIdx + 1 : paymentRecords.length - 1;
              handleRecordSelect(paymentRecords[newIdx]);
            }
            break;
          case 'ArrowLeft':
            e.preventDefault();
            if (pagination.hasPrevPage) {
              prevPage();
            }
            break;
          case 'ArrowRight':
            e.preventDefault();
            if (pagination.hasNextPage) {
              nextPage();
            }
            break;
          default:
            break;
        }
      }

      // F-Keys
      switch (e.key) {
        case 'F2':
          e.preventDefault();
          handleNew();
          break;
        case 'F3':
          e.preventDefault();
          if (selectedRecord) {
            handleEdit();
          }
          break;
        case 'F4':
          e.preventDefault();
          if (selectedRecord) {
            handleDelete();
          }
          break;
        case 'F10':
          e.preventDefault();
          if (isEditing) {
            setShowSaveModal(true);
          }
          break;
        case 'Escape':
          e.preventDefault();
          if (isEditing) {
            handleCancel();
          } else {
            onBack();
          }
          break;
        default:
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [paymentRecords, selectedRecord, isEditing, pagination, nextPage, prevPage, onBack, handleRecordSelect]);

  const isFirstRecord = selectedRecord && paymentRecords.length > 0 && paymentRecords[0].py_pymtid === selectedRecord.py_pymtid;
  const isLastRecord = selectedRecord && paymentRecords.length > 0 && paymentRecords[paymentRecords.length - 1].py_pymtid === selectedRecord.py_pymtid;

  return (
    <div className="erp-admin-container booking-layout" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Toolbar */}
      <div className="erp-toolbar">
        <button className="erp-icon-button" onClick={onBack} title="Back to menu (Esc)">🏠</button>
        <button 
          className="erp-icon-button" 
          onClick={() => handleNavigation('first')} 
          disabled={!selectedRecord || isFirstRecord}
          title="First"
        >
          |◀
        </button>
        <button 
          className="erp-icon-button" 
          onClick={() => handleNavigation('prev')} 
          disabled={!selectedRecord || isFirstRecord}
          title="Previous"
        >
          ◀
        </button>
        <button 
          className="erp-icon-button" 
          onClick={() => handleNavigation('next')} 
          disabled={!selectedRecord || isLastRecord}
          title="Next"
        >
          ▶
        </button>
        <button 
          className="erp-icon-button" 
          onClick={() => handleNavigation('last')} 
          disabled={!selectedRecord || isLastRecord}
          title="Last"
        >
          ▶|
        </button>
        <div className="erp-tool-separator"></div>
        <button className="erp-button" onClick={handleNew} title="New (F2)">New</button>
        <button className="erp-button" onClick={handleEdit} disabled={!selectedRecord || isEditing} title="Edit (F3)">Edit</button>
        <button className="erp-button danger" onClick={handleDelete} disabled={!selectedRecord} title="Delete (F4)">Delete</button>
        <button className="erp-button" onClick={handleReconcile} disabled={!selectedRecord || selectedRecord.is_reconciled} title="Reconcile selected payment">Reconcile</button>
        <button
          className="erp-button"
          onClick={handleBulkReconcile}
          disabled={selectedIds.length === 0 || isReconciling}
          title="Bulk reconcile checked payments"
          style={selectedIds.length > 0 ? { background: '#2e7d32', color: '#fff' } : {}}
        >
          {isReconciling ? 'Reconciling...' : `Reconcile${selectedIds.length > 0 ? ` (${selectedIds.length})` : ' All'}`}
        </button>
        <button className="erp-button" onClick={() => printVoucher(selectedRecord, 'payment')} disabled={!selectedRecord} title="Export to PDF">Export PDF</button>
        <div className="erp-tool-separator"></div>
        <button className="erp-button" onClick={() => setShowSaveModal(true)} disabled={!isEditing} title="Save (F10)">Save</button>
        <button className="erp-button" onClick={handleCancel} disabled={!isEditing} title="Cancel">Cancel</button>
        <button className="erp-button" onClick={fetchPayments} title="Refresh">Refresh</button>
        <div className="erp-tool-separator"></div>
        <select 
           className="erp-input" 
           style={{ padding: '2px 8px', fontSize: '11px', width: 'auto' }}
           value={inlineFilters['reconciliationStatus'] || 'ACTIVE'} 
           onChange={(e) => handleInlineFilterChange('reconciliationStatus', e.target.value)}
        >
           <option value="ACTIVE">Active (Default)</option>
           <option value="RECONCILED">Reconciled</option>
           <option value="ALL">All</option>
        </select>
        <div style={{ flex: 1 }}></div>
        <div style={{ fontWeight: 'bold', fontSize: '12px' }}>
          {isEditing ? (selectedRecord ? 'EDIT MODE' : 'NEW RECORD') : 'READY'} | Total Records: {pagination.totalRecords || paymentRecords.length}
        </div>
      </div>

      {/* Main Content (Stacked Form & Grid) */}
      <div className="layout-content-wrapper" style={{ display: 'flex', flex: 1, flexDirection: 'column', overflow: 'hidden' }}>
        <div className="layout-main-column" style={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%' }}>
          
          {/* Form Panel */}
          <div className="layout-form-section" style={{ padding: '15px', backgroundColor: '#fcfcfc', borderBottom: '1px solid #ddd' }}>
            <div className="erp-panel-header">PAYMENT VOUCHER ENTRY (OUT)</div>
            <div className="erp-form-content" style={{ padding: '15px', background: '#fcfcfc', borderRadius: '4px', border: '1px solid #eee' }}>
              {error && <div className="erp-error-banner" style={{ marginBottom: '10px' }}>{error}</div>}
              {success && <div className="erp-success-banner" style={{ marginBottom: '10px' }}>{success}</div>}
              
              <div className="erp-form-row-compact-3">
                <div className="erp-form-group">
                  <label className="erp-form-label">Date</label>
                  <input 
                    type="date" 
                    name="date"
                    className="erp-input" 
                    value={formData.date} 
                    onChange={handleInputChange} 
                    onFocus={() => handleManualFocus('payment', 'date')}
                    disabled={!isEditing}
                  />
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label">Voucher Type</label>
                  <select 
                    name="type"
                    className="erp-input" 
                    value={formData.type} 
                    onChange={handleInputChange}
                    onFocus={() => handleManualFocus('payment', 'type')}
                    disabled={!isEditing}
                  >
                    <option value="Debit">Debit (Payment Out)</option>
                    <option value="Credit">Credit (Refund In)</option>
                  </select>
                </div>
                <div className="erp-form-group" style={{ visibility: 'hidden' }}>
                   {/* Spacing alignment */}
                </div>
              </div>

              <div className="erp-form-row-compact-2 erp-payment-customer-row" style={{ marginTop: '10px' }}>
                <div className="erp-form-group">
                  <label className="erp-form-label required">Customer / Payee</label>
                  <input 
                    type="text" 
                    name="customer_name"
                    className="erp-input" 
                    value={formData.customer_name} 
                    onChange={handleInputChange} 
                    placeholder="Search or enter name" 
                    onFocus={() => handleManualFocus('payment', 'customer_name')}
                    disabled={!isEditing || (typeof autoFillReadOnly !== 'undefined' && autoFillReadOnly)}
                  />
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label">Phone Number</label>
                  <input 
                    type="text" 
                    name="customer_phone"
                    className="erp-input" 
                    value={formData.customer_phone} 
                    onChange={handleInputChange} 
                    onFocus={() => handleManualFocus('payment', 'customer_phone')}
                    disabled={!isEditing || (typeof autoFillReadOnly !== 'undefined' && autoFillReadOnly)}
                  />
                </div>
              </div>

              <div className="erp-form-row-compact-4" style={{ marginTop: '10px' }}>
                <div className="erp-form-group">
                  <label className="erp-form-label required">Account</label>
                  <select 
                    name="account_name"
                    className="erp-input" 
                    value={formData.account_name} 
                    onChange={handleInputChange}
                    onFocus={() => handleManualFocus('payment', 'account_name')}
                    disabled={!isEditing}
                  >
                    <option value="">Select Account</option>
                    {accounts.map(acc => <option key={acc} value={acc}>{acc}</option>)}
                  </select>
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label required">Amount (₹)</label>
                  <input 
                    type="number" 
                    name="amount"
                    className="erp-input" 
                    value={formData.amount} 
                    onChange={handleInputChange} 
                    placeholder="0.00" 
                    style={{ fontWeight: 'bold' }}
                    onFocus={() => handleManualFocus('payment', 'amount')}
                    disabled={!isEditing}
                  />
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label">Mode</label>
                  <select 
                    name="payment_mode"
                    className="erp-input" 
                    value={formData.payment_mode} 
                    onChange={handleInputChange}
                    onFocus={() => handleManualFocus('payment', 'payment_mode')}
                    disabled={!isEditing}
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label">UTR Number</label>
                  <input 
                    type="text" 
                    name="utr_number"
                    className="erp-input" 
                    value={formData.utr_number}
                    onChange={handleInputChange}
                    placeholder="Enter UTR if applicable..."
                    onFocus={() => handleManualFocus('payment', 'utr_number')}
                    disabled={!isEditing}
                  />
                </div>
              </div>

              <div className="erp-form-row-compact-2" style={{ marginTop: '10px' }}>
                <div
                  className="erp-form-group"
                  onPaste={(e) => {
                    if (!isEditing) return;
                    const items = e.clipboardData?.items || [];
                    for (let i = 0; i < items.length; i++) {
                      if (items[i].type.startsWith('image/')) {
                        const file = items[i].getAsFile();
                        if (file) {
                          e.preventDefault();
                          setFormData(prev => ({ ...prev, payment_proof: file }));
                          break;
                        }
                      }
                    }
                  }}
                >
                  <label className="erp-form-label" style={{ display: 'block', textAlign: 'left', marginBottom: '2px' }}>Payment Proof (Image - Upload or Paste Ctrl+V)</label>
                  <input 
                    type="file" 
                    name="payment_proof"
                    className="erp-input" 
                    onChange={handleInputChange}
                    onFocus={() => handleManualFocus('payment', 'payment_proof')}
                    disabled={!isEditing}
                    accept="image/*"
                  />
                  {formData.payment_proof && typeof formData.payment_proof !== 'string' && (
                    <div style={{ marginTop: '4px', fontSize: '11px', color: '#16a34a' }}>
                      Attached: {formData.payment_proof.name || 'Pasted image'}
                    </div>
                  )}
                  {selectedRecord?.attachment_path && (
                    <div style={{ marginTop: '5px', fontSize: '12px' }}>
                      <a href={selectedRecord.attachment_path} target="_blank" rel="noopener noreferrer">View Current Proof</a>
                    </div>
                  )}
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label" style={{ display: 'block', textAlign: 'left', marginBottom: '2px' }}>Discount (₹ or % e.g. 25%)</label>
                  <input
                    type="text"
                    name="py_discount_input"
                    className="erp-input"
                    value={formData.py_discount_input || ''}
                    onChange={handleInputChange}
                    placeholder="e.g. 100 or 25%"
                    disabled={!isEditing}
                  />
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label" style={{ display: 'block', textAlign: 'left', marginBottom: '2px' }}>Transaction Narration</label>
                  <textarea 
                    name="narration"
                    className="erp-input" 
                    style={{ height: '50px', resize: 'none', width: '100%' }}
                    value={formData.narration}
                    onChange={handleInputChange}
                    placeholder="Enter specific details for this payment..."
                    onFocus={() => handleManualFocus('payment', 'narration')}
                    disabled={!isEditing}
                    onKeyDown={(e) => {
                      if (e.key === 'Tab' && !e.shiftKey && isEditing) {
                        e.preventDefault();
                        e.stopPropagation();
                        setShowSaveModal(true);
                      }
                    }}
                  />
                </div>
              </div>
            </div>
            
            {/* Audit Section */}
            <div className="erp-audit-section" style={{ marginTop: '15px' }}>
              <div className="erp-audit-row">
                <label className="erp-audit-label">Entered On</label>
                <input type="text" className="erp-audit-input" value={auditData.enteredOn || ''} readOnly />
                <label className="erp-audit-label">Entered By</label>
                <input type="text" className="erp-audit-input" value={auditData.enteredBy || ''} readOnly />
              </div>
              <div className="erp-audit-row">
                <label className="erp-audit-label">Modified On</label>
                <input type="text" className="erp-audit-input" value={auditData.modifiedOn || ''} readOnly />
                <label className="erp-audit-label">Modified By</label>
                <input type="text" className="erp-audit-input" value={auditData.modifiedBy || ''} readOnly />
              </div>
            </div>
          </div>

          {/* Grid Panel */}
          <div className="layout-grid-section" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <div className="erp-panel-header">
              PAYMENT VOUCHER HISTORY
              {loading && <span style={{ marginLeft: '10px', fontSize: '11px', color: '#666' }}>loading...</span>}
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto', border: '1px solid #ddd', backgroundColor: '#fff' }}>
              <table className="erp-table">
                <thead style={{ position: 'sticky', top: 0, backgroundColor: '#f5f5f5', zIndex: 1 }}>
                  <tr>
                    <th style={{ width: '30px' }}>
                      <input
                        type="checkbox"
                        title="Select all unreconciled"
                        checked={paymentRecords.filter(r => !r.is_reconciled).length > 0 && selectedIds.length === paymentRecords.filter(r => !r.is_reconciled).length}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedIds(paymentRecords.filter(r => !r.is_reconciled).map(r => r.py_pymtid));
                          else setSelectedIds([]);
                        }}
                        disabled={paymentRecords.filter(r => !r.is_reconciled).length === 0}
                      />
                    </th>
                    <th style={{ width: '100px' }}>Date</th>
                    <th style={{ width: '120px' }}>Entry No</th>
                    <th>Payee Name</th>
                    <th>Payee Phone</th>
                    <th>Account</th>
                    <th style={{ width: '100px' }}>Mode</th>
                    <th className="text-right" style={{ width: '150px' }}>Amount (₹)</th>
                    <th style={{ width: '80px' }}>Type</th>
                    <th>Ref No</th>
                    <th style={{ width: '90px' }}>History</th>
                    <th style={{ width: '60px' }}>Proof</th>
                  </tr>
                  {/* Inline Filter Row */}
                  <tr style={{ backgroundColor: '#f8f9fa' }}>
                    <td style={{ textAlign: 'center', fontSize: '10px', color: '#888' }}>{selectedIds.length > 0 ? `${selectedIds.length}✓` : ''}</td>
                    <td>
                      <input 
                        type="text" 
                        placeholder="Filter Date..."
                        value={inlineFilters.py_date || ''}
                        onChange={(e) => handleInlineFilterChange('py_date', e.target.value)}
                        className="inline-filter-input"
                        style={{ width: '100%', padding: '2px 4px', fontSize: '11px', border: '1px solid #ddd' }}
                      />
                    </td>
                    <td>
                      <input 
                        type="text" 
                        placeholder="Filter Entry No..."
                        value={inlineFilters.py_entry_no || ''}
                        onChange={(e) => handleInlineFilterChange('py_entry_no', e.target.value)}
                        className="inline-filter-input"
                        style={{ width: '100%', padding: '2px 4px', fontSize: '11px', border: '1px solid #ddd' }}
                      />
                    </td>
                    <td>
                      <input 
                        type="text" 
                        placeholder="Filter Payee..."
                        value={inlineFilters.py_customer_name || ''}
                        onChange={(e) => handleInlineFilterChange('py_customer_name', e.target.value)}
                        className="inline-filter-input"
                        style={{ width: '100%', padding: '2px 4px', fontSize: '11px', border: '1px solid #ddd' }}
                      />
                    </td>
                    <td>
                      <input 
                        type="text" 
                        placeholder="Filter Phone..."
                        value={inlineFilters.py_customer_phone || ''}
                        onChange={(e) => handleInlineFilterChange('py_customer_phone', e.target.value)}
                        className="inline-filter-input"
                        style={{ width: '100%', padding: '2px 4px', fontSize: '11px', border: '1px solid #ddd' }}
                      />
                    </td>
                    <td>
                      <input 
                        type="text" 
                        placeholder="Filter Account..."
                        value={inlineFilters.py_bank_account || ''}
                        onChange={(e) => handleInlineFilterChange('py_bank_account', e.target.value)}
                        className="inline-filter-input"
                        style={{ width: '100%', padding: '2px 4px', fontSize: '11px', border: '1px solid #ddd' }}
                      />
                    </td>
                    <td>
                      <input 
                        type="text" 
                        placeholder="Filter Mode..."
                        value={inlineFilters.py_payment_mode || ''}
                        onChange={(e) => handleInlineFilterChange('py_payment_mode', e.target.value)}
                        className="inline-filter-input"
                        style={{ width: '100%', padding: '2px 4px', fontSize: '11px', border: '1px solid #ddd' }}
                      />
                    </td>
                    <td>
                      <input 
                        type="text" 
                        placeholder="Filter Amount..."
                        value={inlineFilters.py_amount || ''}
                        onChange={(e) => handleInlineFilterChange('py_amount', e.target.value)}
                        className="inline-filter-input"
                        style={{ width: '100%', padding: '2px 4px', fontSize: '11px', border: '1px solid #ddd' }}
                      />
                    </td>
                    <td>
                      <select
                        value={inlineFilters.py_entry_type || ''}
                        onChange={(e) => handleInlineFilterChange('py_entry_type', e.target.value)}
                        className="inline-filter-input"
                        style={{ width: '100%', padding: '2px', fontSize: '11px', border: '1px solid #ddd' }}
                      >
                        <option value="">All</option>
                        <option value="Debit">Debit</option>
                        <option value="Credit">Credit</option>
                      </select>
                    </td>
                    <td>
                      <input 
                        type="text" 
                        placeholder="Filter Ref..."
                        value={inlineFilters.py_ref_number || ''}
                        onChange={(e) => handleInlineFilterChange('py_ref_number', e.target.value)}
                        className="inline-filter-input"
                        style={{ width: '100%', padding: '2px 4px', fontSize: '11px', border: '1px solid #ddd' }}
                      />
                    </td>
                    <td></td>
                    <td></td>
                  </tr>
                </thead>
                <tbody>
                  {paymentRecords.length > 0 ? paymentRecords.map((r, i) => {
                    const isSelected = selectedRecord && selectedRecord.py_pymtid === r.py_pymtid;
                    return (
                      <tr 
                        key={r.py_pymtid || i}
                        className={`${isSelected ? 'selected' : ''} ${r.is_reconciled ? 'reconciled-row' : ''}`}
                        onClick={() => handleRecordSelect(r)}
                        style={{ cursor: 'pointer', opacity: r.is_reconciled ? 0.6 : 1, backgroundColor: r.is_reconciled ? '#f5f5f5' : '' }}
                      >
                        <td onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(r.py_pymtid)}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedIds(prev => [...prev, r.py_pymtid]);
                              else setSelectedIds(prev => prev.filter(id => id !== r.py_pymtid));
                            }}
                            disabled={!!r.is_reconciled}
                          />
                        </td>
                        <td>{new Date(r.py_date || r.date).toLocaleDateString()}</td>
                        <td className="font-bold">{r.py_entry_no || r.receipt_no}</td>
                        <td>{r.py_customer_name || r.customer_name}</td>
                        <td>{r.py_customer_phone || ''}</td>
                        <td>{r.py_bank_account || r.account_name}</td>
                        <td>{r.py_payment_mode || 'Cash'}</td>
                        <td className="text-right font-bold" style={{ color: '#c62828' }}>
                          ₹{parseFloat(r.py_amount || r.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td>
                          <span className={`erp-status-badge ${r.py_entry_type === 'Debit' ? 'status-cancelled' : 'status-active'}`}>
                            {r.py_entry_type || r.type}
                          </span>
                        </td>
                        <td>{r.py_ref_number || r.ref_number}</td>
                        <td>
                          {r.py_pymtid && (
                            <AuditHistoryButton
                              module="Payment"
                              recordId={r.py_pymtid}
                              label="History"
                            />
                          )}
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan="11" style={{ textAlign: 'center', padding: '20px' }}>No historical records found</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <PaginationControls
              pagination={pagination}
              onPageChange={setPage}
              limit={limit}
              onLimitChange={changeLimit}
              onPrev={prevPage}
              onNext={nextPage}
            />
          </div>
        </div>
      </div>
      
      {showSaveModal && (
        <SaveConfirmationModal 
          isOpen={true} 
          onConfirm={handleSave} 
          onCancel={() => setShowSaveModal(false)} 
        />
      )}
    </div>
  );
};

export default PaymentForm;
