import { useState } from 'react';
import {
  FiTrendingUp,
  FiCalendar,
  FiDollarSign,
  FiBarChart2,
  FiDownload,
} from 'react-icons/fi';
import { useGetRevenueReportQuery } from '../store/dashboardApiSlice';
import './RevenueReport.css';

const RevenueReport = () => {
  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0],
  });

  const { data: report, isLoading } = useGetRevenueReportQuery(dateRange);

  const summaryCards = [
    {
      icon: FiDollarSign,
      label: 'Total Revenue',
      value: `$${(report?.totalRevenue || 0).toLocaleString()}`,
      color: 'emerald',
    },
    {
      icon: FiBarChart2,
      label: 'Total Sales',
      value: report?.totalSales || 0,
      color: 'blue',
    },
    {
      icon: FiTrendingUp,
      label: 'Avg. Sale Value',
      value: `$${(report?.avgSaleValue || 0).toLocaleString()}`,
      color: 'violet',
    },
    {
      icon: FiCalendar,
      label: 'Active Reservations',
      value: report?.activeReservations || 0,
      color: 'amber',
    },
  ];

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading report...</p>
      </div>
    );
  }

  return (
    <div className="revenue-report-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Revenue Report</h1>
          <p className="page-subtitle">Track revenue across layouts and sales team</p>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="report-filters">
        <div className="date-range-group">
          <label>From:</label>
          <input
            type="date"
            value={dateRange.from}
            onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
          />
        </div>
        <div className="date-range-group">
          <label>To:</label>
          <input
            type="date"
            value={dateRange.to}
            onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
          />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="stats-grid">
        {summaryCards.map((card) => (
          <div key={card.label} className={`stat-card ${card.color}`}>
            <div className="stat-card-header">
              <div className={`stat-icon-wrap ${card.color}`}>
                <card.icon size={22} />
              </div>
            </div>
            <div className="stat-card-body">
              <span className="stat-value">{card.value}</span>
              <span className="stat-title">{card.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Revenue by Layout */}
      <div className="report-section">
        <div className="dashboard-card">
          <div className="card-header">
            <h3>Revenue by Layout</h3>
          </div>
          {report?.revenueByLayout?.length > 0 ? (
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Layout</th>
                    <th>Plots Sold</th>
                    <th>Revenue</th>
                    <th>% of Total</th>
                  </tr>
                </thead>
                <tbody>
                  {report.revenueByLayout.map((item, i) => {
                    const pct = report.totalRevenue
                      ? ((item.revenue / report.totalRevenue) * 100).toFixed(1)
                      : 0;
                    return (
                      <tr key={i}>
                        <td className="td-bold">{item.layoutName}</td>
                        <td>{item.plotsSold}</td>
                        <td>${item.revenue.toLocaleString()}</td>
                        <td>
                          <div className="bar-cell">
                            <div className="bar-fill" style={{ width: `${pct}%` }} />
                            <span>{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-text">No revenue data for the selected period</p>
          )}
        </div>
      </div>

      {/* Sales by Team */}
      <div className="report-section">
        <div className="dashboard-card">
          <div className="card-header">
            <h3>Sales by Team Member</h3>
          </div>
          {report?.salesByPerson?.length > 0 ? (
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Sales Count</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {report.salesByPerson.map((person, i) => (
                    <tr key={i}>
                      <td className="td-bold">{person.name}</td>
                      <td>
                        <span className={`role-badge ${person.role}`}>{person.role}</span>
                      </td>
                      <td>{person.count}</td>
                      <td>${person.revenue?.toLocaleString() || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-text">No sales data for the selected period</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default RevenueReport;
