import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FiArrowLeft,
  FiEdit2,
  FiSave,
  FiSearch,
  FiGrid,
  FiX,
} from 'react-icons/fi';
import {
  useGetLayoutQuery,
  useUpdatePlotMutation,
} from '../store/layoutApiSlice';
import './PlotConfig.css';

const FACING_OPTIONS = [
  { value: 'north', label: 'North' },
  { value: 'south', label: 'South' },
  { value: 'east', label: 'East' },
  { value: 'west', label: 'West' },
  { value: 'north-east', label: 'North-East' },
  { value: 'north-west', label: 'North-West' },
  { value: 'south-east', label: 'South-East' },
  { value: 'south-west', label: 'South-West' },
];

const PLOT_TYPES = [
  { value: 'regular', label: 'Regular' },
  { value: 'corner', label: 'Corner' },
  { value: 'park_facing', label: 'Park Facing' },
  { value: 'main_road_facing', label: 'Main Road Facing' },
];

const PlotConfig = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: layout, isLoading } = useGetLayoutQuery(id);
  const [updatePlot, { isLoading: isSaving }] = useUpdatePlotMutation();
  const [editingPlot, setEditingPlot] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [search, setSearch] = useState('');
  const [saveMsg, setSaveMsg] = useState('');

  const plots = layout?.plots || [];
  const filtered = plots.filter(
    (p) =>
      String(p.plotNumber).includes(search) ||
      p.facing?.toLowerCase().includes(search.toLowerCase()) ||
      p.plotType?.toLowerCase().includes(search.toLowerCase())
  );

  const getFacingLabel = (val) => FACING_OPTIONS.find((f) => f.value === val)?.label || val || '—';
  const getTypeLabel = (val) => PLOT_TYPES.find((t) => t.value === val)?.label || val || '—';

  const startEdit = (plot) => {
    setEditingPlot(plot._id);
    setEditForm({
      plotNumber: plot.plotNumber || '',
      area: plot.area || '',
      length: plot.length || '',
      width: plot.width || '',
      facing: plot.facing || '',
      plotType: plot.plotType || 'regular',
      features: plot.features?.join(', ') || '',
    });
  };

  const saveEdit = async () => {
    try {
      const payload = {
        layoutId: id,
        plotId: editingPlot,
        plotNumber: editForm.plotNumber,
        facing: editForm.facing,
        plotType: editForm.plotType || 'regular',
      };

      if (editForm.area) payload.area = Number(editForm.area);
      if (editForm.length) payload.length = Number(editForm.length);
      if (editForm.width) payload.width = Number(editForm.width);
      if (editForm.length && editForm.width) {
        payload.dimensions = `${editForm.length}x${editForm.width}`;
      }
      if (editForm.features) {
        payload.features = editForm.features.split(',').map((f) => f.trim()).filter(Boolean);
      }

      console.log('PATCH payload:', JSON.stringify(payload, null, 2));
      await updatePlot(payload).unwrap();
      setEditingPlot(null);
      setSaveMsg('Plot updated!');
      setTimeout(() => setSaveMsg(''), 2000);
    } catch (err) {
      console.error('Failed to update plot:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading plots...</p>
      </div>
    );
  }

  return (
    <div className="plot-config-page">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="icon-btn" onClick={() => navigate(`/layouts/${id}`)}>
            <FiArrowLeft size={18} />
          </button>
          <div>
            <h1 className="page-title">Plot Configuration</h1>
            <p className="page-subtitle">{layout?.name} — {plots.length} plots</p>
          </div>
        </div>
        {saveMsg && <span className="save-message">{saveMsg}</span>}
      </div>

      <div className="page-toolbar">
        <div className="search-box">
          <FiSearch size={18} />
          <input
            type="text"
            placeholder="Search by plot number, facing, type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="result-count">{filtered.length} plots</span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <FiGrid size={48} />
          <h3>No plots found</h3>
          <p>Draw plots on the Layout Designer first</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Plot #</th>
                <th>Area (sq ft)</th>
                <th>L x W (ft)</th>
                <th>Facing</th>
                <th>Type</th>
                <th>Status</th>
                <th>Features</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((plot) => (
                <tr key={plot._id}>
                  {editingPlot === plot._id ? (
                    <>
                      <td>
                        <input
                          className="table-input"
                          value={editForm.plotNumber}
                          onChange={(e) => setEditForm({ ...editForm, plotNumber: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          className="table-input"
                          type="number"
                          value={editForm.area}
                          onChange={(e) => setEditForm({ ...editForm, area: e.target.value })}
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                          <input
                            className="table-input small"
                            type="number"
                            value={editForm.length}
                            onChange={(e) => setEditForm({ ...editForm, length: e.target.value })}
                            placeholder="L"
                          />
                          <span>x</span>
                          <input
                            className="table-input small"
                            type="number"
                            value={editForm.width}
                            onChange={(e) => setEditForm({ ...editForm, width: e.target.value })}
                            placeholder="W"
                          />
                        </div>
                      </td>
                      <td>
                        <select
                          className="table-select"
                          value={editForm.facing}
                          onChange={(e) => setEditForm({ ...editForm, facing: e.target.value })}
                        >
                          <option value="">--</option>
                          {FACING_OPTIONS.map((f) => (
                            <option key={f.value} value={f.value}>{f.label}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          className="table-select"
                          value={editForm.plotType}
                          onChange={(e) => setEditForm({ ...editForm, plotType: e.target.value })}
                        >
                          {PLOT_TYPES.map((t) => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span className={`status-pill ${plot.status}`}>{plot.status}</span>
                      </td>
                      <td>
                        <input
                          className="table-input"
                          value={editForm.features}
                          onChange={(e) => setEditForm({ ...editForm, features: e.target.value })}
                          placeholder="comma separated"
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="icon-btn" onClick={saveEdit} disabled={isSaving}>
                            <FiSave size={14} />
                          </button>
                          <button className="icon-btn" onClick={() => setEditingPlot(null)}>
                            <FiX size={14} />
                          </button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="td-bold">{plot.plotNumber || '—'}</td>
                      <td>{plot.area || '—'}</td>
                      <td>
                        {plot.length && plot.width
                          ? `${plot.length} x ${plot.width}`
                          : '—'}
                      </td>
                      <td>{getFacingLabel(plot.facing)}</td>
                      <td>{getTypeLabel(plot.plotType)}</td>
                      <td>
                        <span className={`status-pill ${plot.status}`}>{plot.status}</span>
                      </td>
                      <td>
                        {plot.features?.length > 0 ? (
                          <div className="table-tags">
                            {plot.features.map((f, i) => (
                              <span key={i} className="tag">{f}</span>
                            ))}
                          </div>
                        ) : '—'}
                      </td>
                      <td>
                        <button className="icon-btn" onClick={() => startEdit(plot)}>
                          <FiEdit2 size={14} />
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PlotConfig;
