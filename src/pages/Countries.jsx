import { useState } from 'react';
import {
  FiGlobe,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiX,
  FiSearch,
  FiFlag,
  FiBriefcase,
} from 'react-icons/fi';
import {
  useGetCountriesQuery,
  useCreateCountryMutation,
  useUpdateCountryMutation,
  useDeleteCountryMutation,
} from '../store/countryApiSlice';
import './Countries.css';

const emptyForm = {
  name: '',
  code: '',
  currency: '',
  timezone: '',
  description: '',
};

const Countries = () => {
  const { data: countries = [], isLoading } = useGetCountriesQuery();
  const [createCountry, { isLoading: isCreating }] = useCreateCountryMutation();
  const [updateCountry, { isLoading: isUpdating }] = useUpdateCountryMutation();
  const [deleteCountry] = useDeleteCountryMutation();

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const filtered = countries.filter(
    (c) =>
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.code?.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowModal(true);
  };

  const openEdit = (country) => {
    setForm({
      name: country.name || '',
      code: country.code || '',
      currency: country.currency || '',
      timezone: country.timezone || '',
      description: country.description || '',
    });
    setEditingId(country._id);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateCountry({ id: editingId, ...form }).unwrap();
      } else {
        await createCountry(form).unwrap();
      }
      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
    } catch (err) {
      console.error('Failed to save country:', err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteCountry(id).unwrap();
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Failed to delete country:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading countries...</p>
      </div>
    );
  }

  return (
    <div className="countries-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Countries</h1>
          <p className="page-subtitle">
            Manage the countries where your company operates
          </p>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          <FiPlus size={18} />
          <span>Add Country</span>
        </button>
      </div>

      <div className="page-toolbar">
        <div className="search-box">
          <FiSearch size={18} />
          <input
            type="text"
            placeholder="Search countries..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="result-count">{filtered.length} countries</span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <FiGlobe size={48} />
          <h3>No countries yet</h3>
          <p>Add the countries where your business operates</p>
          <button className="btn-primary" onClick={openCreate}>
            <FiPlus size={18} />
            <span>Add Country</span>
          </button>
        </div>
      ) : (
        <div className="cards-grid">
          {filtered.map((country) => (
            <div key={country._id} className="entity-card">
              <div className="entity-card-header">
                <div className="entity-avatar country-avatar">
                  <FiFlag size={22} />
                </div>
                <div className="entity-card-actions">
                  <button
                    className="icon-btn"
                    onClick={() => openEdit(country)}
                    title="Edit"
                  >
                    <FiEdit2 size={16} />
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={() => setDeleteConfirm(country._id)}
                    title="Delete"
                  >
                    <FiTrash2 size={16} />
                  </button>
                </div>
              </div>
              <h3 className="entity-name">{country.name}</h3>
              {country.description && (
                <p className="entity-desc">{country.description}</p>
              )}
              <div className="entity-details">
                {country.code && (
                  <div className="detail-row">
                    <FiGlobe size={14} />
                    <span>Code: {country.code}</span>
                  </div>
                )}
                {country.currency && (
                  <div className="detail-row">
                    <span style={{ fontSize: '0.82rem', width: 14, textAlign: 'center' }}>$</span>
                    <span>Currency: {country.currency}</span>
                  </div>
                )}
                {country.timezone && (
                  <div className="detail-row">
                    <span style={{ fontSize: '0.82rem', width: 14, textAlign: 'center' }}>T</span>
                    <span>{country.timezone}</span>
                  </div>
                )}
              </div>
              {country.companies?.length > 0 && (
                <div className="entity-tags">
                  <FiBriefcase size={13} style={{ color: 'var(--text-muted)' }} />
                  {country.companies.map((c) => (
                    <span key={c._id || c} className="tag">
                      {c.name || c}
                    </span>
                  ))}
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
            <h3>Delete Country</h3>
            <p>Are you sure? This will also affect companies assigned to this country.</p>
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
          <div className="modal form-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingId ? 'Edit Country' : 'New Country'}</h3>
              <button className="icon-btn" onClick={() => setShowModal(false)}>
                <FiX size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Country Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. India"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Country Code</label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="e.g. IN"
                    maxLength={3}
                  />
                </div>
                <div className="form-group">
                  <label>Currency</label>
                  <input
                    type="text"
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value })}
                    placeholder="e.g. INR"
                  />
                </div>
                <div className="form-group">
                  <label>Timezone</label>
                  <input
                    type="text"
                    value={form.timezone}
                    onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                    placeholder="e.g. Asia/Kolkata"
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

export default Countries;
