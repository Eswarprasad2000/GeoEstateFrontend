import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text, Line, Html, Sky } from '@react-three/drei';
import * as THREE from 'three';
import { FiArrowLeft, FiMapPin, FiGrid, FiX, FiMaximize, FiCompass, FiBookmark, FiDollarSign, FiCalendar, FiEdit2, FiSearch, FiRotateCcw, FiLayers } from 'react-icons/fi';
import { useAuth, ROLES } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useGetLayoutQuery } from '../store/layoutApiSlice';
import { STATUS_COLORS } from '../utils/mapConfig';
import './Layout3DView.css';

// --- Geo Utilities ---
function geoCenter(boundary) {
  if (!boundary?.coordinates?.[0]) return { lat: 0, lng: 0 };
  const coords = boundary.coordinates[0];
  let lat = 0, lng = 0;
  for (const [lo, la] of coords) { lat += la; lng += lo; }
  return { lat: lat / coords.length, lng: lng / coords.length };
}

function geoToLocal(lat, lng, center) {
  const R = 6371000;
  const dLat = (lat - center.lat) * Math.PI / 180;
  const dLng = (lng - center.lng) * Math.PI / 180;
  const x = dLng * R * Math.cos(center.lat * Math.PI / 180);
  const z = -dLat * R;
  return [x, z];
}

function polygonToShape(coords, center) {
  const shape = new THREE.Shape();
  const points = coords.map(([lng, lat]) => geoToLocal(lat, lng, center));
  if (points.length < 3) return null;
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  return { shape, points };
}

function getShapeCenter(points) {
  let cx = 0, cz = 0;
  for (const [x, z] of points) { cx += x; cz += z; }
  return [cx / points.length, cz / points.length];
}

function getShapeArea(points) {
  let area = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    area += (points[j][0] + points[i][0]) * (points[j][1] - points[i][1]);
  }
  return Math.abs(area / 2);
}

// --- 3D Status Colors ---
const STATUS_3D = {
  available: { color: '#2196F3', emissive: '#1565C0', label: 'Available' },
  reserved: { color: '#FF9800', emissive: '#E65100', label: 'Reserved' },
  sold: { color: '#E91E63', emissive: '#880E4F', label: 'Sold' },
};

// --- Ground Plane ---
function Ground({ size = 500 }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color="#1a1a2e" roughness={0.9} />
    </mesh>
  );
}

// --- Boundary Wall (InstancedMesh for performance) ---
function BoundaryWall({ coords, center }) {
  const wallRef = useRef();
  const capRef = useRef();
  const pillarRef = useRef();

  const segments = useMemo(() => {
    if (!coords?.[0]) return [];
    const pts = coords[0].map(([lng, lat]) => {
      const [x, z] = geoToLocal(lat, lng, center);
      return new THREE.Vector3(x, 0, z);
    });
    if (pts.length < 3) return [];
    return pts.map((point, i) => {
      const next = pts[(i + 1) % pts.length];
      const mid = new THREE.Vector3().addVectors(point, next).multiplyScalar(0.5);
      const dir = new THREE.Vector3().subVectors(next, point);
      const len = dir.length();
      const angle = Math.atan2(dir.x, dir.z);
      return { mid, len, angle, corner: point };
    });
  }, [coords, center]);

  const wallH = 2.2;
  const wallT = 0.35;

  useEffect(() => {
    if (!segments.length) return;
    const obj = new THREE.Object3D();
    segments.forEach((seg, i) => {
      // Wall
      if (wallRef.current) {
        obj.position.set(seg.mid.x, wallH / 2, seg.mid.z);
        obj.rotation.set(0, seg.angle, 0);
        obj.scale.set(1, 1, seg.len);
        obj.updateMatrix();
        wallRef.current.setMatrixAt(i, obj.matrix);
      }
      // Cap
      if (capRef.current) {
        obj.position.set(seg.mid.x, wallH + 0.05, seg.mid.z);
        obj.rotation.set(0, seg.angle, 0);
        obj.scale.set(1, 1, seg.len);
        obj.updateMatrix();
        capRef.current.setMatrixAt(i, obj.matrix);
      }
      // Pillar at corner
      if (pillarRef.current) {
        obj.position.set(seg.corner.x, wallH / 2 + 0.15, seg.corner.z);
        obj.rotation.set(0, 0, 0);
        obj.scale.set(1, 1, 1);
        obj.updateMatrix();
        pillarRef.current.setMatrixAt(i, obj.matrix);
      }
    });
    if (wallRef.current) wallRef.current.instanceMatrix.needsUpdate = true;
    if (capRef.current) capRef.current.instanceMatrix.needsUpdate = true;
    if (pillarRef.current) pillarRef.current.instanceMatrix.needsUpdate = true;
  }, [segments, wallH]);

  if (!segments.length) return null;
  const n = segments.length;

  return (
    <group>
      <instancedMesh ref={wallRef} args={[null, null, n]} castShadow receiveShadow>
        <boxGeometry args={[wallT, wallH, 1]} />
        <meshStandardMaterial color="#d0d0d0" roughness={0.7} metalness={0.1} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[null, null, n]}>
        <boxGeometry args={[wallT + 0.1, 0.1, 1]} />
        <meshStandardMaterial color="#bdbdbd" roughness={0.5} metalness={0.2} />
      </instancedMesh>
      <instancedMesh ref={pillarRef} args={[null, null, n]} castShadow>
        <boxGeometry args={[0.6, wallH + 0.3, 0.6]} />
        <meshStandardMaterial color="#c0c0c0" roughness={0.6} metalness={0.15} />
      </instancedMesh>
    </group>
  );
}

// --- Road Segment ---
function RoadSegment({ infra, center }) {
  const { geometry, type: roadType, roadWidth: rw, roadLabel } = infra;

  const isRoad = roadType === 'road';
  const roadWidth = isRoad ? (rw || 15) : 2;
  const roadHeight = isRoad ? 0.15 : 0.05;
  const color = isRoad ? '#404040' : roadType === 'drainage' ? '#0288d1' : roadType === 'water_pipeline' ? '#1976d2' : '#fbc02d';
  const labelText = isRoad ? (roadLabel || `${rw || 15}-MT WIDE ROAD`) : '';

  const meshData = useMemo(() => {
    if (!geometry?.coordinates) return null;
    if (geometry.type === 'LineString') {
      const pts = geometry.coordinates.map(([lng, lat]) => {
        const [x, z] = geoToLocal(lat, lng, center);
        return new THREE.Vector3(x, 0, z);
      });
      return { type: 'line', points: pts };
    }
    if (geometry.type === 'Polygon') {
      const result = polygonToShape(geometry.coordinates[0], center);
      if (!result) return null;
      return { type: 'polygon', shape: result.shape, points: result.points };
    }
    return null;
  }, [geometry, center]);

  const totalMid = useMemo(() => {
    if (!isRoad || !meshData || meshData.type !== 'line' || meshData.points.length < 2) return null;
    let totalLen = 0;
    const segs = [];
    for (let i = 0; i < meshData.points.length - 1; i++) {
      const len = new THREE.Vector3().subVectors(meshData.points[i + 1], meshData.points[i]).length();
      segs.push({ len, idx: i });
      totalLen += len;
    }
    let half = totalLen / 2;
    for (const seg of segs) {
      if (half <= seg.len) {
        const t = half / seg.len;
        const p = meshData.points[seg.idx].clone().lerp(meshData.points[seg.idx + 1], t);
        const dir = new THREE.Vector3().subVectors(meshData.points[seg.idx + 1], meshData.points[seg.idx]);
        return { pos: p, angle: Math.atan2(dir.x, dir.z) };
      }
      half -= seg.len;
    }
    return null;
  }, [meshData, isRoad]);

  const polygonRoadData = useMemo(() => {
    if (!isRoad || !meshData || meshData.type !== 'polygon' || meshData.points.length < 4) return null;
    const edges = [];
    for (let i = 0; i < meshData.points.length - 1; i++) {
      const [x1, z1] = meshData.points[i];
      const [x2, z2] = meshData.points[i + 1];
      const len = Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2);
      edges.push({ x1, z1, x2, z2, len });
    }
    edges.sort((a, b) => b.len - a.len);
    const e1 = edges[0];
    const e2 = edges[1];
    const cs = [(e1.x1 + e2.x2) / 2, (e1.z1 + e2.z2) / 2];
    const ce = [(e1.x2 + e2.x1) / 2, (e1.z2 + e2.z1) / 2];
    const mid = [(cs[0] + ce[0]) / 2, (cs[1] + ce[1]) / 2];
    const angle = Math.atan2(ce[0] - cs[0], ce[1] - cs[1]);
    return { cs, ce, mid, angle };
  }, [meshData, isRoad]);

  if (!meshData) return null;

  if (meshData.type === 'line') {
    return (
      <group>
        {meshData.points.map((point, i) => {
          if (i >= meshData.points.length - 1) return null;
          const next = meshData.points[i + 1];
          const mid = new THREE.Vector3().addVectors(point, next).multiplyScalar(0.5);
          const dir = new THREE.Vector3().subVectors(next, point);
          const len = dir.length();
          const angle = Math.atan2(dir.x, dir.z);
          const perpX = Math.cos(angle) * roadWidth / 2;
          const perpZ = -Math.sin(angle) * roadWidth / 2;

          return (
            <group key={`rs-${i}`}>
              <mesh position={[mid.x, roadHeight / 2, mid.z]} rotation={[0, angle, 0]} receiveShadow>
                <boxGeometry args={[roadWidth, roadHeight, len + 0.1]} />
                <meshStandardMaterial color={color} roughness={0.95} />
              </mesh>
              {isRoad && (
                <>
                  <mesh position={[mid.x + perpX, roadHeight + 0.08, mid.z + perpZ]} rotation={[0, angle, 0]}>
                    <boxGeometry args={[0.4, 0.16, len + 0.1]} />
                    <meshStandardMaterial color="#9e9e9e" roughness={0.7} />
                  </mesh>
                  <mesh position={[mid.x - perpX, roadHeight + 0.08, mid.z - perpZ]} rotation={[0, angle, 0]}>
                    <boxGeometry args={[0.4, 0.16, len + 0.1]} />
                    <meshStandardMaterial color="#9e9e9e" roughness={0.7} />
                  </mesh>
                  <RoadMarkings start={point} end={next} angle={angle} roadWidth={roadWidth} />
                </>
              )}
            </group>
          );
        })}
        {isRoad && totalMid && labelText && (
          <RoadLabel position={[totalMid.pos.x, roadHeight + 0.03, totalMid.pos.z]} angle={totalMid.angle} text={labelText} roadWidth={roadWidth} />
        )}
      </group>
    );
  }

  if (meshData.type === 'polygon') {
    const isGreen = roadType === 'park' || roadType === 'common_area';
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, isRoad ? 0.15 : 0.02, 0]} receiveShadow>
          <extrudeGeometry args={[meshData.shape, { depth: isRoad ? 0.15 : 0.05, bevelEnabled: false }]} />
          <meshStandardMaterial color={isGreen ? '#2e7d32' : isRoad ? '#404040' : '#555'} roughness={isGreen ? 0.8 : 0.95} />
        </mesh>
        {isRoad && polygonRoadData && (
          <group>
            <PolygonRoadMarkings start={polygonRoadData.cs} end={polygonRoadData.ce} angle={polygonRoadData.angle} />
            <RoadLabel position={[polygonRoadData.mid[0], 0.18, polygonRoadData.mid[1]]} angle={polygonRoadData.angle} text={labelText} roadWidth={roadWidth} />
          </group>
        )}
        {isRoad && meshData.points.map(([x, z], i) => {
          if (i >= meshData.points.length - 1) return null;
          const [nx, nz] = meshData.points[i + 1];
          const mx = (x + nx) / 2, mz = (z + nz) / 2;
          const dx = nx - x, dz = nz - z;
          const len = Math.sqrt(dx * dx + dz * dz);
          return (
            <mesh key={`pc-${i}`} position={[mx, 0.23, mz]} rotation={[0, Math.atan2(dx, dz), 0]}>
              <boxGeometry args={[0.4, 0.16, len]} />
              <meshStandardMaterial color="#9e9e9e" roughness={0.7} />
            </mesh>
          );
        })}
      </group>
    );
  }

  return null;
}

// --- Road Label ---
function RoadLabel({ position, angle, text, roadWidth = 15 }) {
  if (!text) return null;
  return (
    <Text
      position={position}
      rotation={[-Math.PI / 2, 0, -angle + Math.PI]}
      fontSize={Math.min(roadWidth * 0.15, 2.5)}
      color="#ffffff"
      anchorX="center"
      anchorY="middle"
      fontWeight="bold"
      outlineWidth={0.06}
      outlineColor="#000000"
      letterSpacing={0.15}
    >
      {text}
    </Text>
  );
}

// --- Polygon Road Center Line ---
function PolygonRoadMarkings({ start, end, angle }) {
  const dashes = useMemo(() => {
    const [x1, z1] = start;
    const [x2, z2] = end;
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.sqrt(dx * dx + dz * dz);
    const ux = dx / len, uz = dz / len;
    const result = [];
    for (let d = 2; d < len - 2; d += 4) {
      result.push([x1 + ux * d, z1 + uz * d]);
    }
    return result;
  }, [start, end]);

  return (
    <group>
      {dashes.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.18, z]} rotation={[0, angle, 0]}>
          <boxGeometry args={[0.15, 0.02, 2]} />
          <meshStandardMaterial color="#fdd835" emissive="#fdd835" emissiveIntensity={0.3} />
        </mesh>
      ))}
    </group>
  );
}

// --- Road Markings (center dashed + edge lines) ---
function RoadMarkings({ start, end, angle, roadWidth = 15 }) {
  const data = useMemo(() => {
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const unit = dir.clone().normalize();
    const dashes = [];
    for (let d = 1; d < len - 1; d += 4) {
      dashes.push(start.clone().add(unit.clone().multiplyScalar(d + 1)));
    }
    const perp = new THREE.Vector3(-unit.z, 0, unit.x);
    const halfW = roadWidth / 2 - 0.4;
    return { dashes, perp, halfW, len };
  }, [start, end, roadWidth]);

  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

  return (
    <group>
      {data.dashes.map((pos, i) => (
        <mesh key={i} position={[pos.x, 0.16, pos.z]} rotation={[0, angle, 0]}>
          <boxGeometry args={[0.15, 0.02, 2]} />
          <meshStandardMaterial color="#fdd835" emissive="#fdd835" emissiveIntensity={0.3} />
        </mesh>
      ))}
      <mesh position={[mid.x + data.perp.x * data.halfW, 0.16, mid.z + data.perp.z * data.halfW]} rotation={[0, angle, 0]}>
        <boxGeometry args={[0.12, 0.02, data.len]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.15} />
      </mesh>
      <mesh position={[mid.x - data.perp.x * data.halfW, 0.16, mid.z - data.perp.z * data.halfW]} rotation={[0, angle, 0]}>
        <boxGeometry args={[0.12, 0.02, data.len]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.15} />
      </mesh>
    </group>
  );
}

// --- Plot 3D Mesh ---
function Plot3D({ plot, center, isSelected, isHovered, onHover, onSelect }) {
  const meshRef = useRef();
  const [animY, setAnimY] = useState(0);

  const plotData = useMemo(() => {
    if (!plot.geometry?.coordinates?.[0]) return null;
    const result = polygonToShape(plot.geometry.coordinates[0], center);
    if (!result) return null;
    const plotCenter = getShapeCenter(result.points);
    const area = plot.area || getShapeArea(result.points);
    return { ...result, center: plotCenter, area };
  }, [plot, center]);

  const statusColor = STATUS_3D[plot.status] || STATUS_3D.available;
  const height = 0.25;
  const selectedHeight = 2.0;
  const targetY = isSelected ? 0.3 : 0;

  useFrame((_, delta) => {
    if (meshRef.current) {
      const targetScale = isHovered && !isSelected ? 1.015 : 1;
      meshRef.current.scale.x = THREE.MathUtils.lerp(meshRef.current.scale.x, targetScale, delta * 8);
      meshRef.current.scale.z = THREE.MathUtils.lerp(meshRef.current.scale.z, targetScale, delta * 8);
    }
    setAnimY((prev) => THREE.MathUtils.lerp(prev, targetY, delta * 6));
  });

  if (!plotData) return null;

  const extrudeH = isSelected ? selectedHeight : height;

  return (
    <group position={[0, animY, 0]}>
      <mesh
        ref={meshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        castShadow
        receiveShadow
        onPointerOver={(e) => { e.stopPropagation(); onHover(plot._id); }}
        onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
        onClick={(e) => { e.stopPropagation(); onSelect(plot); }}
      >
        <extrudeGeometry args={[plotData.shape, { depth: extrudeH, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }]} />
        <meshStandardMaterial
          color={isSelected ? '#4FC3F7' : isHovered ? '#64B5F6' : statusColor.color}
          emissive={isSelected ? '#0288d1' : isHovered ? '#1976d2' : statusColor.emissive}
          emissiveIntensity={isSelected ? 0.4 : isHovered ? 0.25 : 0.1}
          roughness={0.4}
          metalness={0.1}
          transparent
          opacity={isSelected ? 1 : isHovered ? 0.95 : 0.85}
        />
      </mesh>

      {(isSelected || isHovered) && plotData.points.length > 2 && (
        <Line
          points={[...plotData.points.map(([x, z]) => [x, extrudeH + 0.1, z]), [plotData.points[0][0], extrudeH + 0.1, plotData.points[0][1]]]}
          color={isSelected ? '#00e5ff' : '#64B5F6'}
          lineWidth={isSelected ? 3 : 2}
        />
      )}

      <Text
        position={[plotData.center[0], extrudeH + 0.3, plotData.center[1]]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={Math.min(2, Math.sqrt(plotData.area) * 0.15)}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
        outlineWidth={0.08}
        outlineColor="#000000"
      >
        {plot.plotNumber}
      </Text>

      {(isSelected || isHovered) && (
        <Text
          position={[plotData.center[0], extrudeH + 0.3, plotData.center[1] + Math.sqrt(plotData.area) * 0.12]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={Math.min(1, Math.sqrt(plotData.area) * 0.08)}
          color="#b0bec5"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.04}
          outlineColor="#000000"
        >
          {plot.area ? `${plot.area.toFixed(2)} m²\n${(plot.area * 10.764).toFixed(2)} ft²` : ''}
        </Text>
      )}

      {isSelected && plot.length && plot.width && (
        <DimensionLabels plot={plot} plotData={plotData} height={extrudeH} />
      )}
    </group>
  );
}

// --- Dimension Labels ---
function DimensionLabels({ plot, plotData, height }) {
  const { points } = plotData;
  if (points.length < 4) return null;

  const edges = [];
  for (let i = 0; i < Math.min(points.length - 1, 4); i++) {
    const [x1, z1] = points[i];
    const [x2, z2] = points[i + 1];
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    const len = Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2);
    edges.push({ mx, mz, len, index: i });
  }
  edges.sort((a, b) => b.len - a.len);

  return (
    <group>
      {edges.slice(0, 4).map((edge, i) => {
        const isLong = i < 2;
        const val = isLong ? (plot.length || edge.len) : (plot.width || edge.len);
        const label = `${typeof val === 'number' ? val.toFixed(2) : val} m`;
        return (
          <Html key={`dim-${i}`} position={[edge.mx, height + 1.5, edge.mz]} center distanceFactor={80}>
            <div className="dimension-label">{label}</div>
          </Html>
        );
      })}
    </group>
  );
}

// --- Plot Partition Walls (InstancedMesh for performance) ---
function PlotPartitionWalls({ plots, center }) {
  const wallRef = useRef();
  const postRef = useRef();

  const { wallSegments, posts } = useMemo(() => {
    if (!plots?.length) return { wallSegments: [], posts: [] };
    const wallSegments = [];
    const postSet = new Map();

    plots.forEach((plot) => {
      if (!plot.geometry?.coordinates?.[0]) return;
      const pts = plot.geometry.coordinates[0].map(([lng, lat]) => {
        const [x, z] = geoToLocal(lat, lng, center);
        return new THREE.Vector3(x, 0, z);
      });

      for (let i = 0; i < pts.length - 1; i++) {
        const start = pts[i], end = pts[i + 1];
        const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
        const dir = new THREE.Vector3().subVectors(end, start);
        const len = dir.length();
        const angle = Math.atan2(dir.x, dir.z);
        wallSegments.push({ mid, len, angle });

        // Track unique corners for posts (round to 0.5m to deduplicate)
        const key1 = `${Math.round(start.x * 2)}:${Math.round(start.z * 2)}`;
        const key2 = `${Math.round(end.x * 2)}:${Math.round(end.z * 2)}`;
        if (!postSet.has(key1)) postSet.set(key1, start);
        if (!postSet.has(key2)) postSet.set(key2, end);
      }
    });

    return { wallSegments, posts: Array.from(postSet.values()) };
  }, [plots, center]);

  const wallH = 1.2;
  const wallT = 0.15;

  useEffect(() => {
    if (!wallSegments.length) return;
    const obj = new THREE.Object3D();

    // Set wall instances
    if (wallRef.current) {
      wallSegments.forEach((seg, i) => {
        obj.position.set(seg.mid.x, wallH / 2, seg.mid.z);
        obj.rotation.set(0, seg.angle, 0);
        obj.scale.set(1, 1, seg.len);
        obj.updateMatrix();
        wallRef.current.setMatrixAt(i, obj.matrix);
      });
      wallRef.current.instanceMatrix.needsUpdate = true;
    }

    // Set post instances
    if (postRef.current) {
      posts.forEach((pos, i) => {
        obj.position.set(pos.x, wallH / 2 + 0.05, pos.z);
        obj.rotation.set(0, 0, 0);
        obj.scale.set(1, 1, 1);
        obj.updateMatrix();
        postRef.current.setMatrixAt(i, obj.matrix);
      });
      postRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [wallSegments, posts, wallH]);

  if (!wallSegments.length) return null;

  return (
    <group>
      <instancedMesh ref={wallRef} args={[null, null, wallSegments.length]} castShadow>
        <boxGeometry args={[wallT, wallH, 1]} />
        <meshStandardMaterial color="#37474F" roughness={0.8} metalness={0.15} />
      </instancedMesh>
      <instancedMesh ref={postRef} args={[null, null, posts.length]} castShadow>
        <boxGeometry args={[0.25, wallH + 0.1, 0.25]} />
        <meshStandardMaterial color="#455A64" roughness={0.7} metalness={0.2} />
      </instancedMesh>
    </group>
  );
}

// --- Trees & Lights (InstancedMesh, hugely reduced count) ---
function SceneDecorations({ boundary, center, infrastructure }) {
  const trunkRef = useRef();
  const foliageRef = useRef();
  const poleRef = useRef();
  const lightBoxRef = useRef();

  const { treePositions, lightPositions } = useMemo(() => {
    if (!boundary?.coordinates?.[0]) return { treePositions: [], lightPositions: [] };

    const boundaryPts = boundary.coordinates[0].map(([lng, lat]) => geoToLocal(lat, lng, center));
    const trees = [];
    const lights = [];

    // Boundary trees (every 25m, sparser)
    for (let i = 0; i < boundaryPts.length - 1; i++) {
      const [x1, z1] = boundaryPts[i];
      const [x2, z2] = boundaryPts[i + 1];
      const dx = x2 - x1, dz = z2 - z1;
      const segLen = Math.sqrt(dx * dx + dz * dz);
      const steps = Math.floor(segLen / 25);
      const nx = -dz / segLen * 3, nz = dx / segLen * 3;

      for (let s = 0; s <= steps; s++) {
        const t = steps > 0 ? s / steps : 0;
        const x = x1 + dx * t, z = z1 + dz * t;
        trees.push([x + nx, 0, z + nz, 0.6 + (s * 17 % 7) * 0.06]); // deterministic scale
      }
    }

    // Road trees (every 30m)
    infrastructure?.forEach((infra) => {
      if (infra.type === 'road' && infra.geometry?.type === 'LineString') {
        const rw = infra.roadWidth || 15;
        const treeOff = rw / 2 + 2;
        const lightOff = rw / 2 + 1;
        const pts = infra.geometry.coordinates.map(([lng, lat]) => geoToLocal(lat, lng, center));
        for (let i = 0; i < pts.length - 1; i++) {
          const [x1, z1] = pts[i];
          const [x2, z2] = pts[i + 1];
          const dx = x2 - x1, dz = z2 - z1;
          const segLen = Math.sqrt(dx * dx + dz * dz);
          const nx = -dz / segLen, nz = dx / segLen;
          const steps = Math.floor(segLen / 30);

          for (let s = 0; s <= steps; s++) {
            const t = steps > 0 ? s / steps : 0;
            const x = x1 + dx * t, z = z1 + dz * t;
            trees.push([x + nx * treeOff, 0, z + nz * treeOff, 0.7 + (s * 13 % 5) * 0.06]);
            trees.push([x - nx * treeOff, 0, z - nz * treeOff, 0.65 + (s * 11 % 5) * 0.07]);

            if (s % 2 === 0) {
              lights.push([x + nx * lightOff, 0, z + nz * lightOff, Math.atan2(dx, dz)]);
              lights.push([x - nx * lightOff, 0, z - nz * lightOff, Math.atan2(dx, dz) + Math.PI]);
            }
          }
        }
      }
    });

    return { treePositions: trees, lightPositions: lights };
  }, [boundary, center, infrastructure]);

  useEffect(() => {
    const obj = new THREE.Object3D();

    // Trunks
    if (trunkRef.current && treePositions.length) {
      treePositions.forEach(([x, , z, s], i) => {
        obj.position.set(x, 1.2 * s, z);
        obj.rotation.set(0, 0, 0);
        obj.scale.set(s, s, s);
        obj.updateMatrix();
        trunkRef.current.setMatrixAt(i, obj.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
    }

    // Foliage
    if (foliageRef.current && treePositions.length) {
      treePositions.forEach(([x, , z, s], i) => {
        obj.position.set(x, 3.0 * s, z);
        obj.rotation.set(0, 0, 0);
        obj.scale.set(s, s, s);
        obj.updateMatrix();
        foliageRef.current.setMatrixAt(i, obj.matrix);
      });
      foliageRef.current.instanceMatrix.needsUpdate = true;
    }

    // Light poles
    if (poleRef.current && lightPositions.length) {
      lightPositions.forEach(([x, , z, rot], i) => {
        obj.position.set(x, 2.5, z);
        obj.rotation.set(0, rot, 0);
        obj.scale.set(1, 1, 1);
        obj.updateMatrix();
        poleRef.current.setMatrixAt(i, obj.matrix);
      });
      poleRef.current.instanceMatrix.needsUpdate = true;
    }

    // Light boxes
    if (lightBoxRef.current && lightPositions.length) {
      lightPositions.forEach(([x, , z, rot], i) => {
        const armX = Math.sin(rot) * 0.9;
        const armZ = Math.cos(rot) * 0.9;
        obj.position.set(x + armX, 4.7, z + armZ);
        obj.rotation.set(0, rot, 0);
        obj.scale.set(1, 1, 1);
        obj.updateMatrix();
        lightBoxRef.current.setMatrixAt(i, obj.matrix);
      });
      lightBoxRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [treePositions, lightPositions]);

  const nTrees = treePositions.length || 0;
  const nLights = lightPositions.length || 0;

  return (
    <group>
      {nTrees > 0 && (
        <>
          <instancedMesh ref={trunkRef} args={[null, null, nTrees]} castShadow>
            <cylinderGeometry args={[0.15, 0.2, 2.4, 6]} />
            <meshStandardMaterial color="#5D4037" roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={foliageRef} args={[null, null, nTrees]} castShadow>
            <sphereGeometry args={[1.5, 6, 5]} />
            <meshStandardMaterial color="#2E7D32" roughness={0.8} />
          </instancedMesh>
        </>
      )}
      {nLights > 0 && (
        <>
          <instancedMesh ref={poleRef} args={[null, null, nLights]}>
            <cylinderGeometry args={[0.06, 0.08, 5, 6]} />
            <meshStandardMaterial color="#37474F" metalness={0.8} roughness={0.3} />
          </instancedMesh>
          <instancedMesh ref={lightBoxRef} args={[null, null, nLights]}>
            <boxGeometry args={[0.4, 0.12, 0.2]} />
            <meshStandardMaterial color="#fff9c4" emissive="#fff176" emissiveIntensity={0.6} />
          </instancedMesh>
        </>
      )}
    </group>
  );
}

// --- Gate/Entry ---
function EntryGate({ boundary, center }) {
  const gatePos = useMemo(() => {
    if (!boundary?.coordinates?.[0]?.[0]) return [0, 0, 0];
    const [lng, lat] = boundary.coordinates[0][0];
    const [x, z] = geoToLocal(lat, lng, center);
    return [x, 0, z];
  }, [boundary, center]);

  return (
    <group position={gatePos}>
      <mesh position={[-2, 2, 0]} castShadow>
        <boxGeometry args={[0.8, 4, 0.8]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[2, 2, 0]} castShadow>
        <boxGeometry args={[0.8, 4, 0.8]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0, 4.2, 0]}>
        <boxGeometry args={[5, 0.5, 0.6]} />
        <meshStandardMaterial color="#fdd835" emissive="#f9a825" emissiveIntensity={0.3} metalness={0.4} roughness={0.3} />
      </mesh>
    </group>
  );
}

// --- Main 3D Scene ---
function Scene3D({ layout, selectedPlot, onSelectPlot, hoveredPlotId, onHoverPlot }) {
  const center = useMemo(() => geoCenter(layout.boundary), [layout.boundary]);
  const controlsRef = useRef();

  const cameraSetup = useMemo(() => {
    if (!layout.boundary?.coordinates?.[0]) return { position: [0, 80, 80], target: [0, 0, 0] };
    const pts = layout.boundary.coordinates[0].map(([lng, lat]) => geoToLocal(lat, lng, center));
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [x, z] of pts) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const extent = Math.max(maxX - minX, maxZ - minZ);
    const dist = extent * 0.9;
    return { position: [cx + dist * 0.3, dist * 0.6, cz + dist * 0.5], target: [cx, 0, cz] };
  }, [layout.boundary, center]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[100, 150, 80]}
        intensity={1.0}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-200}
        shadow-camera-right={200}
        shadow-camera-top={200}
        shadow-camera-bottom={-200}
      />
      <hemisphereLight skyColor="#87ceeb" groundColor="#1a1a2e" intensity={0.35} />

      <Sky sunPosition={[100, 50, 100]} turbidity={8} rayleigh={0.5} mieCoefficient={0.005} mieDirectionalG={0.8} />

      <OrbitControls
        ref={controlsRef}
        target={cameraSetup.target}
        maxPolarAngle={Math.PI / 2.1}
        minDistance={10}
        maxDistance={500}
        enableDamping
        dampingFactor={0.05}
      />

      <Ground size={1000} />

      {layout.boundary && (
        <BoundaryWall coords={layout.boundary.coordinates} center={center} />
      )}

      {layout.infrastructure?.map((infra, i) => (
        <RoadSegment key={`infra-${i}`} infra={infra} center={center} />
      ))}

      <PlotPartitionWalls plots={layout.plots} center={center} />

      {layout.plots?.map((plot) => (
        <Plot3D
          key={plot._id}
          plot={plot}
          center={center}
          isSelected={selectedPlot?._id === plot._id}
          isHovered={hoveredPlotId === plot._id}
          onHover={onHoverPlot}
          onSelect={onSelectPlot}
        />
      ))}

      <SceneDecorations
        boundary={layout.boundary}
        center={center}
        infrastructure={layout.infrastructure}
      />

      <EntryGate boundary={layout.boundary} center={center} />
    </>
  );
}

// --- Main Component ---
const Layout3DView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const { theme } = useTheme();
  const { data: layout, isLoading } = useGetLayoutQuery(id);

  const [selectedPlot, setSelectedPlot] = useState(null);
  const [hoveredPlotId, setHoveredPlotId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const isSuperAdmin = hasRole([ROLES.SUPER_ADMIN]);
  const isAdmin = hasRole([ROLES.ADMIN]);
  const isSales = hasRole([ROLES.SALES]);
  const canManageDetails = isSuperAdmin || isAdmin;

  const plotStats = useMemo(() => {
    if (!layout?.plots) return { total: 0, available: 0, reserved: 0, sold: 0 };
    return {
      total: layout.plots.length,
      available: layout.plots.filter((p) => p.status === 'available').length,
      reserved: layout.plots.filter((p) => p.status === 'reserved').length,
      sold: layout.plots.filter((p) => p.status === 'sold').length,
    };
  }, [layout]);

  const cameraSetup = useMemo(() => {
    if (!layout?.boundary?.coordinates?.[0]) return { position: [0, 80, 80] };
    const center = geoCenter(layout.boundary);
    const pts = layout.boundary.coordinates[0].map(([lng, lat]) => geoToLocal(lat, lng, center));
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [x, z] of pts) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const extent = Math.max(maxX - minX, maxZ - minZ);
    const dist = extent * 0.9;
    return { position: [cx + dist * 0.3, dist * 0.6, cz + dist * 0.5] };
  }, [layout]);

  const handleSelectPlot = useCallback((plot) => {
    setSelectedPlot((prev) => prev?._id === plot._id ? null : plot);
  }, []);

  const handleHoverPlot = useCallback((plotId) => {
    setHoveredPlotId(plotId);
  }, []);

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading 3D layout...</p>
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
    <div className="layout-3d-view">
      {/* Top Bar */}
      <div className="layout-3d-header">
        <div className="header-left">
          <button className="icon-btn glass-btn" onClick={() => navigate(`/layouts/${id}`)}>
            <FiArrowLeft size={18} />
          </button>
          <div className="layout-3d-title">
            <h1>{layout.name || 'Untitled Layout'}</h1>
            {(layout.city || layout.state) && (
              <span className="layout-3d-location">
                <FiMapPin size={12} />
                {[layout.city, layout.state].filter(Boolean).join(', ')}
              </span>
            )}
          </div>
        </div>
        <div className="header-right">
          <button className="btn-secondary btn-sm" onClick={() => navigate(`/layouts/${id}`)}>
            <FiGrid size={14} /> 2D View
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="layout-3d-stats">
        <div className="stat-pill total">
          <span className="stat-count">{plotStats.total}</span>
          <span>Total</span>
        </div>
        <div className="stat-pill available">
          <span className="stat-dot" style={{ background: STATUS_3D.available.color }} />
          <span className="stat-count">{plotStats.available}</span>
          <span>Available</span>
        </div>
        <div className="stat-pill reserved">
          <span className="stat-dot" style={{ background: STATUS_3D.reserved.color }} />
          <span className="stat-count">{plotStats.reserved}</span>
          <span>Reserved</span>
        </div>
        <div className="stat-pill sold">
          <span className="stat-dot" style={{ background: STATUS_3D.sold.color }} />
          <span className="stat-count">{plotStats.sold}</span>
          <span>Sold</span>
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="layout-3d-canvas-wrapper">
        <Canvas
          shadows
          camera={{ position: cameraSetup.position, fov: 50, near: 0.1, far: 2000 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.2 }}
          performance={{ min: 0.5 }}
        >
          <Scene3D
            layout={layout}
            selectedPlot={selectedPlot}
            onSelectPlot={handleSelectPlot}
            hoveredPlotId={hoveredPlotId}
            onHoverPlot={handleHoverPlot}
          />
        </Canvas>

        {/* Compass Overlay */}
        <div className="compass-overlay">
          <div className="compass-ring-ui">
            <span className="compass-label n">N</span>
            <span className="compass-label e">E</span>
            <span className="compass-label s">S</span>
            <span className="compass-label w">W</span>
            <div className="compass-inner">
              <div className="compass-arrow" />
            </div>
          </div>
        </div>

        {/* Search bar */}
        <div className="search-3d-bar">
          <FiSearch size={16} />
          <input
            type="text"
            placeholder='Search by number or try: "available plots"'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Toolbar */}
        <div className="toolbar-3d">
          <button className="toolbar-btn" title="Layers"><FiLayers size={18} /></button>
          <button className="toolbar-btn" title="Reset View"><FiRotateCcw size={18} /></button>
        </div>

        {/* Legend */}
        <div className="legend-3d">
          {Object.entries(STATUS_3D).map(([key, val]) => (
            <div key={key} className="legend-item">
              <span className="legend-dot" style={{ background: val.color }} />
              <span>{val.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Plot Detail Sidebar */}
      <div className={`plot-3d-sidebar ${selectedPlot ? 'open' : ''}`}>
        {selectedPlot ? (
          <>
            <div className="sidebar-3d-header">
              <div>
                <h3>Plot {selectedPlot.plotNumber}</h3>
                <div className={`status-badge-3d ${selectedPlot.status}`}>{selectedPlot.status}</div>
              </div>
              <button className="icon-btn" onClick={() => setSelectedPlot(null)}>
                <FiX size={18} />
              </button>
            </div>

            <div className="sidebar-3d-details">
              {selectedPlot.area && (
                <div className="detail-row-3d">
                  <FiMaximize size={14} />
                  <span>Area</span>
                  <strong>{selectedPlot.area} sq ft</strong>
                </div>
              )}
              {(selectedPlot.length && selectedPlot.width) && (
                <div className="detail-row-3d">
                  <FiGrid size={14} />
                  <span>Dimensions</span>
                  <strong>{selectedPlot.length} x {selectedPlot.width} ft</strong>
                </div>
              )}
              {selectedPlot.facing && (
                <div className="detail-row-3d">
                  <FiCompass size={14} />
                  <span>Facing</span>
                  <strong style={{ textTransform: 'capitalize' }}>{selectedPlot.facing}</strong>
                </div>
              )}
              {selectedPlot.plotType && (
                <div className="detail-row-3d">
                  <FiBookmark size={14} />
                  <span>Type</span>
                  <strong style={{ textTransform: 'capitalize' }}>{selectedPlot.plotType.replace(/_/g, ' ')}</strong>
                </div>
              )}
              {(selectedPlot.finalPrice || selectedPlot.basePrice) && (
                <div className="detail-row-3d price">
                  <FiDollarSign size={14} />
                  <span>Price</span>
                  <strong>${(selectedPlot.finalPrice || selectedPlot.basePrice)?.toLocaleString()}</strong>
                </div>
              )}
            </div>

            <div className="sidebar-3d-actions">
              {isSales && selectedPlot.status === 'available' && (
                <button className="btn-enquire" onClick={() => navigate(`/layouts/${id}/reserve/${selectedPlot._id}`)}>
                  <FiCalendar size={16} />
                  Enquire #{selectedPlot.plotNumber}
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
          <div className="sidebar-3d-empty">
            <FiMapPin size={28} />
            <p>Click on a plot to view details</p>
            <span>Hover over plots to preview</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default Layout3DView;
