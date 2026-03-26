import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiTarget,
  FiSearch,
  FiCalendar,
  FiDollarSign,
  FiCheckCircle,
  FiEye,
} from 'react-icons/fi';
import { useGetReservationsQuery } from '../store/reservationApiSlice';
import { useGetSalesQuery } from '../store/salesApiSlice';
import { useAuth } from '../context/AuthContext';
import './MyDeals.css';

const MyDeals = () => {
  const navigate = useNavigate();
  const { activeCompany, isMultiCompanySales } = useAuth();
  const [activeTab, setActiveTab] = useState('reservations');
  const [search, setSearch] = useState('');
  const queryParams = { my: true, ...(isMultiCompanySales && activeCompany ? { company: activeCompany } : {}) };
  const { data: reservations = [], isLoading: loadingRes } = useGetReservationsQuery(queryParams);
  const { data: sales = [], isLoading: loadingSales } = useGetSalesQuery(queryParams);

  const isLoading = loadingRes || loadingSales;

  const filteredReservations = reservations.filter(
    (r) =>
      r.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
      r.plot?.plotNumber?.toString().includes(search)
  );

  const filteredSales = sales.filter(
    (s) =>
      s.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.plot?.plotNumber?.toString().includes(search)
  );

  const activeRes = filteredReservations.filter((r) => r.status === 'active');
  const pendingSales = filteredSales.filter((s) => s.paymentStatus !== 'completed');
  const completedSales = filteredSales.filter((s) => s.paymentStatus === 'completed');

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading your deals...</p>
      </div>
    );
  }

  return (
    <div className="my-deals-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Deals</h1>
          <p className="page-subtitle">Track your reservations and completed sales</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="deals-summary">
        <div className="deal-stat-card">
          <FiCalendar size={20} className="deal-icon blue" />
          <div>
            <span className="deal-stat-value">{activeRes.length}</span>
            <span className="deal-stat-label">Active Reservations</span>
          </div>
        </div>
        <div className="deal-stat-card">
          <FiDollarSign size={20} className="deal-icon amber" />
          <div>
            <span className="deal-stat-value">{pendingSales.length}</span>
            <span className="deal-stat-label">Pending Payments</span>
          </div>
        </div>
        <div className="deal-stat-card">
          <FiCheckCircle size={20} className="deal-icon emerald" />
          <div>
            <span className="deal-stat-value">{completedSales.length}</span>
            <span className="deal-stat-label">Completed Sales</span>
          </div>
        </div>
      </div>

      <div className="page-tabs">
        <button
          className={`tab-btn ${activeTab === 'reservations' ? 'active' : ''}`}
          onClick={() => setActiveTab('reservations')}
        >
          Reservations ({filteredReservations.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'completed' ? 'active' : ''}`}
          onClick={() => setActiveTab('completed')}
        >
          Completed Sales ({completedSales.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'pending' ? 'active' : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          Pending ({pendingSales.length})
        </button>
      </div>

      <div className="page-toolbar">
        <div className="search-box">
          <FiSearch size={18} />
          <input
            type="text"
            placeholder="Search deals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {activeTab === 'reservations' && (
        <>
          {filteredReservations.length === 0 ? (
            <div className="empty-state">
              <FiCalendar size={48} />
              <h3>No reservations</h3>
              <p>Browse layouts to reserve plots for customers</p>
              <button className="btn-primary" onClick={() => navigate('/layouts')}>
                Browse Layouts
              </button>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Layout</th>
                    <th>Plot #</th>
                    <th>Advance</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReservations.map((r) => (
                    <tr key={r._id}>
                      <td className="td-bold">{r.customer?.name || '—'}</td>
                      <td>{r.layout?.name || '—'}</td>
                      <td>{r.plot?.plotNumber || '—'}</td>
                      <td>${r.advanceAmount?.toLocaleString() || 0}</td>
                      <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}</td>
                      <td><span className={`status-pill ${r.status}`}>{r.status}</span></td>
                      <td>
                        {r.layout?._id && (
                          <button
                            className="btn-table-action view"
                            onClick={() => navigate(`/layouts/${r.layout._id}`)}
                          >
                            <FiEye size={14} /> View Layout
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === 'completed' && (
        <>
          {completedSales.length === 0 ? (
            <div className="empty-state">
              <FiCheckCircle size={48} />
              <h3>No completed sales yet</h3>
              <p>Sales will appear here once fully paid</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Layout</th>
                    <th>Plot #</th>
                    <th>Total</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {completedSales.map((s) => (
                    <tr key={s._id}>
                      <td className="td-bold">{s.customer?.name || '—'}</td>
                      <td>{s.layout?.name || '—'}</td>
                      <td>{s.plot?.plotNumber || '—'}</td>
                      <td>${s.totalPrice?.toLocaleString() || 0}</td>
                      <td>{s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === 'pending' && (
        <>
          {pendingSales.length === 0 ? (
            <div className="empty-state">
              <FiDollarSign size={48} />
              <h3>No pending payments</h3>
              <p>All payments are up to date</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Layout</th>
                    <th>Plot #</th>
                    <th>Total</th>
                    <th>Paid</th>
                    <th>Balance</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingSales.map((s) => {
                    const paid = s.payments?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0;
                    const bal = (s.totalPrice || 0) - paid;
                    return (
                      <tr key={s._id}>
                        <td className="td-bold">{s.customer?.name || '—'}</td>
                        <td>{s.layout?.name || '—'}</td>
                        <td>{s.plot?.plotNumber || '—'}</td>
                        <td>${s.totalPrice?.toLocaleString() || 0}</td>
                        <td>${paid.toLocaleString()}</td>
                        <td style={{ color: '#ef4444', fontWeight: 600 }}>${bal.toLocaleString()}</td>
                        <td><span className={`status-pill ${s.paymentStatus}`}>{s.paymentStatus}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MyDeals;
