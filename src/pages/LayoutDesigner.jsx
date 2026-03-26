import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MapContainer, TileLayer, FeatureGroup, useMap } from 'react-leaflet';
import { EditControl } from 'react-leaflet-draw';
import L from 'leaflet';
import {
  FiLayers,
  FiEye,
  FiEyeOff,
  FiTrash2,
  FiDownload,
  FiUpload,
  FiSearch,
  FiMaximize2,
  FiZoomIn,
  FiZoomOut,
  FiSave,
  FiChevronLeft,
  FiMap,
  FiGlobe,
} from 'react-icons/fi';
import {
  useGetLayoutQuery,
  useCreateLayoutMutation,
  useUpdateLayoutMutation,
} from '../store/layoutApiSlice';
import { useGetCompaniesQuery } from '../store/companyApiSlice';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { MAP_TILES } from '../utils/mapConfig';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';
import './LayoutDesigner.css';

// Fix Leaflet default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const LAYER_TYPES = {
  boundary: { label: 'Layout Boundary', color: '#ef4444', weight: 3, dashArray: null, fillColor: '#ef4444', fillOpacity: 0.08 },
  road: { label: 'Internal Roads', color: '#6b7280', weight: 4, dashArray: null },
  water: { label: 'Water Pipeline', color: '#3b82f6', weight: 3, dashArray: '10, 6' },
  drainage: { label: 'Drainage Lines', color: '#a855f7', weight: 3, dashArray: '5, 5' },
  electricity: { label: 'Electricity Lines', color: '#f59e0b', weight: 2, dashArray: '8, 4, 2, 4' },
  park: { label: 'Parks & Common', color: '#22c55e', weight: 2, dashArray: null, fillColor: '#22c55e', fillOpacity: 0.3 },
  plot: { label: 'Plots', color: '#0f6b42', weight: 2, dashArray: null, fillColor: '#0f6b42', fillOpacity: 0.15 },
};

// Map backend type names to frontend keys and vice versa
const BACKEND_TO_FRONTEND = { water_pipeline: 'water', common_area: 'park' };
const FRONTEND_TO_BACKEND = { water: 'water_pipeline' };

const INDIA_CENTER = [20.5937, 78.9629];

// Search component for geocoding
function SearchControl() {
  const map = useMap();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  const handleSearch = async () => {
    if (!query.trim()) return;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=in&limit=5`
      );
      const data = await res.json();
      setResults(data);
    } catch {
      setResults([]);
    }
  };

  const goTo = (lat, lon, displayName) => {
    map.flyTo([parseFloat(lat), parseFloat(lon)], 16, { duration: 1.5 });
    setResults([]);
    setQuery(displayName.split(',')[0]);
  };

  return (
    <div className="map-search">
      <div className="map-search-input">
        <FiSearch size={16} />
        <input
          type="text"
          placeholder="Search location in India..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
      </div>
      {results.length > 0 && (
        <ul className="map-search-results">
          {results.map((r) => (
            <li key={r.place_id} onClick={() => goTo(r.lat, r.lon, r.display_name)}>
              {r.display_name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Map zoom controls
function ZoomControls() {
  const map = useMap();
  return (
    <div className="map-zoom-controls">
      <button onClick={() => map.zoomIn()} title="Zoom in"><FiZoomIn size={18} /></button>
      <button onClick={() => map.zoomOut()} title="Zoom out"><FiZoomOut size={18} /></button>
      <button onClick={() => map.setView(INDIA_CENTER, 5)} title="Reset view"><FiMaximize2 size={18} /></button>
    </div>
  );
}

// Load existing layout GeoJSON layers onto the map
function LoadExistingLayers({ layout, featureGroupRefs, onLayersLoaded }) {
  const map = useMap();
  const loaded = useRef(false);

  useEffect(() => {
    if (!layout || loaded.current) return;
    loaded.current = true;

    const loadedItems = {};

    // Load boundary
    if (layout.boundary?.coordinates) {
      const coords = layout.boundary.coordinates[0].map(([lng, lat]) => [lat, lng]);
      const polygon = L.polygon(coords, {
        color: LAYER_TYPES.boundary.color,
        weight: LAYER_TYPES.boundary.weight,
        fillColor: LAYER_TYPES.boundary.fillColor,
        fillOpacity: LAYER_TYPES.boundary.fillOpacity,
      });
      polygon._layerType = 'boundary';
      const fg = featureGroupRefs.current.boundary;
      if (fg) fg.addLayer(polygon);
      loadedItems.boundary = [polygon.toGeoJSON()];
      map.fitBounds(polygon.getBounds(), { padding: [50, 50] });
    }

    // Load infrastructure
    (layout.infrastructure || []).forEach((item) => {
      const frontendKey = BACKEND_TO_FRONTEND[item.type] || item.type;
      if (!LAYER_TYPES[frontendKey]) return;
      const cfg = LAYER_TYPES[frontendKey];
      const fg = featureGroupRefs.current[frontendKey];
      if (!fg) return;

      let layer;
      if (item.geometry.type === 'LineString') {
        const coords = item.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        layer = L.polyline(coords, { color: cfg.color, weight: cfg.weight, dashArray: cfg.dashArray });
      } else if (item.geometry.type === 'Polygon') {
        const coords = item.geometry.coordinates[0].map(([lng, lat]) => [lat, lng]);
        layer = L.polygon(coords, {
          color: cfg.color, weight: cfg.weight,
          fillColor: cfg.fillColor || cfg.color, fillOpacity: cfg.fillOpacity || 0.3,
        });
        if (frontendKey === 'park') {
          layer.bindTooltip(item.label || 'Park', { permanent: true, direction: 'center', className: 'park-label' });
        }
      }
      if (layer) {
        layer._layerType = frontendKey;
        fg.addLayer(layer);
        if (!loadedItems[frontendKey]) loadedItems[frontendKey] = [];
        const geoJSON = layer.toGeoJSON();
        // Preserve road metadata for round-tripping
        if (frontendKey === 'road') {
          geoJSON.properties = { ...geoJSON.properties, roadWidth: item.roadWidth || 15, roadLabel: item.roadLabel || '' };
        }
        loadedItems[frontendKey].push(geoJSON);
      }
    });

    // Load plots
    (layout.plots || []).forEach((plot) => {
      const coords = plot.geometry.coordinates[0].map(([lng, lat]) => [lat, lng]);
      const cfg = LAYER_TYPES.plot;
      const polygon = L.polygon(coords, {
        color: cfg.color, weight: cfg.weight,
        fillColor: cfg.fillColor || cfg.color, fillOpacity: cfg.fillOpacity || 0.15,
      });
      polygon._layerType = 'plot';
      polygon._plotData = plot;
      polygon.bindTooltip(plot.plotNumber || 'Plot', { permanent: true, direction: 'center', className: 'plot-label' });
      const fg = featureGroupRefs.current.plot;
      if (fg) fg.addLayer(polygon);
      if (!loadedItems.plot) loadedItems.plot = [];
      loadedItems.plot.push(polygon.toGeoJSON());
    });

    onLayersLoaded(loadedItems, layout.plots?.length || 0);
  }, [layout, featureGroupRefs, map, onLayersLoaded]);

  return null;
}

const LayoutDesigner = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const { data: existingLayout, isLoading: isLoadingLayout } = useGetLayoutQuery(id, { skip: !id });
  const [createLayout, { isLoading: isCreating }] = useCreateLayoutMutation();
  const [updateLayout, { isLoading: isUpdating }] = useUpdateLayoutMutation();
  const isSaving = isCreating || isUpdating;

  const { user, ROLES } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [mapStyle, setMapStyle] = useState('default');
  const tileConfig = mapStyle === 'satellite' ? MAP_TILES.satellite : (isDark ? MAP_TILES.dark : MAP_TILES.light);
  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN;
  const { data: companies = [] } = useGetCompaniesQuery(undefined, { skip: !isSuperAdmin });
  const [layoutName, setLayoutName] = useState('');
  const [layoutMeta, setLayoutMeta] = useState({
    company: '',
    state: '',
    city: '',
    totalLandSize: '',
    description: '',
  });
  const [showMetaPanel, setShowMetaPanel] = useState(!isEditMode);
  const [activeLayer, setActiveLayer] = useState('boundary');
  const [layerVisibility, setLayerVisibility] = useState(
    Object.fromEntries(Object.keys(LAYER_TYPES).map((k) => [k, true]))
  );
  const [drawnItems, setDrawnItems] = useState({});
  const [showPanel, setShowPanel] = useState(true);
  const [plotCount, setPlotCount] = useState(0);
  const [saveMessage, setSaveMessage] = useState('');
  const [roadConfig, setRoadConfig] = useState({ roadWidth: 15, roadLabel: '' });
  const featureGroupRefs = useRef({});
  const existingPlotsRef = useRef([]);

  useEffect(() => {
    if (existingLayout) {
      setLayoutName(existingLayout.name || '');
      setLayoutMeta({
        company: existingLayout.company?._id || existingLayout.company || '',
        state: existingLayout.state || '',
        city: existingLayout.city || '',
        totalLandSize: existingLayout.totalLandSize || '',
        description: existingLayout.description || '',
      });
    }
  }, [existingLayout]);

  useEffect(() => {
    setPlotCount(drawnItems.plot?.length || 0);
  }, [drawnItems]);

  const handleLayersLoaded = useCallback((items, plotLen) => {
    setDrawnItems(items);
    setPlotCount(plotLen);
    if (existingLayout?.plots) existingPlotsRef.current = existingLayout.plots;
  }, [existingLayout]);

  const getDrawOptions = useCallback(() => {
    const config = LAYER_TYPES[activeLayer];
    const shapeOptions = {
      color: config.color,
      weight: config.weight,
      dashArray: config.dashArray,
      fillColor: config.fillColor || config.color,
      fillOpacity: config.fillOpacity || 0,
    };
    const isAreaType = ['park', 'plot', 'boundary'].includes(activeLayer);

    return {
      draw: {
        polygon: isAreaType ? { shapeOptions } : false,
        rectangle: activeLayer === 'plot' ? { shapeOptions } : false,
        polyline: !isAreaType ? { shapeOptions } : false,
        circle: activeLayer === 'park' ? { shapeOptions } : false,
        circlemarker: false,
        marker: false,
      },
      edit: { remove: true },
    };
  }, [activeLayer]);

  const handleCreated = useCallback((e) => {
    const layer = e.layer;
    layer._layerType = activeLayer;

    if (activeLayer === 'plot') {
      const newCount = (drawnItems.plot?.length || 0) + 1;
      layer.bindTooltip(`P-${String(newCount).padStart(3, '0')}`, {
        permanent: true, direction: 'center', className: 'plot-label',
      });
    }
    if (activeLayer === 'park') {
      layer.bindTooltip('Park', { permanent: true, direction: 'center', className: 'park-label' });
    }

    const geoJSON = layer.toGeoJSON();
    if (activeLayer === 'road') {
      geoJSON.properties = { ...geoJSON.properties, roadWidth: roadConfig.roadWidth, roadLabel: roadConfig.roadLabel };
    }

    setDrawnItems((prev) => ({
      ...prev,
      [activeLayer]: [...(prev[activeLayer] || []), geoJSON],
    }));
  }, [activeLayer, drawnItems, roadConfig]);

  const handleDeleted = useCallback((e) => {
    e.layers.eachLayer((layer) => {
      const type = layer._layerType || activeLayer;
      setDrawnItems((prev) => {
        const items = prev[type] || [];
        return { ...prev, [type]: items.slice(0, -1) };
      });
    });
  }, [activeLayer]);

  const toggleLayer = (key) => {
    setLayerVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const clearAllLayers = () => {
    Object.values(featureGroupRefs.current).forEach((fg) => { if (fg) fg.clearLayers(); });
    setDrawnItems({});
    existingPlotsRef.current = [];
  };

  // Build backend-compatible payload from drawn GeoJSON items
  const buildPayload = useCallback((map) => {
    const center = map.getCenter();

    // Boundary
    let boundary = null;
    if (drawnItems.boundary?.length) {
      const geo = drawnItems.boundary[0];
      boundary = geo.geometry || geo;
    }

    // Infrastructure
    const infrastructure = [];
    ['road', 'water', 'drainage', 'electricity', 'park'].forEach((key) => {
      (drawnItems[key] || []).forEach((item, idx) => {
        const geometry = item.geometry || item;
        const backendType = FRONTEND_TO_BACKEND[key] || key;
        const cfg = LAYER_TYPES[key];
        const entry = {
          type: backendType,
          label: item.properties?.roadLabel || `${cfg.label} ${idx + 1}`,
          geometry,
          style: { color: cfg.color, weight: cfg.weight },
        };
        if (key === 'road') {
          entry.roadWidth = item.properties?.roadWidth || 15;
          entry.roadLabel = item.properties?.roadLabel || '';
        }
        infrastructure.push(entry);
      });
    });

    // Plots - merge with existing plot metadata (status, price, etc.)
    const plots = (drawnItems.plot || []).map((item, idx) => {
      const geometry = item.geometry || item;
      const existing = existingPlotsRef.current[idx];
      return {
        plotNumber: existing?.plotNumber || `P-${String(idx + 1).padStart(3, '0')}`,
        geometry,
        status: existing?.status || 'available',
        price: existing?.price,
        area: existing?.area,
        dimensions: existing?.dimensions,
        facing: existing?.facing,
      };
    });

    const payload = {
      name: layoutName || 'Untitled Layout',
      state: layoutMeta.state,
      city: layoutMeta.city,
      totalLandSize: layoutMeta.totalLandSize,
      description: layoutMeta.description,
      boundary,
      center: { lat: center.lat, lng: center.lng },
      zoom: map.getZoom(),
      infrastructure,
      plots,
    };

    // Attach company — super_admin picks from dropdown, others auto-assigned by backend
    if (layoutMeta.company) {
      payload.company = layoutMeta.company;
    }

    return payload;
  }, [drawnItems, layoutName, layoutMeta]);

  const handleSave = async () => {
    if (!layoutName.trim()) {
      setSaveMessage('Please enter a layout name');
      return void setTimeout(() => setSaveMessage(''), 3000);
    }
    if (!drawnItems.boundary?.length) {
      setSaveMessage('Please draw a layout boundary first');
      return void setTimeout(() => setSaveMessage(''), 3000);
    }

    const anyFg = Object.values(featureGroupRefs.current).find((fg) => fg?._map);
    const map = anyFg?._map;
    if (!map) return;

    const payload = buildPayload(map);

    try {
      if (isEditMode) {
        await updateLayout({ id, ...payload }).unwrap();
        setSaveMessage('Layout updated!');
      } else {
        const result = await createLayout(payload).unwrap();
        setSaveMessage('Layout saved!');
        navigate(`/layout-designer/${result._id}`, { replace: true });
      }
    } catch (err) {
      setSaveMessage(err?.data?.message || 'Failed to save');
    }
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const exportLayout = () => {
    const blob = new Blob([JSON.stringify(drawnItems, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${layoutName || 'layout'}-design.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importLayout = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try { setDrawnItems(JSON.parse(ev.target.result)); }
        catch { alert('Invalid layout file'); }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const totalItems = Object.values(drawnItems).reduce((sum, arr) => sum + (arr?.length || 0), 0);

  if (isLoadingLayout) {
    return <div className="layout-designer"><div className="designer-loading">Loading layout...</div></div>;
  }

  return (
    <div className="layout-designer">
      {/* Header Bar */}
      <div className="designer-header">
        <div className="designer-header-left">
          <button className="designer-btn" onClick={() => navigate('/layouts')}>
            <FiChevronLeft size={16} />
            <span>Back</span>
          </button>
          <input
            type="text"
            className="layout-name-input"
            placeholder="Layout name..."
            value={layoutName}
            onChange={(e) => setLayoutName(e.target.value)}
          />
          <div className="designer-stats">
            <span className="stat-chip">{plotCount} Plots</span>
            <span className="stat-chip">{totalItems} Items</span>
          </div>
        </div>
        <div className="designer-header-right">
          {saveMessage && <span className="save-message">{saveMessage}</span>}
          <button className="designer-icon-btn" onClick={importLayout} title="Import layout JSON">
            <FiUpload size={16} />
          </button>
          <button className="designer-icon-btn" onClick={exportLayout} title="Export layout JSON">
            <FiDownload size={16} />
          </button>
          <button className="designer-icon-btn danger" onClick={clearAllLayers} title="Clear all layers">
            <FiTrash2 size={16} />
          </button>
          <div className="header-divider" />
          <button className="designer-btn save-btn" onClick={handleSave} disabled={isSaving}>
            <FiSave size={16} /><span>{isSaving ? 'Saving...' : 'Save Layout'}</span>
          </button>
          <button className={`designer-icon-btn ${showPanel ? 'active' : ''}`} onClick={() => setShowPanel(!showPanel)} title="Toggle layers panel">
            <FiLayers size={16} />
          </button>
        </div>
      </div>

      {/* Layout Meta Panel */}
      {showMetaPanel && (
        <div className="designer-meta-panel">
          <div className="meta-fields">
            {isSuperAdmin && (
              <div className="meta-field">
                <label>Company *</label>
                <select
                  value={layoutMeta.company}
                  onChange={(e) => setLayoutMeta({ ...layoutMeta, company: e.target.value })}
                >
                  <option value="">-- Select Company --</option>
                  {companies.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="meta-field">
              <label>State</label>
              <input
                type="text"
                value={layoutMeta.state}
                onChange={(e) => setLayoutMeta({ ...layoutMeta, state: e.target.value })}
                placeholder="e.g. Telangana"
              />
            </div>
            <div className="meta-field">
              <label>City</label>
              <input
                type="text"
                value={layoutMeta.city}
                onChange={(e) => setLayoutMeta({ ...layoutMeta, city: e.target.value })}
                placeholder="e.g. Hyderabad"
              />
            </div>
            <div className="meta-field">
              <label>Total Land Size</label>
              <input
                type="text"
                value={layoutMeta.totalLandSize}
                onChange={(e) => setLayoutMeta({ ...layoutMeta, totalLandSize: e.target.value })}
                placeholder="e.g. 50 acres"
              />
            </div>
            <div className="meta-field wide">
              <label>Description</label>
              <input
                type="text"
                value={layoutMeta.description}
                onChange={(e) => setLayoutMeta({ ...layoutMeta, description: e.target.value })}
                placeholder="Brief description of the layout"
              />
            </div>
          </div>
          <button className="meta-toggle-btn" onClick={() => setShowMetaPanel(false)}>
            Hide Details
          </button>
        </div>
      )}
      {!showMetaPanel && (
        <button className="meta-show-btn" onClick={() => setShowMetaPanel(true)}>
          Show Layout Details
        </button>
      )}

      <div className="designer-body">
        {/* Layer Selection Toolbar */}
        <div className="layer-toolbar">
          <span className="toolbar-label">Draw as:</span>
          {Object.entries(LAYER_TYPES).map(([key, config]) => (
            <button
              key={key}
              className={`layer-tool-btn ${activeLayer === key ? 'active' : ''}`}
              onClick={() => setActiveLayer(key)}
              style={{ '--layer-color': config.color }}
              title={config.label}
            >
              <span className="layer-color-dot" style={{ background: config.color }}></span>
              <span>{config.label}</span>
            </button>
          ))}
        </div>

        {/* Road Config Panel (when drawing roads) */}
        {activeLayer === 'road' && (
          <div className="road-config-bar">
            <div className="road-config-field">
              <label>Width (m)</label>
              <input
                type="number"
                min="3"
                max="60"
                value={roadConfig.roadWidth}
                onChange={(e) => setRoadConfig({ ...roadConfig, roadWidth: Number(e.target.value) || 15 })}
              />
            </div>
            <div className="road-config-field">
              <label>Road Label</label>
              <input
                type="text"
                value={roadConfig.roadLabel}
                onChange={(e) => setRoadConfig({ ...roadConfig, roadLabel: e.target.value })}
                placeholder={`${roadConfig.roadWidth}-MT WIDE ROAD`}
              />
            </div>
          </div>
        )}

        {/* Map Container */}
        <div className="map-wrapper">
          <MapContainer center={INDIA_CENTER} zoom={5} maxZoom={22} className="design-map" zoomControl={false}>
            <TileLayer
              attribution={tileConfig.attribution}
              url={tileConfig.url}
              key={`${theme}-${mapStyle}`}
              maxZoom={tileConfig.maxZoom || 20}
              maxNativeZoom={tileConfig.maxZoom || 20}
            />
            {tileConfig.labels && (
              <TileLayer url={tileConfig.labels} key={`labels-${mapStyle}`} maxZoom={tileConfig.maxZoom || 20} maxNativeZoom={tileConfig.maxZoom || 20} />
            )}
            <SearchControl />
            <ZoomControls />

            {existingLayout && (
              <LoadExistingLayers
                layout={existingLayout}
                featureGroupRefs={featureGroupRefs}
                onLayersLoaded={handleLayersLoaded}
              />
            )}

            <FeatureGroup ref={(ref) => { featureGroupRefs.current[activeLayer] = ref; }}>
              <EditControl
                key={activeLayer}
                position="topright"
                onCreated={handleCreated}
                onDeleted={handleDeleted}
                {...getDrawOptions()}
              />
            </FeatureGroup>
          </MapContainer>

          {/* Map Style Switcher */}
          <div className="designer-map-style-switcher">
            <button
              className={`map-style-toggle ${mapStyle === 'default' ? 'active' : ''}`}
              onClick={() => setMapStyle('default')}
              title="Map View"
            >
              <FiMap size={15} />
              <span>Map</span>
            </button>
            <button
              className={`map-style-toggle ${mapStyle === 'satellite' ? 'active' : ''}`}
              onClick={() => setMapStyle('satellite')}
              title="Satellite View"
            >
              <FiGlobe size={15} />
              <span>Satellite</span>
            </button>
          </div>

          {/* Active Layer Indicator */}
          <div className="active-layer-badge" style={{ '--badge-color': LAYER_TYPES[activeLayer].color }}>
            <span className="badge-dot" style={{ background: LAYER_TYPES[activeLayer].color }}></span>
            Drawing: {LAYER_TYPES[activeLayer].label}
          </div>
        </div>

        {/* Side Panel */}
        {showPanel && (
          <div className="layer-panel">
            <div className="panel-header"><h3>Layers</h3></div>
            <div className="panel-layers">
              {Object.entries(LAYER_TYPES).map(([key, config]) => {
                const count = drawnItems[key]?.length || 0;
                return (
                  <div key={key} className={`panel-layer-item ${activeLayer === key ? 'active' : ''}`} onClick={() => setActiveLayer(key)}>
                    <div className="layer-item-left">
                      <span className="layer-swatch" style={{
                        background: config.fillOpacity ? config.color : 'transparent',
                        borderColor: config.color,
                        borderStyle: config.dashArray ? 'dashed' : 'solid',
                      }}></span>
                      <span className="layer-name">{config.label}</span>
                    </div>
                    <div className="layer-item-right">
                      <span className="layer-count">{count}</span>
                      <button className="layer-toggle" onClick={(e) => { e.stopPropagation(); toggleLayer(key); }}
                        title={layerVisibility[key] ? 'Hide' : 'Show'}>
                        {layerVisibility[key] ? <FiEye size={14} /> : <FiEyeOff size={14} />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="panel-legend">
              <h4>Legend</h4>
              <div className="legend-items">
                {Object.entries(LAYER_TYPES).map(([key, config]) => (
                  <div key={key} className="legend-item">
                    <span className="legend-line" style={{
                      background: config.fillOpacity ? config.color : 'transparent',
                      borderBottom: `3px ${config.dashArray ? 'dashed' : 'solid'} ${config.color}`,
                    }}></span>
                    <span>{config.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LayoutDesigner;
