import { useState } from 'react';
import {
  FiDollarSign,
  FiSearch,
  FiEye,
  FiPlus,
} from 'react-icons/fi';
import { useGetSalesQuery, useAddPaymentMutation } from '../store/salesApiSlice';
import { useAuth } from '../context/AuthContext';
import './Sales.css';

const Sales = () => {
  const { activeCompany, isMultiCompanySales } = useAuth();
  const companyParam = isMultiCompanySales && activeCompany ? { company: activeCompany } : undefined;
  const { data: sales = [], isLoading } = useGetSalesQuery(companyParam);
  const [addPayment, { isLoading: isAddingPayment }] = useAddPaymentMutation();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentModal, setPaymentModal] = useState(null);
  const [paymentForm, setPaymentForm] = useState({ amount: '', method: 'cash', reference: '' });
  const [detailModal, setDetailModal] = useState(null);

  const filtered = sales.filter((s) => {
    const matchesSearch =
      s.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.plot?.plotNumber?.toString().includes(search) ||
      s.layout?.name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || s.paymentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleAddPayment = async (e) => {
    e.preventDefault();
    try {
      await addPayment({
        saleId: paymentModal._id,
        amount: Number(paymentForm.amount),
        method: paymentForm.method,
        reference: paymentForm.reference,
      }).unwrap();
      setPaymentModal(null);
      setPaymentForm({ amount: '', method: 'cash', reference: '' });
    } catch (err) {
      console.error('Failed to add payment:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading sales...</p>
      </div>
    );
  }

  return (
    <div className="sales-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Sales</h1>
          <p className="page-subtitle">All completed sales and payment tracking</p>
        </div>
      </div>

      <div className="page-toolbar">
        <div className="search-box">
          <FiSearch size={18} />
          <input
            type="text"
            placeholder="Search by customer, plot, or layout..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="page-tabs" style={{ marginBottom: 0 }}>
          {['all', 'pending', 'partial', 'completed'].map((s) => (
            <button
              key={s}
              className={`tab-btn ${statusFilter === s ? 'active' : ''}`}
              onClick={() => setStatusFilter(s)}
            >
              {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <FiDollarSign size={48} />
          <h3>No sales found</h3>
          <p>Sales will appear here when reservations are converted</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Layout</th>
                <th>Plot #</th>
                <th>Total Price</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Payment Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((sale) => {
                const totalPaid = sale.payments?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0;
                const balance = (sale.totalPrice || 0) - totalPaid;
                return (
                  <tr key={sale._id}>
                    <td className="td-bold">{sale.customer?.name || '—'}</td>
                    <td>{sale.layout?.name || '—'}</td>
                    <td>{sale.plot?.plotNumber || '—'}</td>
                    <td>${sale.totalPrice?.toLocaleString() || 0}</td>
                    <td>${totalPaid.toLocaleString()}</td>
                    <td style={{ color: balance > 0 ? '#ef4444' : '#10b981', fontWeight: 600 }}>
                      ${balance.toLocaleString()}
                    </td>
                    <td>
                      <span className={`status-pill ${sale.paymentStatus}`}>
                        {sale.paymentStatus}
                      </span>
                    </td>
                    <td>{sale.createdAt ? new Date(sale.createdAt).toLocaleDateString() : '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn-table-action view"
                          onClick={() => setDetailModal(sale)}
                        >
                          <FiEye size={14} />
                          Details
                        </button>
                        {sale.paymentStatus !== 'completed' && (
                          <button
                            className="btn-table-action convert"
                            onClick={() => setPaymentModal(sale)}
                          >
                            <FiPlus size={14} />
                            Payment
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Payment Modal */}
      {paymentModal && (
        <div className="modal-overlay" onClick={() => setPaymentModal(null)}>
          <div className="modal form-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Payment — {paymentModal.customer?.name}</h3>
              <button className="icon-btn" onClick={() => setPaymentModal(null)}>
                <span style={{ fontSize: '1.2rem' }}>&times;</span>
              </button>
            </div>
            <form onSubmit={handleAddPayment} style={{ padding: 24 }}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Amount ($) *</label>
                  <input
                    type="number"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    placeholder="Enter amount"
                    required
                    min="1"
                  />
                </div>
                <div className="form-group">
                  <label>Method</label>
                  <select
                    value={paymentForm.method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cheque">Cheque</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                  </select>
                </div>
                <div className="form-group full-width">
                  <label>Reference / Transaction ID</label>
                  <input
                    type="text"
                    value={paymentForm.reference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                    placeholder="Transaction reference"
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setPaymentModal(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={isAddingPayment}>
                  {isAddingPayment ? 'Adding...' : 'Add Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailModal && (
        <div className="modal-overlay" onClick={() => setDetailModal(null)}>
          <div className="modal form-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Sale Details</h3>
              <button className="icon-btn" onClick={() => setDetailModal(null)}>
                <span style={{ fontSize: '1.2rem' }}>&times;</span>
              </button>
            </div>
            <div style={{ padding: 24 }}>
              <div className="summary-grid" style={{ marginBottom: 20 }}>
                <div className="summary-item">
                  <span>Customer</span>
                  <strong>{detailModal.customer?.name}</strong>
                </div>
                <div className="summary-item">
                  <span>Plot</span>
                  <strong>{detailModal.plot?.plotNumber} — {detailModal.layout?.name}</strong>
                </div>
                <div className="summary-item">
                  <span>Total Price</span>
                  <strong>${detailModal.totalPrice?.toLocaleString()}</strong>
                </div>
                <div className="summary-item">
                  <span>Status</span>
                  <span className={`status-pill ${detailModal.paymentStatus}`}>
                    {detailModal.paymentStatus}
                  </span>
                </div>
              </div>

              <h4 style={{ fontSize: '0.9rem', marginBottom: 12, color: 'var(--text-secondary)' }}>
                Payment History
              </h4>
              {detailModal.payments?.length > 0 ? (
                <div className="payment-history">
                  {detailModal.payments.map((p, i) => (
                    <div key={i} className="payment-row">
                      <span className="payment-date">
                        {p.date ? new Date(p.date).toLocaleDateString() : '—'}
                      </span>
                      <span className="payment-method">{p.method}</span>
                      <span className="payment-amount">${p.amount?.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="empty-text">No payments recorded yet</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sales;
