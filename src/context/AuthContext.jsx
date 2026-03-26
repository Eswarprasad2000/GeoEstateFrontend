import { createContext, useContext, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setCredentials, logout as logoutAction, selectCurrentUser, setActiveCompany as setActiveCompanyAction, selectActiveCompany } from '../store/authSlice';
import { startTokenRefresh, stopTokenRefresh } from '../store/tokenRefreshMiddleware';
import { resetApiCache } from '../store/apiSlice';
import { store } from '../store';

const AuthContext = createContext();

const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MANAGER: 'manager',
  SALES: 'sales',
};

const ROLE_CONFIG = {
  [ROLES.SUPER_ADMIN]: {
    label: 'Super Admin',
    tag: 'Owner',
    color: '#8b5cf6',
  },
  [ROLES.ADMIN]: {
    label: 'Admin',
    tag: 'Admin',
    color: '#3b82f6',
  },
  [ROLES.MANAGER]: {
    label: 'Manager',
    tag: 'Manager',
    color: '#0ea5e9',
  },
  [ROLES.SALES]: {
    label: 'Sales Person',
    tag: 'Sales',
    color: '#10b981',
  },
};

const AuthProvider = ({ children }) => {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const activeCompany = useSelector(selectActiveCompany);

  const login = useCallback((data) => {
    // Clear any cached data from a previous user session
    dispatch(resetApiCache());
    // data from backend: { user, accessToken, refreshToken }
    dispatch(setCredentials(data));
    startTokenRefresh(store);
  }, [dispatch]);

  const logout = useCallback(() => {
    stopTokenRefresh();
    dispatch(logoutAction());
    dispatch(resetApiCache());
  }, [dispatch]);

  const setActiveCompany = useCallback((companyId) => {
    dispatch(setActiveCompanyAction(companyId));
    dispatch(resetApiCache());
  }, [dispatch]);

  const hasRole = useCallback(
    (allowedRoles) => {
      if (!user) return false;
      return allowedRoles.includes(user.role);
    },
    [user]
  );

  const isMultiCompanySales = user?.role === 'sales' && user?.companies?.length > 1;

  const activeCompanyName = activeCompany
    ? user?.companies?.find((c) => (c._id || c) === activeCompany)?.name || 'Unknown'
    : 'All Companies';

  return (
    <AuthContext.Provider value={{ user, login, logout, hasRole, ROLES, ROLE_CONFIG, activeCompany, setActiveCompany, isMultiCompanySales, activeCompanyName }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => useContext(AuthContext);

export { AuthProvider, useAuth, ROLES, ROLE_CONFIG };
