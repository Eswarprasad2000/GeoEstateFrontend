import { NavLink } from 'react-router-dom';
import { useAuth, ROLES } from '../../context/AuthContext';
import {
  FiGrid,
  FiUsers,
  FiDollarSign,
  FiSettings,
  FiHelpCircle,
  FiChevronLeft,
  FiX,
  FiUserPlus,
  FiLayout,
  FiBriefcase,
  FiLayers,
  FiCalendar,
  FiTarget,
  FiTrendingUp,
  FiGlobe,
} from 'react-icons/fi';
import CompanySwitcher from './CompanySwitcher';
import './Sidebar.css';

const ALL = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.SALES];
const ADMIN_UP = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER];

const menuItems = [
  { path: '/dashboard', icon: FiGrid, label: 'Dashboard', roles: ALL },
  { path: '/layouts', icon: FiLayers, label: 'Layouts', roles: ALL },
  { path: '/customers', icon: FiUsers, label: 'Customers', roles: ALL },
  { path: '/my-deals', icon: FiTarget, label: 'My Deals', roles: [ROLES.SALES] },
  { path: '/reservations', icon: FiCalendar, label: 'Reservations', roles: ADMIN_UP },
  { path: '/sales', icon: FiDollarSign, label: 'Sales', roles: ADMIN_UP },
  { path: '/layout-designer', icon: FiLayout, label: 'Layout Designer', roles: [ROLES.SUPER_ADMIN] },
  { path: '/companies', icon: FiBriefcase, label: 'Companies', roles: [ROLES.SUPER_ADMIN] },
{ path: '/team', icon: FiUserPlus, label: 'Team', roles: [ROLES.SUPER_ADMIN] },
  { path: '/reports/revenue', icon: FiTrendingUp, label: 'Revenue Report', roles: [ROLES.SUPER_ADMIN] },
  { path: '/portal-settings', icon: FiGlobe, label: 'Customer Portal', roles: [ROLES.SUPER_ADMIN] },
];

const bottomItems = [
  { path: '/settings', icon: FiSettings, label: 'Settings', roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER] },
  { path: '/help', icon: FiHelpCircle, label: 'Help & Support', roles: ALL },
];

const Sidebar = ({ isOpen, onClose, collapsed, onToggleCollapse }) => {
  const { user, ROLE_CONFIG } = useAuth();
  const roleConfig = user ? ROLE_CONFIG[user.role] : null;

  const visibleMenu = menuItems.filter((item) => user && item.roles.includes(user.role));
  const visibleBottom = bottomItems.filter((item) => user && item.roles.includes(user.role));

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'active' : ''}`}
        onClick={onClose}
      />

      <aside
        className={`sidebar ${isOpen ? 'mobile-open' : ''} ${collapsed ? 'collapsed' : ''}`}
      >
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 2L4 12V38H16V26H24V38H36V12L20 2Z" fill="currentColor" opacity="0.9" />
                <path d="M20 2L4 12L20 8L36 12L20 2Z" fill="currentColor" />
              </svg>
            </div>
            {!collapsed && <span className="sidebar-logo-text">GeoEstate</span>}
          </div>
          <button className="sidebar-close-btn mobile-only" onClick={onClose}>
            <FiX size={20} />
          </button>
          <button
            className="sidebar-collapse-btn desktop-only"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <FiChevronLeft
              size={18}
              className={collapsed ? 'rotate-180' : ''}
            />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            {!collapsed && <span className="nav-section-title">Main Menu</span>}
            <ul className="nav-list">
              {visibleMenu.map((item) => (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    className={({ isActive }) =>
                      `nav-item ${isActive ? 'active' : ''}`
                    }
                    onClick={onClose}
                    title={collapsed ? item.label : undefined}
                  >
                    <item.icon className="nav-icon" size={20} />
                    {!collapsed && <span className="nav-label">{item.label}</span>}
                    {!collapsed && (
                      <span className="nav-active-indicator"></span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <CompanySwitcher collapsed={collapsed} />

        <div className="sidebar-bottom">
          <ul className="nav-list">
            {visibleBottom.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `nav-item ${isActive ? 'active' : ''}`
                  }
                  onClick={onClose}
                  title={collapsed ? item.label : undefined}
                >
                  <item.icon className="nav-icon" size={20} />
                  {!collapsed && <span className="nav-label">{item.label}</span>}
                </NavLink>
              </li>
            ))}
          </ul>

          {!collapsed && user && (
            <div className="sidebar-user-card">
              <div className="user-card-avatar">
                <span>{user.initials}</span>
              </div>
              <div className="user-card-info">
                <span className="user-card-name">{user.name}</span>
                <span
                  className="user-card-role-badge"
                  style={{ color: roleConfig?.color }}
                >
                  {roleConfig?.tag}
                </span>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
