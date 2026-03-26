import { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  Tooltip,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import {
  FiMap,
  FiLayers,
  FiMaximize2,
  FiMinimize2,
  FiSearch,
  FiX,
  FiEye,
  FiEdit2,
  FiChevronRight,
} from 'react-icons/fi';
import { useGetLayoutsQuery } from '../store/layoutApiSlice';
import { useTheme } from '../context/ThemeContext';
import { MAP_TILES, STATUS_COLORS, getInfraStyle, getPlotStyle } from '../utils/mapConfig';
import 'leaflet/dist/leaflet.css';
import './DashboardMap.css';

// Fit map to show all layouts
function FitAllBounds({ layouts }) {
  const map = useMap();
  useEffect(() => {
    if (!layouts?.length) return;
    const allCoords = [];
    layouts.forEach((layout) => {
      if (layout.boundary?.coordinates?.[0]) {
        layout.boundary.coordinates[0].forEach(([lng, lat]) => {
          allCoords.push([lat, lng]);
        });
      }
    });
    if (allCoords.length > 0) {
      const bounds = L.latLngBounds(allCoords);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 18 });
    }
  }, [layouts, map]);
  return null;
}

// Fit map to a single layout
function FitLayoutBounds({ layout }) {
  const map = useMap();
  useEffect(() => {
    if (!layout?.boundary?.coordinates?.[0]) return;
    const coords = layout.boundary.coordinates[0].map(([lng, lat]) => [lat, lng]);
    if (coords.length > 0) {
      map.fitBounds(coords, { padding: [60, 60], maxZoom: 21 });
    }
  }, [layout, map]);
  return null;
}

const DashboardMap = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { data: layouts = [], isLoading } = useGetLayoutsQuery();

  const [mapStyle, setMapStyle] = useState('satellite');
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedLayoutId, setSelectedLayoutId] = useState(null);
  const [hoveredPlotId, setHoveredPlotId] = useState(null);
  const [selectedPlot, setSelectedPlot] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPanel, setShowPanel] = useState(true);

  const selectedLayout = useMemo(
    () => layouts.find((l) => l._id === selectedLayoutId),
    [layouts, selectedLayoutId]
  );

  const filteredLayouts = useMemo(
    () =>
      layouts.filter(
        (l) =>
          l.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          l.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          l.state?.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    [layouts, searchTerm]
  );

  const globalStats = useMemo(() => {
    let total = 0, available = 0, reserved = 0, sold = 0;
    layouts.forEach((l) => {
      (l.plots || []).forEach((p) => {
        total++;
        if (p.status === 'available') available++;
        else if (p.status === 'reserved') reserved++;
        else if (p.status === 'sold') sold++;
      });
    });
    return { total, available, reserved, sold, layouts: layouts.length };
  }, [layouts]);

  const tileConfig = useMemo(() => {
    if (mapStyle === 'satellite') return MAP_TILES.satellite;
    return isDark ? MAP_TILES.dark : MAP_TILES.light;
  }, [mapStyle, isDark]);

  const getPlotCenter = useCallback((geometry) => {
    if (!geometry?.coordinates?.[0]) return null;
    const coords = geometry.coordinates[0];
    let latSum = 0, lngSum = 0;
    coords.forEach(([lng, lat]) => {
      latSum += lat;
      lngSum += lng;
    });
    return [latSum / coords.length, lngSum / coords.length];
  }, []);

  const onPlotEachFeature = useCallback(
    (plot, layoutId) => (feature, layer) => {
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
        click: () => {
          setSelectedPlot({ ...plot, layoutId });
        },
      });
    },
    [isDark]
  );

  const getLayoutPlotStats = (layout) => {
    const plots = layout.plots || [];
    return {
      total: plots.length,
      available: plots.filter((p) => p.status === 'available').length,
      reserved: plots.filter((p) => p.status === 'reserved').length,
      sold: plots.filter((p) => p.status === 'sold').length,
    };
  };

  if (isLoading) {
    return (
      <div className="dashboard-map-loading">
        <div className="spinner" />
        <p>Loading map data...</p>
      </div>
    );
  }

  return (
    <div className={`dashboard-map-wrapper ${isExpanded ? 'expanded' : ''}`}>
      {/* Global Stats Bar */}
      <div className="dmap-stats-bar">
        <div className="dmap-stat">
          <span className="dmap-stat-num">{globalStats.layouts}</span>
          <span className="dmap-stat-lbl">Layouts</span>
        </div>
        <div className="dmap-stat">
          <span className="dmap-stat-num">{globalStats.total}</span>
          <span className="dmap-stat-lbl">Total Plots</span>
        </div>
        <div className="dmap-stat available">
          <span className="dmap-stat-num">{globalStats.available}</span>
          <span className="dmap-stat-lbl">Available</span>
        </div>
        <div className="dmap-stat reserved">
          <span className="dmap-stat-num">{globalStats.reserved}</span>
          <span className="dmap-stat-lbl">Reserved</span>
        </div>
        <div className="dmap-stat sold">
          <span className="dmap-stat-num">{globalStats.sold}</span>
          <span className="dmap-stat-lbl">Sold</span>
        </div>
      </div>

      {/* Map Container */}
      <div className="dmap-container">
        <MapContainer
          center={[20.5937, 78.9629]}
          zoom={5}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
          zoomControl={false}
        >
          <TileLayer
            url={tileConfig.url}
            attribution={tileConfig.attribution}
            maxZoom={tileConfig.maxZoom || 22}
            maxNativeZoom={tileConfig.maxZoom || 22}
          />
          {tileConfig.labels && (
            <TileLayer
              url={tileConfig.labels}
              maxZoom={tileConfig.maxZoom || 22}
              maxNativeZoom={tileConfig.maxZoom || 22}
            />
          )}

          {/* Fit bounds */}
          {selectedLayout ? (
            <FitLayoutBounds layout={selectedLayout} />
          ) : (
            <FitAllBounds layouts={layouts} />
          )}

          {/* Render all layouts or just the selected one */}
          {(selectedLayout ? [selectedLayout] : layouts).map((layout) => (
            <LayoutOverlay
              key={layout._id}
              layout={layout}
              isDark={isDark}
              hoveredPlotId={hoveredPlotId}
              onPlotEachFeature={onPlotEachFeature}
              getPlotCenter={getPlotCenter}
              isSelected={layout._id === selectedLayoutId}
            />
          ))}
        </MapContainer>

        {/* Map Controls */}
        <div className="dmap-controls">
          <button
            className={`dmap-ctrl-btn ${mapStyle === 'satellite' ? 'active' : ''}`}
            onClick={() => setMapStyle('satellite')}
            title="Satellite"
          >
            <FiLayers size={16} />
          </button>
          <button
            className={`dmap-ctrl-btn ${mapStyle === 'default' ? 'active' : ''}`}
            onClick={() => setMapStyle('default')}
            title="Map"
          >
            <FiMap size={16} />
          </button>
          <button
            className="dmap-ctrl-btn"
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? <FiMinimize2 size={16} /> : <FiMaximize2 size={16} />}
          </button>
        </div>

        {/* Legend */}
        <div className="dmap-legend">
          {Object.entries(STATUS_COLORS).map(([key, val]) => (
            <div key={key} className="dmap-legend-item">
              <span className="dmap-legend-dot" style={{ background: val.color }} />
              <span>{val.label}</span>
            </div>
          ))}
        </div>

        {/* Layout Panel */}
        <div className={`dmap-panel ${showPanel ? 'open' : ''}`}>
          <div className="dmap-panel-toggle" onClick={() => setShowPanel(!showPanel)}>
            <FiChevronRight
              size={16}
              style={{ transform: showPanel ? 'rotate(180deg)' : 'none' }}
            />
          </div>
          {showPanel && (
            <div className="dmap-panel-content">
              <div className="dmap-panel-header">
                <h3>Layouts</h3>
                {selectedLayoutId && (
                  <button
                    className="dmap-panel-clear"
                    onClick={() => {
                      setSelectedLayoutId(null);
                      setSelectedPlot(null);
                    }}
                  >
                    Show All
                  </button>
                )}
              </div>
              <div className="dmap-search">
                <FiSearch size={14} />
                <input
                  type="text"
                  placeholder="Search layouts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button className="dmap-search-clear" onClick={() => setSearchTerm('')}>
                    <FiX size={12} />
                  </button>
                )}
              </div>
              <div className="dmap-layout-list">
                {filteredLayouts.map((layout) => {
                  const stats = getLayoutPlotStats(layout);
                  return (
                    <div
                      key={layout._id}
                      className={`dmap-layout-item ${selectedLayoutId === layout._id ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedLayoutId(
                          selectedLayoutId === layout._id ? null : layout._id
                        );
                        setSelectedPlot(null);
                      }}
                    >
                      <div className="dmap-layout-item-top">
                        <span className="dmap-layout-name">{layout.name || 'Untitled'}</span>
                        <span className="dmap-layout-count">{stats.total} plots</span>
                      </div>
                      {(layout.city || layout.state) && (
                        <span className="dmap-layout-loc">
                          {[layout.city, layout.state].filter(Boolean).join(', ')}
                        </span>
                      )}
                      <div className="dmap-layout-bar">
                        {stats.available > 0 && (
                          <div
                            className="dmap-bar-seg available"
                            style={{ flex: stats.available }}
                          />
                        )}
                        {stats.reserved > 0 && (
                          <div
                            className="dmap-bar-seg reserved"
                            style={{ flex: stats.reserved }}
                          />
                        )}
                        {stats.sold > 0 && (
                          <div className="dmap-bar-seg sold" style={{ flex: stats.sold }} />
                        )}
                        {stats.total === 0 && (
                          <div className="dmap-bar-seg empty" style={{ flex: 1 }} />
                        )}
                      </div>
                      <div className="dmap-layout-actions">
                        <button
                          className="dmap-action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/layouts/${layout._id}`);
                          }}
                        >
                          <FiEye size={12} /> View
                        </button>
                        <button
                          className="dmap-action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/layout-designer/${layout._id}`);
                          }}
                        >
                          <FiEdit2 size={12} /> Edit
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredLayouts.length === 0 && (
                  <p className="dmap-empty">No layouts found</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Selected Plot Info Popup */}
        {selectedPlot && (
          <div className="dmap-plot-popup">
            <button className="dmap-popup-close" onClick={() => setSelectedPlot(null)}>
              <FiX size={14} />
            </button>
            <div className="dmap-popup-header">
              <strong>Plot {selectedPlot.plotNumber}</strong>
              <span className={`dmap-popup-status ${selectedPlot.status}`}>
                {selectedPlot.status}
              </span>
            </div>
            {selectedPlot.area && (
              <div className="dmap-popup-row">
                Area: <strong>{selectedPlot.area} sq ft</strong>
              </div>
            )}
            {selectedPlot.dimensions && (
              <div className="dmap-popup-row">
                Size: <strong>{selectedPlot.dimensions}</strong>
              </div>
            )}
            {(selectedPlot.finalPrice || selectedPlot.basePrice) && (
              <div className="dmap-popup-row price">
                Price: <strong>${(selectedPlot.finalPrice || selectedPlot.basePrice)?.toLocaleString()}</strong>
              </div>
            )}
            {selectedPlot.facing && (
              <div className="dmap-popup-row">
                Facing: <strong style={{ textTransform: 'capitalize' }}>{selectedPlot.facing}</strong>
              </div>
            )}
            <button
              className="dmap-popup-view-btn"
              onClick={() => navigate(`/layouts/${selectedPlot.layoutId}`)}
            >
              <FiEye size={13} /> View Layout
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// Sub-component: renders a single layout's boundary, infrastructure, and plots
const LayoutOverlay = ({
  layout,
  isDark,
  hoveredPlotId,
  onPlotEachFeature,
  getPlotCenter,
  isSelected,
}) => {
  return (
    <>
      {/* Boundary */}
      {layout.boundary && (
        <GeoJSON
          data={layout.boundary}
          style={{
            ...getInfraStyle('boundary', isDark),
            weight: isSelected ? 4 : 2,
            fillOpacity: isSelected ? 0.1 : 0.05,
          }}
        />
      )}

      {/* Infrastructure */}
      {layout.infrastructure?.map((item, i) => (
        <GeoJSON
          key={`infra-${layout._id}-${i}`}
          data={item.geometry}
          style={getInfraStyle(item.type, isDark)}
        />
      ))}

      {/* Plots */}
      {layout.plots?.map((plot) => (
        <GeoJSON
          key={`plot-${plot._id}-${isDark}-${hoveredPlotId === plot._id}`}
          data={plot.geometry}
          style={getPlotStyle(plot.status, isDark, hoveredPlotId === plot._id)}
          onEachFeature={onPlotEachFeature(plot, layout._id)}
        >
          <Tooltip
            permanent
            direction="center"
            className="plot-number-tooltip"
          >
            {plot.plotNumber}
          </Tooltip>
        </GeoJSON>
      ))}
    </>
  );
};

export default DashboardMap;
