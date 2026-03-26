import { useState, useEffect, useRef } from 'react';
import {
  FiBriefcase,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiX,
  FiGlobe,
  FiPhone,
  FiMail,
  FiMapPin,
  FiSearch,
} from 'react-icons/fi';
import {
  useGetCompaniesQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useDeleteCompanyMutation,
} from '../store/companyApiSlice';
import './Companies.css';

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  website: '',
  address: '',
  city: '',
  state: '',
  country: '',
  location: null, // { type: 'Point', coordinates: [lng, lat] }
  description: '',
};

// Inline map picker using Leaflet via CDN-style dynamic import
function LocationPicker({ value, onChange }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const L = window.L;
    if (!L) return;

    const center = value?.coordinates
      ? [value.coordinates[1], value.coordinates[0]]
      : [20.5937, 78.9629];
    const zoom = value?.coordinates ? 14 : 5;

    const map = L.map(mapRef.current, {
      center,
      zoom,
      zoomControl: true,
    });

    L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
      maxZoom: 22,
      attribution: '&copy; Google',
    }).addTo(map);

    // Labels overlay
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png', {
      maxZoom: 22,
    }).addTo(map);

    if (value?.coordinates) {
      markerRef.current = L.marker(center, { draggable: true }).addTo(map);
      markerRef.current.on('dragend', () => {
        const pos = markerRef.current.getLatLng();
        reverseGeocode(pos.lat, pos.lng, onChange);
      });
    }

    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        markerRef.current = L.marker([lat, lng], { draggable: true }).addTo(map);
        markerRef.current.on('dragend', () => {
          const pos = markerRef.current.getLatLng();
          reverseGeocode(pos.lat, pos.lng, onChange);
        });
      }
      reverseGeocode(lat, lng, onChange);
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="location-picker">
      <div ref={mapRef} style={{ height: 250, borderRadius: 10, overflow: 'hidden' }} />
      <p className="hint-text" style={{ marginTop: 6 }}>
        Click on the map to pin company location. Drag marker to adjust.
      </p>
    </div>
  );
}

async function reverseGeocode(lat, lng, onChange) {
  onChange({
    location: { type: 'Point', coordinates: [lng, lat] },
    city: '',
    state: '',
    country: '',
    address: '',
  });

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`
    );
    const data = await res.json();
    const addr = data.address || {};
    onChange({
      location: { type: 'Point', coordinates: [lng, lat] },
      city: addr.city || addr.town || addr.village || addr.county || '',
      state: addr.state || '',
      country: addr.country || '',
      address: data.display_name?.split(',').slice(0, 3).join(',').trim() || '',
    });
  } catch {
    // Keep coordinates even if geocoding fails
  }
}

const Companies = () => {
  const { data: companies = [], isLoading } = useGetCompaniesQuery();
  const [createCompany, { isLoading: isCreating }] = useCreateCompanyMutation();
  const [updateCompany, { isLoading: isUpdating }] = useUpdateCompanyMutation();
  const [deleteCompany] = useDeleteCompanyMutation();

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const filtered = companies.filter(
    (c) =>
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowModal(true);
  };

  const openEdit = (company) => {
    setForm({
      name: company.name || '',
      email: company.email || '',
      phone: company.phone || '',
      website: company.website || '',
      address: company.address || '',
      city: company.city || '',
      state: company.state || '',
      country: company.country || '',
      location: company.location || null,
      description: company.description || '',
    });
    setEditingId(company._id);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form };
      if (!payload.location) delete payload.location;
      if (editingId) {
        await updateCompany({ id: editingId, ...payload }).unwrap();
      } else {
        await createCompany(payload).unwrap();
      }
      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
    } catch (err) {
      console.error('Failed to save company:', err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteCompany(id).unwrap();
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Failed to delete company:', err);
    }
  };

  const handleLocationChange = (locData) => {
    setForm((prev) => ({
      ...prev,
      location: locData.location,
      city: locData.city || prev.city,
      state: locData.state || prev.state,
      country: locData.country || prev.country,
      address: locData.address || prev.address,
    }));
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading companies...</p>
      </div>
    );
  }

  return (
    <div className="companies-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Companies</h1>
          <p className="page-subtitle">
            Manage companies — pin locations on the map
          </p>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          <FiPlus size={18} />
          <span>Add Company</span>
        </button>
      </div>

      <div className="page-toolbar">
        <div className="search-box">
          <FiSearch size={18} />
          <input
            type="text"
            placeholder="Search companies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="result-count">{filtered.length} companies</span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <FiBriefcase size={48} />
          <h3>No companies yet</h3>
          <p>Create your first company to get started</p>
          <button className="btn-primary" onClick={openCreate}>
            <FiPlus size={18} />
            <span>Add Company</span>
          </button>
        </div>
      ) : (
        <div className="cards-grid">
          {filtered.map((company) => (
            <div key={company._id} className="entity-card">
              <div className="entity-card-header">
                <div className="entity-avatar company-avatar">
                  <FiBriefcase size={22} />
                </div>
                <div className="entity-card-actions">
                  <button
                    className="icon-btn"
                    onClick={() => openEdit(company)}
                    title="Edit"
                  >
                    <FiEdit2 size={16} />
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={() => setDeleteConfirm(company._id)}
                    title="Delete"
                  >
                    <FiTrash2 size={16} />
                  </button>
                </div>
              </div>
              <h3 className="entity-name">{company.name}</h3>
              {company.description && (
                <p className="entity-desc">{company.description}</p>
              )}
              <div className="entity-details">
                {company.email && (
                  <div className="detail-row">
                    <FiMail size={14} />
                    <span>{company.email}</span>
                  </div>
                )}
                {company.phone && (
                  <div className="detail-row">
                    <FiPhone size={14} />
                    <span>{company.phone}</span>
                  </div>
                )}
                {company.website && (
                  <div className="detail-row">
                    <FiGlobe size={14} />
                    <span>{company.website}</span>
                  </div>
                )}
                {company.address && (
                  <div className="detail-row">
                    <FiMapPin size={14} />
                    <span>{company.address}</span>
                  </div>
                )}
              </div>
              {(company.city || company.state || company.country) && (
                <div className="entity-tags">
                  {company.city && <span className="tag">{company.city}</span>}
                  {company.state && <span className="tag">{company.state}</span>}
                  {company.country && <span className="tag">{company.country}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal confirm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Company</h3>
            <p>Are you sure? This action cannot be undone.</p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </button>
              <button className="btn-danger" onClick={() => handleDelete(deleteConfirm)}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal form-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div className="modal-header">
              <h3>{editingId ? 'Edit Company' : 'New Company'}</h3>
              <button className="icon-btn" onClick={() => setShowModal(false)}>
                <FiX size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group full-width">
                  <label>Company Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Enter company name"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="company@example.com"
                  />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div className="form-group">
                  <label>Website</label>
                  <input
                    type="text"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>
                <div className="form-group">
                  <label>Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Auto-filled from map pin"
                  />
                </div>

                {/* Map-based Location Picker */}
                <div className="form-group full-width">
                  <label>Pin Location on Map *</label>
                  <LocationPicker
                    value={form.location}
                    onChange={handleLocationChange}
                  />
                </div>

                <div className="form-group">
                  <label>City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Auto-filled from map"
                  />
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    placeholder="Auto-filled from map"
                  />
                </div>
                <div className="form-group full-width">
                  <label>Country</label>
                  <input
                    type="text"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    placeholder="Auto-filled from map"
                  />
                </div>
                <div className="form-group full-width">
                  <label>Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Brief description..."
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isCreating || isUpdating}
                >
                  {isCreating || isUpdating ? 'Saving...' : editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Companies;
