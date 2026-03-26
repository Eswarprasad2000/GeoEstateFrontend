import { useState, useRef, useEffect } from 'react';
import {
  FiUsers,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiX,
  FiSearch,
  FiMail,
  FiPhone,
  FiUserPlus,
  FiChevronDown,
  FiBriefcase,
} from 'react-icons/fi';
import {
  useGetTeamMembersQuery,
  useCreateTeamMemberMutation,
  useUpdateTeamMemberMutation,
  useDeleteTeamMemberMutation,
} from '../store/teamApiSlice';
import { useGetCompaniesQuery } from '../store/companyApiSlice';
import './Team.css';

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'admin',
  company: '',
  companies: [],
};

const Team = () => {
  const [activeTab, setActiveTab] = useState('admin');
  const { data: members = [], isLoading } = useGetTeamMembersQuery({ role: activeTab });
  const { data: companies = [] } = useGetCompaniesQuery();
  const [createMember, { isLoading: isCreating }] = useCreateTeamMemberMutation();
  const [updateMember, { isLoading: isUpdating }] = useUpdateTeamMemberMutation();
  const [deleteMember] = useDeleteTeamMemberMutation();

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowCompanyDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = members.filter(
    (m) =>
      m.name?.toLowerCase().includes(search.toLowerCase()) ||
      m.email?.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setForm({ ...emptyForm, role: activeTab });
    setEditingId(null);
    setShowModal(true);
  };

  const openEdit = (member) => {
    setForm({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
      password: '',
      role: member.role || activeTab,
      company: member.company?._id || member.company || '',
      companies: member.companies?.map((c) => c._id || c) || [],
    });
    setEditingId(member._id);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form };
      if (editingId && !payload.password) {
        delete payload.password;
      }
      // Admin/Manager: send company (single), remove companies
      // Sales: send companies (array), remove company
      if (payload.role === 'sales') {
        delete payload.company;
      } else {
        delete payload.companies;
      }
      if (editingId) {
        await updateMember({ id: editingId, ...payload }).unwrap();
      } else {
        await createMember(payload).unwrap();
      }
      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
    } catch (err) {
      console.error('Failed to save team member:', err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteMember(id).unwrap();
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Failed to delete team member:', err);
    }
  };

  const toggleCompany = (companyId) => {
    setForm((prev) => ({
      ...prev,
      companies: prev.companies.includes(companyId)
        ? prev.companies.filter((id) => id !== companyId)
        : [...prev.companies, companyId],
    }));
  };

  const removeCompany = (companyId) => {
    setForm((prev) => ({
      ...prev,
      companies: prev.companies.filter((id) => id !== companyId),
    }));
  };

  const getCompanyName = (id) => {
    const c = companies.find((c) => c._id === id);
    return c?.name || id;
  };

  const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.trim().split(' ');
    return (parts[0]?.[0] || '') + (parts[1]?.[0] || '');
  };

  // Get display companies for a member card
  const getMemberCompanies = (member) => {
    if (member.role === 'sales' && member.companies?.length > 0) {
      return member.companies;
    }
    if (member.company) {
      return [member.company];
    }
    return [];
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading team members...</p>
      </div>
    );
  }

  return (
    <div className="team-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Management</h1>
          <p className="page-subtitle">
            Add and manage admins and sales team members
          </p>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          <FiUserPlus size={18} />
          <span>Add {activeTab === 'admin' ? 'Admin' : 'Sales Person'}</span>
        </button>
      </div>

      <div className="page-tabs">
        <button
          className={`tab-btn ${activeTab === 'admin' ? 'active' : ''}`}
          onClick={() => setActiveTab('admin')}
        >
          Admins / Managers
        </button>
        <button
          className={`tab-btn ${activeTab === 'sales' ? 'active' : ''}`}
          onClick={() => setActiveTab('sales')}
        >
          Sales Team
        </button>
      </div>

      <div className="page-toolbar">
        <div className="search-box">
          <FiSearch size={18} />
          <input
            type="text"
            placeholder={`Search ${activeTab === 'admin' ? 'admins' : 'sales people'}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="result-count">{filtered.length} members</span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <FiUsers size={48} />
          <h3>No {activeTab === 'admin' ? 'admins' : 'sales people'} yet</h3>
          <p>Add your first team member to get started</p>
          <button className="btn-primary" onClick={openCreate}>
            <FiUserPlus size={18} />
            <span>Add {activeTab === 'admin' ? 'Admin' : 'Sales Person'}</span>
          </button>
        </div>
      ) : (
        <div className="cards-grid">
          {filtered.map((member) => {
            const memberCompanies = getMemberCompanies(member);
            return (
              <div key={member._id} className="entity-card">
                <div className="entity-card-header">
                  <div className={`entity-avatar member-avatar ${member.role}`}>
                    {getInitials(member.name)}
                  </div>
                  <div className="entity-card-actions">
                    <button
                      className="icon-btn"
                      onClick={() => openEdit(member)}
                      title="Edit"
                    >
                      <FiEdit2 size={16} />
                    </button>
                    <button
                      className="icon-btn danger"
                      onClick={() => setDeleteConfirm(member._id)}
                      title="Delete"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </div>
                <h3 className="entity-name">{member.name}</h3>
                <span className={`role-badge ${member.role}`}>
                  {member.role === 'admin' ? 'Admin / Manager' : 'Sales Person'}
                </span>
                <div className="entity-details">
                  {member.email && (
                    <div className="detail-row">
                      <FiMail size={14} />
                      <span>{member.email}</span>
                    </div>
                  )}
                  {member.phone && (
                    <div className="detail-row">
                      <FiPhone size={14} />
                      <span>{member.phone}</span>
                    </div>
                  )}
                </div>
                {memberCompanies.length > 0 && (
                  <div className="entity-tags">
                    {memberCompanies.map((c) => (
                      <span key={c._id || c} className="tag">
                        <FiBriefcase size={10} style={{ marginRight: 4 }} />
                        {c.name || c}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal confirm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Remove Team Member</h3>
            <p>Are you sure you want to remove this team member?</p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </button>
              <button className="btn-danger" onClick={() => handleDelete(deleteConfirm)}>
                Remove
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
              <h3>
                {editingId
                  ? 'Edit Team Member'
                  : `New ${form.role === 'admin' ? 'Admin / Manager' : 'Sales Person'}`}
              </h3>
              <button className="icon-btn" onClick={() => setShowModal(false)}>
                <FiX size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group full-width">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Enter full name"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="user@example.com"
                    required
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
                  <label>{editingId ? 'New Password (leave blank to keep)' : 'Password *'}</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={editingId ? 'Leave blank to keep current' : 'Enter password'}
                    required={!editingId}
                  />
                </div>
                <div className="form-group">
                  <label>Role *</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                  >
                    <option value="admin">Admin / Manager</option>
                    <option value="sales">Sales Person</option>
                  </select>
                </div>

                {/* Admin/Manager: single company dropdown */}
                {form.role !== 'sales' && (
                  <div className="form-group full-width">
                    <label>Assigned Company</label>
                    <select
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                    >
                      <option value="">-- No company assigned --</option>
                      {companies.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Sales: multi-company selector */}
                {form.role === 'sales' && (
                  <div className="form-group full-width">
                    <label>Assigned Companies (multiple)</label>
                    <div className="multi-select-dropdown" ref={dropdownRef}>
                      <div
                        className="multi-select"
                        onClick={() => setShowCompanyDropdown(!showCompanyDropdown)}
                      >
                        {form.companies.length === 0 && (
                          <span className="multi-select-placeholder">Select companies...</span>
                        )}
                        {form.companies.map((id) => (
                          <span key={id} className="multi-select-tag">
                            {getCompanyName(id)}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeCompany(id);
                              }}
                            >
                              <FiX size={12} />
                            </button>
                          </span>
                        ))}
                        <FiChevronDown
                          size={16}
                          style={{ marginLeft: 'auto', color: 'var(--text-muted)', flexShrink: 0 }}
                        />
                      </div>
                      {showCompanyDropdown && (
                        <div className="dropdown-list">
                          {companies.length === 0 ? (
                            <div className="dropdown-item" style={{ color: 'var(--text-muted)' }}>
                              No companies available
                            </div>
                          ) : (
                            companies.map((company) => (
                              <div
                                key={company._id}
                                className={`dropdown-item ${form.companies.includes(company._id) ? 'selected' : ''}`}
                                onClick={() => toggleCompany(company._id)}
                              >
                                {company.name}
                                {form.companies.includes(company._id) && ' ✓'}
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                    <span className="hint-text">
                      Sales persons can be assigned to multiple companies
                    </span>
                  </div>
                )}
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
                  {isCreating || isUpdating
                    ? 'Saving...'
                    : editingId
                      ? 'Update'
                      : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Team;
