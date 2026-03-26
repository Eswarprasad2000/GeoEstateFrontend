import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import {
  FiSun,
  FiMoon,
  FiBell,
  FiSearch,
  FiMenu,
  FiChevronDown,
  FiUser,
  FiSettings,
  FiLogOut,
} from 'react-icons/fi';
import './Header.css';

const Header = ({ onToggleSidebar }) => {
  const { theme, toggleTheme } = useTheme();
  const { user, logout, ROLE_CONFIG } = useAuth();
  const navigate = useNavigate();
  const [showProfile, setShowProfile] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const profileRef = useRef(null);

  const roleConfig = user ? ROLE_CONFIG[user.role] : null;

  useEffect(() => {
    const handleClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfile(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/signin');
  };

  return (
    <header className="header">
      <div className="header-left">
        <button className="header-menu-btn" onClick={onToggleSidebar}>
          <FiMenu size={20} />
        </button>
        <div className="header-search">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search plots, locations, projects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="header-right">
        <button
          className="header-icon-btn theme-toggle"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <FiMoon size={19} /> : <FiSun size={19} />}
        </button>

        <button className="header-icon-btn notification-btn">
          <FiBell size={19} />
          <span className="notification-badge">3</span>
        </button>

        <div className="header-profile" ref={profileRef}>
          <button
            className="profile-trigger"
            onClick={() => setShowProfile(!showProfile)}
          >
            <div className="profile-avatar">
              <span>{user?.initials || 'U'}</span>
            </div>
            <div className="profile-info">
              <span className="profile-name">{user?.name || 'User'}</span>
              <span
                className="profile-role"
                style={{ color: roleConfig?.color }}
              >
                {roleConfig?.label || 'Guest'}
              </span>
            </div>
            <FiChevronDown
              className={`profile-chevron ${showProfile ? 'rotated' : ''}`}
            />
          </button>

          {showProfile && (
            <div className="profile-dropdown">
              <div className="dropdown-header">
                <div className="profile-avatar lg">
                  <span>{user?.initials || 'U'}</span>
                </div>
                <div>
                  <p className="dropdown-name">{user?.name || 'User'}</p>
                  <p className="dropdown-email">{user?.email || ''}</p>
                  <span
                    className="dropdown-role-badge"
                    style={{
                      background: `${roleConfig?.color}15`,
                      color: roleConfig?.color,
                    }}
                  >
                    {roleConfig?.tag}
                  </span>
                </div>
              </div>
              <div className="dropdown-divider"></div>
              <a href="#" className="dropdown-item">
                <FiUser size={16} />
                <span>My Profile</span>
              </a>
              <a href="#" className="dropdown-item">
                <FiSettings size={16} />
                <span>Settings</span>
              </a>
              <div className="dropdown-divider"></div>
              <button className="dropdown-item logout" onClick={handleLogout}>
                <FiLogOut size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
