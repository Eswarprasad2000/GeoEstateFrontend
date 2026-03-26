// Premium map tile layers for light and dark themes
export const MAP_TILES = {
  light: {
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
  },
  satellite: {
    url: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
    labels: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png',
    attribution: '&copy; Google &copy; <a href="https://carto.com/">CARTO</a>',
    maxZoom: 22,
  },
};

// Plot status color system with glow effects
export const STATUS_COLORS = {
  available: {
    color: '#10b981',
    fill: '#10b981',
    glow: 'rgba(16, 185, 129, 0.35)',
    label: 'Available',
  },
  reserved: {
    color: '#f59e0b',
    fill: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.35)',
    label: 'Reserved',
  },
  sold: {
    color: '#ef4444',
    fill: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.35)',
    label: 'Sold',
  },
};

// Infrastructure layer styles — theme aware
export const getInfraStyle = (layerType, isDark) => {
  const styles = {
    boundary: {
      color: isDark ? '#a78bfa' : '#1a1a2e',
      weight: 3,
      fillOpacity: isDark ? 0.08 : 0.05,
      fillColor: isDark ? '#a78bfa' : '#1a1a2e',
      dashArray: '10,6',
    },
    road: {
      color: isDark ? '#94a3b8' : '#6b7280',
      weight: 4,
      fillOpacity: 0,
      lineCap: 'round',
      lineJoin: 'round',
    },
    water: {
      color: isDark ? '#60a5fa' : '#3b82f6',
      weight: 3,
      fillOpacity: 0.2,
      dashArray: '12,8',
    },
    water_pipeline: {
      color: isDark ? '#60a5fa' : '#3b82f6',
      weight: 3,
      fillOpacity: 0.2,
      dashArray: '12,8',
    },
    drainage: {
      color: isDark ? '#22d3ee' : '#06b6d4',
      weight: 2.5,
      dashArray: '6,6',
      fillOpacity: 0,
    },
    electricity: {
      color: isDark ? '#fbbf24' : '#f59e0b',
      weight: 2,
      dashArray: '8,4,2,4',
      fillOpacity: 0,
    },
    park: {
      color: isDark ? '#34d399' : '#10b981',
      weight: 2,
      fillColor: isDark ? '#34d399' : '#10b981',
      fillOpacity: isDark ? 0.2 : 0.25,
    },
    common_area: {
      color: isDark ? '#34d399' : '#10b981',
      weight: 2,
      fillColor: isDark ? '#34d399' : '#10b981',
      fillOpacity: isDark ? 0.2 : 0.25,
    },
  };
  return styles[layerType] || { color: isDark ? '#64748b' : '#666', weight: 1 };
};

// Plot style with hover-ready properties
export const getPlotStyle = (status, isDark, isHovered = false) => {
  const s = STATUS_COLORS[status] || STATUS_COLORS.available;
  return {
    color: s.color,
    weight: isHovered ? 3 : 2,
    fillColor: s.fill,
    fillOpacity: isHovered ? (isDark ? 0.5 : 0.45) : (isDark ? 0.35 : 0.3),
    ...(isHovered && {
      dashArray: '',
      className: 'plot-glow',
    }),
  };
};
