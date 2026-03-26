import { useAuth } from '../../context/AuthContext';
import { FiBriefcase, FiChevronDown } from 'react-icons/fi';
import './CompanySwitcher.css';

const CompanySwitcher = ({ collapsed }) => {
  const { user, activeCompany, setActiveCompany, isMultiCompanySales, activeCompanyName } = useAuth();

  if (!isMultiCompanySales || collapsed) return null;

  return (
    <div className="company-switcher">
      <div className="company-switcher-label">
        <FiBriefcase size={12} />
        <span>Company</span>
      </div>
      <div className="company-switcher-select-wrap">
        <select
          className="company-switcher-select"
          value={activeCompany || ''}
          onChange={(e) => setActiveCompany(e.target.value || null)}
        >
          <option value="">All Companies</option>
          {user.companies.map((company) => (
            <option key={company._id} value={company._id}>
              {company.name}
            </option>
          ))}
        </select>
        <FiChevronDown size={14} className="company-switcher-chevron" />
      </div>
    </div>
  );
};

export default CompanySwitcher;
