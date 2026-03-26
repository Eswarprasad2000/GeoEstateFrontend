import { useAuth, ROLES } from '../context/AuthContext';
import {
  FiMap,
  FiUsers,
  FiDollarSign,
  FiTrendingUp,
  FiLayers,
  FiCalendar,
  FiTarget,
  FiArrowRight,
  FiMapPin,
  FiClock,
} from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useGetDashboardStatsQuery, useGetSalesPerformanceQuery } from '../store/dashboardApiSlice';
import DashboardMap from '../components/DashboardMap';
import './Dashboard.css';

const Dashboard = () => {
  const { user, hasRole, activeCompany, isMultiCompanySales, activeCompanyName } = useAuth();
  const navigate = useNavigate();
  const companyParam = isMultiCompanySales && activeCompany ? { company: activeCompany } : undefined;
  const { data: stats } = useGetDashboardStatsQuery(companyParam);
  const { data: performance } = useGetSalesPerformanceQuery(companyParam, {
    skip: hasRole([ROLES.SALES]),
  });

  const isSuperAdmin = hasRole([ROLES.SUPER_ADMIN]);
  const isAdmin = hasRole([ROLES.ADMIN]);
  const isSales = hasRole([ROLES.SALES]);

  const statCards = isSuperAdmin
    ? [
        { icon: FiLayers, label: 'Total Layouts', key: 'totalLayouts', color: 'emerald' },
        { icon: FiMap, label: 'Total Plots', key: 'totalPlots', color: 'blue' },
        { icon: FiDollarSign, label: 'Revenue', key: 'revenue', color: 'violet', prefix: '$' },
        { icon: FiUsers, label: 'Team Members', key: 'teamMembers', color: 'amber' },
      ]
    : isAdmin
      ? [
          { icon: FiMap, label: 'Active Plots', key: 'activePlots', color: 'emerald' },
          { icon: FiCalendar, label: 'Reservations', key: 'reservations', color: 'blue' },
          { icon: FiDollarSign, label: 'Sales This Month', key: 'salesThisMonth', color: 'violet', prefix: '$' },
          { icon: FiTrendingUp, label: 'Conversion Rate', key: 'conversionRate', color: 'amber', suffix: '%' },
        ]
      : [
          { icon: FiTarget, label: 'My Deals', key: 'myDeals', color: 'emerald' },
          { icon: FiCalendar, label: 'My Reservations', key: 'myReservations', color: 'blue' },
          { icon: FiMap, label: 'Available Plots', key: 'availablePlots', color: 'violet' },
          { icon: FiDollarSign, label: 'My Sales', key: 'mySales', color: 'amber', prefix: '$' },
        ];

  const quickActions = isSuperAdmin
    ? [
        { icon: FiLayers, label: 'New Layout', color: 'emerald', path: '/layout-designer' },
        { icon: FiUsers, label: 'Add Team', color: 'blue', path: '/team' },
        { icon: FiMapPin, label: 'Add Country', color: 'violet', path: '/countries' },
        { icon: FiTrendingUp, label: 'Revenue Report', color: 'amber', path: '/reports/revenue' },
      ]
    : isAdmin
      ? [
          { icon: FiCalendar, label: 'Reservations', color: 'emerald', path: '/reservations' },
          { icon: FiDollarSign, label: 'Sales', color: 'blue', path: '/sales' },
          { icon: FiMap, label: 'Manage Plots', color: 'violet', path: '/layouts' },
          { icon: FiUsers, label: 'Customers', color: 'amber', path: '/customers' },
        ]
      : [
          { icon: FiMap, label: 'Browse Layouts', color: 'emerald', path: '/layouts' },
          { icon: FiTarget, label: 'My Deals', color: 'blue', path: '/my-deals' },
          { icon: FiCalendar, label: 'Reservations', color: 'violet', path: '/my-deals' },
          { icon: FiUsers, label: 'Customers', color: 'amber', path: '/customers' },
        ];

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Dashboard</h1>
          <p className="dashboard-subtitle">
            Welcome back, {user?.name || 'User'}! Here's your overview.
          </p>
          {isMultiCompanySales && (
            <p className="dashboard-company-context">
              Viewing: {activeCompanyName}
            </p>
          )}
        </div>
      </div>

      <div className="stats-grid">
        {statCards.map((stat) => (
          <div key={stat.key} className={`stat-card ${stat.color}`}>
            <div className="stat-card-header">
              <div className={`stat-icon-wrap ${stat.color}`}>
                <stat.icon size={22} />
              </div>
            </div>
            <div className="stat-card-body">
              <span className="stat-value">
                {stat.prefix || ''}
                {(() => {
                  const val = stats?.[stat.key];
                  if (val == null) return '—';
                  if (typeof val === 'object') return val.total ?? val.count ?? JSON.stringify(val);
                  return val;
                })()}
                {stat.suffix || ''}
              </span>
              <span className="stat-title">{stat.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Layout Map Overview — Super Admin */}
      {isSuperAdmin && <DashboardMap />}

      <div className="dashboard-grid">
        {/* Recent Activity / Performance */}
        <div className="dashboard-card recent-activity">
          <div className="card-header">
            <h3>{isSales ? 'My Recent Activity' : 'Sales Performance'}</h3>
            {!isSales && (
              <button className="view-all-btn" onClick={() => navigate('/reports/revenue')}>
                View Report <FiArrowRight size={14} />
              </button>
            )}
          </div>
          {performance?.topSales?.length > 0 ? (
            <div className="performance-table">
              <div className="perf-header">
                <span>Name</span>
                <span>Sales</span>
                <span>Revenue</span>
              </div>
              {performance.topSales.map((person, i) => (
                <div key={i} className="perf-row">
                  <div className="perf-person">
                    <div className={`perf-rank ${i < 3 ? 'top' : ''}`}>{i + 1}</div>
                    <span>{person.name}</span>
                  </div>
                  <span className="perf-sales">{person.count}</span>
                  <span className="perf-revenue">${person.revenue?.toLocaleString() || 0}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="activity-list">
              {[
                { title: 'No activity data yet', desc: 'Data will appear once the backend returns stats', time: '', color: 'blue' },
              ].map((item, i) => (
                <div key={i} className="activity-item">
                  <div className={`activity-dot ${item.color}`}></div>
                  <div className="activity-content">
                    <p className="activity-title">{item.title}</p>
                    <p className="activity-desc">{item.desc}</p>
                  </div>
                  {item.time && <span className="activity-time">{item.time}</span>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="dashboard-card quick-actions">
          <div className="card-header">
            <h3>Quick Actions</h3>
          </div>
          <div className="actions-grid">
            {quickActions.map((action, i) => (
              <button
                key={i}
                className={`action-btn ${action.color}`}
                onClick={() => navigate(action.path)}
              >
                <action.icon size={22} />
                <span>{action.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Upcoming Reservations (Admin/Super Admin) */}
        {!isSales && (
          <div className="dashboard-card">
            <div className="card-header">
              <h3>Recent Reservations</h3>
              <button className="view-all-btn" onClick={() => navigate('/reservations')}>
                View All <FiArrowRight size={14} />
              </button>
            </div>
            <div className="activity-list">
              {stats?.recentReservations?.length > 0 ? (
                stats.recentReservations.map((r, i) => (
                  <div key={i} className="activity-item">
                    <div className="activity-dot amber"></div>
                    <div className="activity-content">
                      <p className="activity-title">{r.customerName} — Plot {r.plotNumber}</p>
                      <p className="activity-desc">{r.layoutName}</p>
                    </div>
                    <span className="activity-time">
                      <FiClock size={12} /> {r.date}
                    </span>
                  </div>
                ))
              ) : (
                <p className="empty-text">No recent reservations</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
