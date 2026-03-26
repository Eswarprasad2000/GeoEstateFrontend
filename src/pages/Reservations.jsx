import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiCalendar,
  FiSearch,
  FiArrowRight,
  FiXCircle,
  FiCheckCircle,
} from 'react-icons/fi';
import { useAuth, ROLES } from '../context/AuthContext';
import { useGetReservationsQuery, useCancelReservationMutation } from '../store/reservationApiSlice';
import { useConvertReservationToSaleMutation } from '../store/salesApiSlice';
import './Reservations.css';

const Reservations = () => {
  const navigate = useNavigate();
  const { hasRole, activeCompany, isMultiCompanySales } = useAuth();
  const companyParam = isMultiCompanySales && activeCompany ? { company: activeCompany } : undefined;
  const { data: reservations = [], isLoading } = useGetReservationsQuery(companyParam);
  const [cancelReservation] = useCancelReservationMutation();
  const [convertToSale, { isLoading: isConverting }] = useConvertReservationToSaleMutation();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [actionConfirm, setActionConfirm] = useState(null);

  const canConvert = hasRole([ROLES.SUPER_ADMIN, ROLES.ADMIN]);

  const filtered = reservations.filter((r) => {
    const matchesSearch =
      r.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
      r.plot?.plotNumber?.toString().includes(search) ||
      r.layout?.name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCancel = async (id) => {
    try {
      await cancelReservation(id).unwrap();
      setActionConfirm(null);
    } catch (err) {
      console.error('Failed to cancel reservation:', err);
    }
  };

  const handleConvert = async (id) => {
    try {
      await convertToSale(id).unwrap();
      setActionConfirm(null);
    } catch (err) {
      console.error('Failed to convert to sale:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading reservations...</p>
      </div>
    );
  }

  return (
    <div className="reservations-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reservations</h1>
          <p className="page-subtitle">Manage plot reservations and convert to sales</p>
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
          {['all', 'active', 'converted', 'cancelled'].map((s) => (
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
          <FiCalendar size={48} />
          <h3>No reservations found</h3>
          <p>Reservations will appear here when sales persons reserve plots</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Layout</th>
                <th>Plot #</th>
                <th>Advance</th>
                <th>Date</th>
                <th>Sales Person</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r._id}>
                  <td className="td-bold">{r.customer?.name || '—'}</td>
                  <td>{r.customer?.phone || '—'}</td>
                  <td>{r.layout?.name || '—'}</td>
                  <td>{r.plot?.plotNumber || '—'}</td>
                  <td>${r.advanceAmount?.toLocaleString() || 0}</td>
                  <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}</td>
                  <td>{r.salesPerson?.name || '—'}</td>
                  <td>
                    <span className={`status-pill ${r.status}`}>{r.status}</span>
                  </td>
                  <td>
                    {r.status === 'active' && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        {canConvert && (
                          <button
                            className="btn-table-action convert"
                            onClick={() => setActionConfirm({ type: 'convert', id: r._id })}
                          >
                            <FiCheckCircle size={14} />
                            Convert to Sale
                          </button>
                        )}
                        <button
                          className="btn-table-action cancel"
                          onClick={() => setActionConfirm({ type: 'cancel', id: r._id })}
                        >
                          <FiXCircle size={14} />
                          Cancel
                        </button>
                      </div>
                    )}
                    {r.status === 'converted' && (
                      <span style={{ fontSize: '0.82rem', color: '#10b981' }}>Sold</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Action Confirmation Modal */}
      {actionConfirm && (
        <div className="modal-overlay" onClick={() => setActionConfirm(null)}>
          <div className="modal confirm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              {actionConfirm.type === 'convert' ? 'Convert to Sale' : 'Cancel Reservation'}
            </h3>
            <p>
              {actionConfirm.type === 'convert'
                ? 'This will mark the plot as sold and create a sale record. Continue?'
                : 'This will cancel the reservation and make the plot available again. Continue?'}
            </p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setActionConfirm(null)}>
                Go Back
              </button>
              <button
                className={actionConfirm.type === 'convert' ? 'btn-primary' : 'btn-danger'}
                disabled={isConverting}
                onClick={() =>
                  actionConfirm.type === 'convert'
                    ? handleConvert(actionConfirm.id)
                    : handleCancel(actionConfirm.id)
                }
              >
                {actionConfirm.type === 'convert' ? 'Confirm Sale' : 'Cancel Reservation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reservations;
