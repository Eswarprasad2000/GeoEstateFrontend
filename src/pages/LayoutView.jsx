import { useState, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FiArrowLeft,
  FiMapPin,
  FiGrid,
  FiX,
  FiNavigation,
  FiEdit2,
  FiCalendar,
  FiDollarSign,
  FiCompass,
  FiMaximize,
  FiBookmark,
  FiPlus,
  FiTrash2,
  FiMap,
  FiSun,
  FiMoon,
  FiLayers,
} from 'react-icons/fi';
import { MapContainer, TileLayer, GeoJSON, Popup, useMap } from 'react-leaflet';
import { useAuth, ROLES } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  useGetLayoutQuery,
  useUpdateLayoutMutation,
  useAddLandmarkMutation,
  useDeleteLandmarkMutation,
  useAddAmenityMutation,
  useDeleteAmenityMutation,
} from '../store/layoutApiSlice';
import { MAP_TILES, STATUS_COLORS, getInfraStyle, getPlotStyle } from '../utils/mapConfig';
import 'leaflet/dist/leaflet.css';
import './LayoutView.css';

// Map style switcher overlay
function MapStyleSwitcher({ mapStyle, setMapStyle, isDark }) {
  return (
    <div className="map-style-switcher">
      <button
        className={`map-style-btn ${mapStyle === 'default' ? 'active' : ''}`}
        onClick={() => setMapStyle('default')}
        title="Default"
      >
        <FiMap size={14} />
      </button>
      <button
        className={`map-style-btn ${mapStyle === 'satellite' ? 'active' : ''}`}
        onClick={() => setMapStyle('satellite')}
        title="Satellite"
      >
        <FiLayers size={14} />
      </button>
    </div>
  );
}

// Floating legend
function MapLegend() {
  return (
    <div className="map-floating-legend">
      {Object.entries(STATUS_COLORS).map(([key, val]) => (
        <div key={key} className="floating-legend-item">
          <span className="floating-legend-dot" style={{ background: val.color }} />
          <span>{val.label}</span>
        </div>
      ))}
    </div>
  );
}

// Fit bounds on load
function FitBounds({ layout }) {
  const map = useMap();
  useMemo(() => {
    if (layout?.boundary?.coordinates?.[0]) {
      const coords = layout.boundary.coordinates[0].map(([lng, lat]) => [lat, lng]);
      if (coords.length > 0) {
        map.fitBounds(coords, { padding: [40, 40], maxZoom: 21 });
      }
    }
  }, [layout, map]);
  return null;
}

const LayoutView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { data: layout, isLoading } = useGetLayoutQuery(id);
  const [updateLayout] = useUpdateLayoutMutation();
  const [addLandmark] = useAddLandmarkMutation();
  const [deleteLandmark] = useDeleteLandmarkMutation();
  const [addAmenity] = useAddAmenityMutation();
  const [deleteAmenity] = useDeleteAmenityMutation();

  const [selectedPlot, setSelectedPlot] = useState(null);
  const [hoveredPlotId, setHoveredPlotId] = useState(null);
  const [mapStyle, setMapStyle] = useState('default');
  const [editingDescription, setEditingDescription] = useState(false);
  const [descDraft, setDescDraft] = useState('');
  const [landmarkForm, setLandmarkForm] = useState({ name: '', type: 'other', distance: '' });
  const [amenityInput, setAmenityInput] = useState('');
  const [showLandmarkForm, setShowLandmarkForm] = useState(false);

  const isSuperAdmin = hasRole([ROLES.SUPER_ADMIN]);
  const isAdmin = hasRole([ROLES.ADMIN]);
  const isSales = hasRole([ROLES.SALES]);
  const canManageDetails = isSuperAdmin || isAdmin;

  const mapCenter = useMemo(() => {
    if (!layout) return [20.5937, 78.9629];
    if (layout.center) {
      return Array.isArray(layout.center)
        ? [layout.center[1], layout.center[0]]
        : [layout.center.lat, layout.center.lng];
    }
    if (layout.boundary?.coordinates?.[0]?.[0]) {
      const [lng, lat] = layout.boundary.coordinates[0][0];
      return [lat, lng];
    }
    return [20.5937, 78.9629];
  }, [layout]);

  const plotStats = useMemo(() => {
    if (!layout?.plots) return { total: 0, available: 0, reserved: 0, sold: 0 };
    const plots = layout.plots;
    return {
      total: plots.length,
      available: plots.filter((p) => p.status === 'available').length,
      reserved: plots.filter((p) => p.status === 'reserved').length,
      sold: plots.filter((p) => p.status === 'sold').length,
    };
  }, [layout]);

  const tileConfig = useMemo(() => {
    if (mapStyle === 'satellite') return MAP_TILES.satellite;
    return isDark ? MAP_TILES.dark : MAP_TILES.light;
  }, [mapStyle, isDark]);

  const navigateToSite = () => {
    const [lat, lng] = mapCenter;
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
  };

  const handleSaveDescription = async () => {
    try {
      await updateLayout({ id, description: descDraft }).unwrap();
      setEditingDescription(false);
    } catch (err) {
      console.error('Failed to update description:', err);
    }
  };

  const handleAddLandmark = async (e) => {
    e.preventDefault();
    try {
      await addLandmark({ layoutId: id, name: landmarkForm.name, type: landmarkForm.type, distance: landmarkForm.distance }).unwrap();
      setLandmarkForm({ name: '', type: 'other', distance: '' });
      setShowLandmarkForm(false);
    } catch (err) {
      console.error('Failed to add landmark:', err);
    }
  };

  const handleDeleteLandmark = async (landmarkId) => {
    try { await deleteLandmark({ layoutId: id, landmarkId }).unwrap(); } catch (err) { console.error(err); }
  };

  const handleAddAmenity = async (e) => {
    e.preventDefault();
    if (!amenityInput.trim()) return;
    try { await addAmenity({ layoutId: id, name: amenityInput.trim() }).unwrap(); setAmenityInput(''); } catch (err) { console.error(err); }
  };

  const handleDeleteAmenity = async (amenityId) => {
    try { await deleteAmenity({ layoutId: id, amenityId }).unwrap(); } catch (err) { console.error(err); }
  };

  const onPlotEachFeature = useCallback((plot) => (feature, layer) => {
    layer.on({
      mouseover: () => {
        setHoveredPlotId(plot._id);
        layer.setStyle(getPlotStyle(plot.status, isDark, true));
        layer.bringToFront();
      },
      mouseout: () => {
        setHoveredPlotId(null);
        layer.setStyle(getPlotStyle(plot.status, isDark, false));
      },
      click: () => setSelectedPlot(plot),
    });
  }, [isDark]);

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading layout...</p>
      </div>
    );
  }

  if (!layout) {
    return (
      <div className="empty-state">
        <h3>Layout not found</h3>
        <button className="btn-primary" onClick={() => navigate('/layouts')}>Back to Layouts</button>
      </div>
    );
  }

  return (
    <div className="layout-view">
      {/* Header */}
      <div className="layout-view-header">
        <button className="icon-btn" onClick={() => navigate('/layouts')}>
          <FiArrowLeft size={18} />
        </button>
        <div className="layout-view-info">
          <h1>{layout.name || 'Untitled Layout'}</h1>
          {(layout.city || layout.state || layout.location) && (
            <span className="layout-location">
              <FiMapPin size={14} />
              {[layout.city, layout.state, layout.location].filter(Boolean).join(', ')}
            </span>
          )}
        </div>
        <div className="layout-view-actions">
          <button className="btn-primary btn-sm" onClick={() => navigate(`/layouts/${id}/3d`)} style={{ background: 'linear-gradient(135deg, #7c3aed, #2563eb)' }}>
            <FiLayers size={14} /> 3D View
          </button>
          <button className="btn-navigate" onClick={navigateToSite}>
            <FiNavigation size={14} />
            <span>Navigate</span>
          </button>
          {isSuperAdmin && (
            <>
              <button className="btn-secondary btn-sm" onClick={() => navigate(`/layouts/${id}/plots`)}>
                <FiGrid size={14} /> Plot Config
              </button>
              <button className="btn-secondary btn-sm" onClick={() => navigate(`/layouts/${id}/pricing`)}>
                <FiDollarSign size={14} /> Pricing
              </button>
              <button className="btn-primary btn-sm" onClick={() => navigate(`/layout-designer/${id}`)}>
                <FiEdit2 size={14} /> Edit Map
              </button>
            </>
          )}
          {isAdmin && !isSuperAdmin && (
            <button className="btn-secondary btn-sm" onClick={() => navigate(`/layouts/${id}/plots`)}>
              <FiGrid size={14} /> Manage Plots
            </button>
          )}
        </div>
      </div>

      {/* Stats Row */}
      <div className="layout-stats-row">
        <div className="layout-stat glass">
          <span className="layout-stat-value">{plotStats.total}</span>
          <span className="layout-stat-label">Total Plots</span>
        </div>
        <div className="layout-stat available glass">
          <div className="stat-glow" style={{ background: STATUS_COLORS.available.glow }} />
          <span className="layout-stat-value">{plotStats.available}</span>
          <span className="layout-stat-label">Available</span>
        </div>
        <div className="layout-stat reserved glass">
          <div className="stat-glow" style={{ background: STATUS_COLORS.reserved.glow }} />
          <span className="layout-stat-value">{plotStats.reserved}</span>
          <span className="layout-stat-label">Reserved</span>
        </div>
        <div className="layout-stat sold glass">
          <div className="stat-glow" style={{ background: STATUS_COLORS.sold.glow }} />
          <span className="layout-stat-value">{plotStats.sold}</span>
          <span className="layout-stat-label">Sold</span>
        </div>
        {layout.totalLandSize && (
          <div className="layout-stat glass">
            <span className="layout-stat-value">{layout.totalLandSize}</span>
            <span className="layout-stat-label">Land Size</span>
          </div>
        )}
      </div>

      {/* Map + Sidebar */}
      <div className={`layout-view-body ${isDark ? 'dark-map' : 'light-map'}`}>
        <div className="layout-map-container">
          <MapContainer
            center={mapCenter}
            zoom={17}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={true}
            zoomControl={false}
          >
            <TileLayer url={tileConfig.url} attribution={tileConfig.attribution} maxZoom={tileConfig.maxZoom || 20} maxNativeZoom={tileConfig.maxZoom || 20} />
            {tileConfig.labels && <TileLayer url={tileConfig.labels} maxZoom={tileConfig.maxZoom || 20} maxNativeZoom={tileConfig.maxZoom || 20} />}
            <FitBounds layout={layout} />

            {/* Infrastructure */}
            {layout.boundary && (
              <GeoJSON data={layout.boundary} style={getInfraStyle('boundary', isDark)} />
            )}
            {layout.infrastructure?.map((item, i) => (
              <GeoJSON key={`infra-${i}`} data={item.geometry} style={getInfraStyle(item.type, isDark)} />
            ))}

            {/* Plots with hover */}
            {layout.plots?.map((plot) => (
              <GeoJSON
                key={`${plot._id}-${isDark}-${hoveredPlotId === plot._id}`}
                data={plot.geometry}
                style={getPlotStyle(plot.status, isDark, hoveredPlotId === plot._id)}
                onEachFeature={onPlotEachFeature(plot)}
              >
                <Popup className="custom-popup">
                  <div className="popup-content">
                    <strong>Plot {plot.plotNumber}</strong>
                    <span className={`popup-status ${plot.status}`}>{plot.status}</span>
                    {plot.area && <span className="popup-detail">{plot.area} sq ft</span>}
                    {plot.finalPrice && <span className="popup-price">${plot.finalPrice.toLocaleString()}</span>}
                  </div>
                </Popup>
              </GeoJSON>
            ))}
          </MapContainer>

          {/* Map Overlays */}
          <MapStyleSwitcher mapStyle={mapStyle} setMapStyle={setMapStyle} isDark={isDark} />
          <MapLegend />

          {/* Plot count overlay */}
          <div className="map-plot-count">
            <span>{plotStats.available}</span> plots available
          </div>
        </div>

        {/* Plot Details Sidebar */}
        <div className={`plot-sidebar ${selectedPlot ? 'open' : ''}`}>
          {selectedPlot ? (
            <>
              <div className="plot-sidebar-header">
                <div>
                  <h3>Plot {selectedPlot.plotNumber}</h3>
                  <div className={`plot-status-badge ${selectedPlot.status}`}>
                    {selectedPlot.status}
                  </div>
                </div>
                <button className="icon-btn" onClick={() => setSelectedPlot(null)}>
                  <FiX size={18} />
                </button>
              </div>

              <div className="plot-details-list">
                {selectedPlot.area && (
                  <div className="plot-detail-row">
                    <div className="detail-icon-wrap"><FiMaximize size={14} /></div>
                    <span>Area</span>
                    <strong>{selectedPlot.area} sq ft</strong>
                  </div>
                )}
                {(selectedPlot.length && selectedPlot.width) && (
                  <div className="plot-detail-row">
                    <div className="detail-icon-wrap"><FiGrid size={14} /></div>
                    <span>Dimensions</span>
                    <strong>{selectedPlot.length} x {selectedPlot.width} ft</strong>
                  </div>
                )}
                {selectedPlot.facing && (
                  <div className="plot-detail-row">
                    <div className="detail-icon-wrap"><FiCompass size={14} /></div>
                    <span>Facing</span>
                    <strong style={{ textTransform: 'capitalize' }}>{selectedPlot.facing}</strong>
                  </div>
                )}
                {selectedPlot.plotType && (
                  <div className="plot-detail-row">
                    <div className="detail-icon-wrap"><FiBookmark size={14} /></div>
                    <span>Type</span>
                    <strong style={{ textTransform: 'capitalize' }}>{selectedPlot.plotType.replace(/_/g, ' ')}</strong>
                  </div>
                )}
                {(selectedPlot.finalPrice || selectedPlot.basePrice) && (
                  <div className="plot-detail-row price-row">
                    <div className="detail-icon-wrap"><FiDollarSign size={14} /></div>
                    <span>Price</span>
                    <strong>${(selectedPlot.finalPrice || selectedPlot.basePrice)?.toLocaleString()}</strong>
                  </div>
                )}
              </div>

              {selectedPlot.features?.length > 0 && (
                <div className="plot-features">
                  <h4>Features</h4>
                  <div className="entity-tags">
                    {selectedPlot.features.map((f, i) => (
                      <span key={i} className="tag">{f}</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="plot-sidebar-actions">
                {isSales && selectedPlot.status === 'available' && (
                  <button className="btn-reserve-plot" onClick={() => navigate(`/layouts/${id}/reserve/${selectedPlot._id}`)}>
                    <FiCalendar size={16} />
                    Reserve This Plot
                  </button>
                )}
                {canManageDetails && (
                  <button className="btn-secondary" style={{ width: '100%' }} onClick={() => navigate(`/layouts/${id}/plots`)}>
                    <FiEdit2 size={16} /> Edit Plot Details
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="plot-sidebar-empty">
              <div className="sidebar-empty-icon">
                <FiMapPin size={28} />
              </div>
              <p>Click on a plot to view details</p>
              <span className="sidebar-hint">Hover over plots to preview</span>
            </div>
          )}
        </div>
      </div>

      {/* Info Sections */}
      <div className="layout-info-section">
        <div className="dashboard-card">
          <div className="card-header">
            <h3>About This Layout</h3>
            {canManageDetails && !editingDescription && (
              <button className="icon-btn" onClick={() => { setDescDraft(layout.description || ''); setEditingDescription(true); }}>
                <FiEdit2 size={14} />
              </button>
            )}
          </div>
          {editingDescription ? (
            <div>
              <textarea value={descDraft} onChange={(e) => setDescDraft(e.target.value)} rows={4}
                className="desc-textarea" placeholder="Describe this layout..." />
              <div style={{ display: 'flex', gap: 8, marginTop: 10, justifyContent: 'flex-end' }}>
                <button className="btn-secondary btn-sm" onClick={() => setEditingDescription(false)}>Cancel</button>
                <button className="btn-primary btn-sm" onClick={handleSaveDescription}>Save</button>
              </div>
            </div>
          ) : (
            <p className="layout-description">{layout.description || (canManageDetails ? 'Click edit to add a description' : 'No description available')}</p>
          )}
        </div>

        <div className="dashboard-card">
          <div className="card-header">
            <h3>Nearby Landmarks</h3>
            {canManageDetails && <button className="icon-btn" onClick={() => setShowLandmarkForm(!showLandmarkForm)}><FiPlus size={14} /></button>}
          </div>
          {showLandmarkForm && canManageDetails && (
            <form onSubmit={handleAddLandmark} className="inline-add-form">
              <input type="text" value={landmarkForm.name} onChange={(e) => setLandmarkForm({ ...landmarkForm, name: e.target.value })} placeholder="e.g. City Hospital" required />
              <select value={landmarkForm.type} onChange={(e) => setLandmarkForm({ ...landmarkForm, type: e.target.value })} style={{ minWidth: 130 }}>
                <option value="other">-- Type --</option>
                <option value="school">School</option>
                <option value="hospital">Hospital</option>
                <option value="highway">Highway</option>
                <option value="railway_station">Railway Station</option>
                <option value="bus_stand">Bus Stand</option>
                <option value="airport">Airport</option>
                <option value="shopping_mall">Shopping Mall</option>
                <option value="temple">Temple</option>
                <option value="church">Church</option>
                <option value="mosque">Mosque</option>
              </select>
              <input type="text" value={landmarkForm.distance} onChange={(e) => setLandmarkForm({ ...landmarkForm, distance: e.target.value })} placeholder="e.g. 2 km" />
              <button type="submit" className="btn-primary btn-sm">Add</button>
            </form>
          )}
          {layout.landmarks?.length > 0 ? (
            <div className="landmark-list">
              {layout.landmarks.map((l) => (
                <div key={l._id || l.name} className="landmark-item">
                  <div>
                    <strong>{l.name}</strong>
                    {l.type && <span className="landmark-type">{l.type}</span>}
                    {l.distance && <span className="landmark-distance">{l.distance}</span>}
                  </div>
                  {canManageDetails && l._id && (
                    <button className="icon-btn danger" onClick={() => handleDeleteLandmark(l._id)}><FiTrash2 size={12} /></button>
                  )}
                </div>
              ))}
            </div>
          ) : <p className="empty-text">No landmarks added yet</p>}
        </div>

        <div className="dashboard-card">
          <div className="card-header"><h3>Amenities</h3></div>
          {canManageDetails && (
            <form onSubmit={handleAddAmenity} className="inline-add-form" style={{ marginBottom: 12 }}>
              <input type="text" value={amenityInput} onChange={(e) => setAmenityInput(e.target.value)} placeholder="e.g. 24/7 Security, Clubhouse..." />
              <button type="submit" className="btn-primary btn-sm">Add</button>
            </form>
          )}
          {layout.amenities?.length > 0 ? (
            <div className="entity-tags">
              {layout.amenities.map((a) => (
                <span key={a._id || a.name || a} className="tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {a.name || a}
                  {canManageDetails && a._id && (
                    <button onClick={() => handleDeleteAmenity(a._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: 0, display: 'flex' }}>
                      <FiX size={12} />
                    </button>
                  )}
                </span>
              ))}
            </div>
          ) : <p className="empty-text">No amenities added yet</p>}
        </div>
      </div>
    </div>
  );
};

export default LayoutView;
