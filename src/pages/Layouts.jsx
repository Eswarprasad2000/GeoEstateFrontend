import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiLayers,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiSearch,
  FiMapPin,
  FiGrid,
  FiEye,
  FiNavigation,
  FiBriefcase,
} from 'react-icons/fi';
import { useAuth, ROLES } from '../context/AuthContext';
import {
  useGetLayoutsQuery,
  useDeleteLayoutMutation,
} from '../store/layoutApiSlice';
import './Layouts.css';

const Layouts = () => {
  const navigate = useNavigate();
  const { hasRole, activeCompany, isMultiCompanySales, activeCompanyName } = useAuth();
  const companyParam = isMultiCompanySales && activeCompany ? { company: activeCompany } : undefined;
  const { data: layouts = [], isLoading } = useGetLayoutsQuery(companyParam);
  const [deleteLayout] = useDeleteLayoutMutation();
  const [search, setSearch] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const isSuperAdmin = hasRole([ROLES.SUPER_ADMIN]);

  const filtered = layouts.filter(
    (l) =>
      l.name?.toLowerCase().includes(search.toLowerCase()) ||
      l.location?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (id) => {
    try {
      await deleteLayout(id).unwrap();
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Failed to delete layout:', err);
    }
  };

  const navigateToSite = (layout) => {
    const center = layout.center || layout.boundary?.coordinates?.[0]?.[0];
    if (center) {
      const [lng, lat] = Array.isArray(center) ? center : [center.lng, center.lat];
      window.open(
        `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
        '_blank'
      );
    }
  };

  const getPlotStats = (layout) => {
    const plots = layout.plots || [];
    const available = plots.filter((p) => p.status === 'available').length;
    const reserved = plots.filter((p) => p.status === 'reserved').length;
    const sold = plots.filter((p) => p.status === 'sold').length;
    return { total: plots.length, available, reserved, sold };
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading layouts...</p>
      </div>
    );
  }

  return (
    <div className="layouts-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Layouts</h1>
          <p className="page-subtitle">Browse and manage all property layouts</p>
        </div>
        {isSuperAdmin && (
          <button className="btn-primary" onClick={() => navigate('/layout-designer')}>
            <FiPlus size={18} />
            <span>New Layout</span>
          </button>
        )}
      </div>

      <div className="page-toolbar">
        <div className="search-box">
          <FiSearch size={18} />
          <input
            type="text"
            placeholder="Search layouts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {isMultiCompanySales && (
          <span className="company-context-badge">
            <FiBriefcase size={14} />
            {activeCompanyName}
          </span>
        )}
        <span className="result-count">{filtered.length} layouts</span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <FiLayers size={48} />
          <h3>No layouts yet</h3>
          <p>
            {isSuperAdmin
              ? 'Create your first layout using the Layout Designer'
              : 'No layouts are available at the moment'}
          </p>
          {isSuperAdmin && (
            <button className="btn-primary" onClick={() => navigate('/layout-designer')}>
              <FiPlus size={18} />
              <span>New Layout</span>
            </button>
          )}
        </div>
      ) : (
        <div className="layouts-grid">
          {filtered.map((layout) => {
            const plotStats = getPlotStats(layout);
            return (
              <div key={layout._id} className="layout-card">
                <div className="layout-card-top">
                  <div className="layout-card-badge">
                    <FiLayers size={16} />
                    <span>{plotStats.total} plots</span>
                  </div>
                  <div className="entity-card-actions">
                    <button
                      className="icon-btn"
                      onClick={() => navigate(`/layouts/${layout._id}`)}
                      title="View"
                    >
                      <FiEye size={16} />
                    </button>
                    {isSuperAdmin && (
                      <>
                        <button
                          className="icon-btn"
                          onClick={() => navigate(`/layout-designer/${layout._id}`)}
                          title="Edit Map"
                        >
                          <FiEdit2 size={16} />
                        </button>
                        <button
                          className="icon-btn danger"
                          onClick={() => setDeleteConfirm(layout._id)}
                          title="Delete"
                        >
                          <FiTrash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <h3
                  className="layout-card-name"
                  onClick={() => navigate(`/layouts/${layout._id}`)}
                >
                  {layout.name || 'Untitled Layout'}
                </h3>

                {layout.company?.name && (
                  <div className="detail-row" style={{ marginTop: 4, marginBottom: 4 }}>
                    <FiBriefcase size={14} />
                    <span>{layout.company.name}</span>
                  </div>
                )}

                {layout.description && (
                  <p className="entity-desc">{layout.description}</p>
                )}

                {layout.location && (
                  <div className="detail-row">
                    <FiMapPin size={14} />
                    <span>{layout.location}</span>
                  </div>
                )}

                {layout.landSize && (
                  <div className="detail-row" style={{ marginTop: 6 }}>
                    <FiGrid size={14} />
                    <span>{layout.landSize}</span>
                  </div>
                )}

                <div className="plot-status-bar">
                  {plotStats.available > 0 && (
                    <div
                      className="status-segment available"
                      style={{ flex: plotStats.available }}
                      title={`${plotStats.available} available`}
                    />
                  )}
                  {plotStats.reserved > 0 && (
                    <div
                      className="status-segment reserved"
                      style={{ flex: plotStats.reserved }}
                      title={`${plotStats.reserved} reserved`}
                    />
                  )}
                  {plotStats.sold > 0 && (
                    <div
                      className="status-segment sold"
                      style={{ flex: plotStats.sold }}
                      title={`${plotStats.sold} sold`}
                    />
                  )}
                  {plotStats.total === 0 && (
                    <div className="status-segment empty" style={{ flex: 1 }} />
                  )}
                </div>
                <div className="plot-status-legend">
                  <span className="legend-item available">{plotStats.available} Available</span>
                  <span className="legend-item reserved">{plotStats.reserved} Reserved</span>
                  <span className="legend-item sold">{plotStats.sold} Sold</span>
                </div>

                <div className="layout-card-footer">
                  <button
                    className="btn-secondary btn-sm"
                    onClick={() => navigate(`/layouts/${layout._id}`)}
                  >
                    <FiEye size={14} />
                    View Details
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => navigateToSite(layout)}
                    title="Navigate to site"
                  >
                    <FiNavigation size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal confirm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Layout</h3>
            <p>This will permanently delete this layout and all its plots. Continue?</p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn-danger" onClick={() => handleDelete(deleteConfirm)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layouts;
