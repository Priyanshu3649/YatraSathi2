import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';

const CreditDebitNotes = () => {
  const [activeTab, setActiveTab] = useState('credit');
  const [creditNotes, setCreditNotes] = useState([]);
  const [debitNotes, setDebitNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    customer_name: '',
    customer_phone: '',
    bill_no: '',
    amount: '',
    reason: ''
  });

  const fetchNotes = async () => {
    setLoading(true);
    try {
      const [cnRes, dnRes] = await Promise.all([
        apiRequest('/notes/credit-notes'),
        apiRequest('/notes/debit-notes')
      ]);
      if (cnRes?.success) setCreditNotes(cnRes.data || []);
      if (dnRes?.success) setDebitNotes(dnRes.data || []);
    } catch (err) {
      console.error('Failed to fetch notes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const isCredit = activeTab === 'credit';
    const endpoint = isCredit ? '/notes/credit-notes' : '/notes/debit-notes';
    const payload = isCredit
      ? {
          cn_date: form.date,
          cn_customer_name: form.customer_name,
          cn_customer_phone: form.customer_phone,
          cn_bill_no: form.bill_no,
          cn_amount: parseFloat(form.amount) || 0,
          cn_reason: form.reason
        }
      : {
          dn_date: form.date,
          dn_customer_name: form.customer_name,
          dn_customer_phone: form.customer_phone,
          dn_bill_no: form.bill_no,
          dn_amount: parseFloat(form.amount) || 0,
          dn_reason: form.reason
        };

    try {
      const res = await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(payload) });
      if (res?.success) {
        setForm({
          date: new Date().toISOString().split('T')[0],
          customer_name: '',
          customer_phone: '',
          bill_no: '',
          amount: '',
          reason: ''
        });
        fetchNotes();
      }
    } catch (err) {
      console.error('Failed to create note:', err);
    }
  };

  const handleDelete = async (id) => {
    const endpoint = activeTab === 'credit' ? `/notes/credit-notes/${id}` : `/notes/debit-notes/${id}`;
    try {
      await apiRequest(endpoint, { method: 'DELETE' });
      fetchNotes();
    } catch (err) {
      console.error('Failed to delete note:', err);
    }
  };

  const rows = activeTab === 'credit' ? creditNotes : debitNotes;

  return (
    <div style={{ padding: '16px' }}>
      <h2>Credit Note &amp; Debit Note</h2>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button
          type="button"
          className={`erp-btn ${activeTab === 'credit' ? 'erp-btn-primary' : ''}`}
          onClick={() => setActiveTab('credit')}
        >
          Credit Notes
        </button>
        <button
          type="button"
          className={`erp-btn ${activeTab === 'debit' ? 'erp-btn-primary' : ''}`}
          onClick={() => setActiveTab('debit')}
        >
          Debit Notes
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '20px', background: '#f8fafc', padding: '12px', borderRadius: '6px' }}>
        <div>
          <label className="erp-label">Date</label>
          <input type="date" className="erp-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
        </div>
        <div>
          <label className="erp-label">Customer / Party Name</label>
          <input type="text" className="erp-input" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} required />
        </div>
        <div>
          <label className="erp-label">Phone</label>
          <input type="text" className="erp-input" value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} />
        </div>
        <div>
          <label className="erp-label">Bill No (Optional)</label>
          <input type="text" className="erp-input" value={form.bill_no} onChange={(e) => setForm({ ...form, bill_no: e.target.value })} />
        </div>
        <div>
          <label className="erp-label">Amount (₹)</label>
          <input type="number" step="0.01" className="erp-input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
        </div>
        <div>
          <label className="erp-label">Reason / Narration</label>
          <input type="text" className="erp-input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <button type="submit" className="erp-btn erp-btn-primary">
            Create {activeTab === 'credit' ? 'Credit Note' : 'Debit Note'}
          </button>
        </div>
      </form>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <table className="erp-table" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th>Entry No</th>
              <th>Date</th>
              <th>Customer</th>
              <th>Phone</th>
              <th>Bill No</th>
              <th>Amount (₹)</th>
              <th>Reason</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const id = activeTab === 'credit' ? r.cn_id : r.dn_id;
              return (
                <tr key={id}>
                  <td>{activeTab === 'credit' ? r.cn_entry_no : r.dn_entry_no}</td>
                  <td>{activeTab === 'credit' ? r.cn_date : r.dn_date}</td>
                  <td>{activeTab === 'credit' ? r.cn_customer_name : r.dn_customer_name}</td>
                  <td>{activeTab === 'credit' ? r.cn_customer_phone : r.dn_customer_phone}</td>
                  <td>{activeTab === 'credit' ? r.cn_bill_no : r.dn_bill_no}</td>
                  <td>{activeTab === 'credit' ? r.cn_amount : r.dn_amount}</td>
                  <td>{activeTab === 'credit' ? r.cn_reason : r.dn_reason}</td>
                  <td>
                    <button type="button" className="erp-btn" onClick={() => handleDelete(id)}>Delete</button>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan="8" style={{ textAlign: 'center' }}>No records found</td></tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default CreditDebitNotes;
