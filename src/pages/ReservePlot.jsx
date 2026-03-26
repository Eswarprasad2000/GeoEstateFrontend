import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FiArrowLeft,
  FiCalendar,
  FiUser,
  FiPhone,
  FiMail,
  FiDollarSign,
  FiMapPin,
} from 'react-icons/fi';
import { useGetLayoutQuery } from '../store/layoutApiSlice';
import { useCreateReservationMutation } from '../store/reservationApiSlice';
import './ReservePlot.css';

const ReservePlot = () => {
  const { id: layoutId, plotId } = useParams();
  const navigate = useNavigate();
  const { data: layout } = useGetLayoutQuery(layoutId);
  const [createReservation, { isLoading }] = useCreateReservationMutation();

  const plot = layout?.plots?.find((p) => p._id === plotId);

  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    customerAddress: '',
    advanceAmount: '',
    notes: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      await createReservation({
        layoutId,
        plotId,
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        customerEmail: form.customerEmail,
        customerAddress: form.customerAddress,
        advanceAmount: Number(form.advanceAmount),
        notes: form.notes,
      }).unwrap();

      navigate('/my-deals');
    } catch (err) {
      setError(err?.data?.message || 'Failed to create reservation');
    }
  };

  return (
    <div className="reserve-plot-page">
      <div className="reserve-header">
        <button className="icon-btn" onClick={() => navigate(`/layouts/${layoutId}`)}>
          <FiArrowLeft size={18} />
        </button>
        <div>
          <h1 className="page-title">Reserve Plot</h1>
          <p className="page-subtitle">{layout?.name}</p>
        </div>
      </div>

      <div className="reserve-content">
        {/* Plot Summary */}
        <div className="reserve-plot-summary">
          <h3>Plot Details</h3>
          {plot ? (
            <div className="summary-grid">
              <div className="summary-item">
                <span>Plot Number</span>
                <strong>{plot.plotNumber}</strong>
              </div>
              <div className="summary-item">
                <span>Area</span>
                <strong>{plot.area ? `${plot.area} sq ft` : '—'}</strong>
              </div>
              <div className="summary-item">
                <span>Facing</span>
                <strong>{plot.facing || '—'}</strong>
              </div>
              <div className="summary-item">
                <span>Type</span>
                <strong>{plot.plotType || '—'}</strong>
              </div>
              <div className="summary-item">
                <span>Price</span>
                <strong className="price-highlight">
                  ${plot.finalPrice?.toLocaleString() || plot.basePrice?.toLocaleString() || '—'}
                </strong>
              </div>
              <div className="summary-item">
                <span>Status</span>
                <span className={`status-pill ${plot.status}`}>{plot.status}</span>
              </div>
            </div>
          ) : (
            <p className="empty-text">Plot not found</p>
          )}
        </div>

        {/* Reservation Form */}
        <div className="reserve-form-card">
          <h3>Customer & Reservation Details</h3>
          {error && <div className="form-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group full-width">
                <label>
                  <FiUser size={14} style={{ marginRight: 6 }} />
                  Customer Name *
                </label>
                <input
                  type="text"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  placeholder="Enter customer full name"
                  required
                />
              </div>
              <div className="form-group">
                <label>
                  <FiPhone size={14} style={{ marginRight: 6 }} />
                  Phone *
                </label>
                <input
                  type="text"
                  value={form.customerPhone}
                  onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                  placeholder="+91 98765 43210"
                  required
                />
              </div>
              <div className="form-group">
                <label>
                  <FiMail size={14} style={{ marginRight: 6 }} />
                  Email
                </label>
                <input
                  type="email"
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                  placeholder="customer@email.com"
                />
              </div>
              <div className="form-group full-width">
                <label>
                  <FiMapPin size={14} style={{ marginRight: 6 }} />
                  Address
                </label>
                <input
                  type="text"
                  value={form.customerAddress}
                  onChange={(e) => setForm({ ...form, customerAddress: e.target.value })}
                  placeholder="Customer address"
                />
              </div>
              <div className="form-group full-width">
                <label>
                  <FiDollarSign size={14} style={{ marginRight: 6 }} />
                  Advance Amount ($) *
                </label>
                <input
                  type="number"
                  value={form.advanceAmount}
                  onChange={(e) => setForm({ ...form, advanceAmount: e.target.value })}
                  placeholder="Enter advance amount"
                  required
                  min="0"
                />
              </div>
              <div className="form-group full-width">
                <label>Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Any additional notes..."
                  rows={3}
                />
              </div>
            </div>
            <div className="modal-actions" style={{ marginTop: 24 }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => navigate(`/layouts/${layoutId}`)}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={isLoading}>
                <FiCalendar size={16} />
                {isLoading ? 'Reserving...' : 'Confirm Reservation'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ReservePlot;
