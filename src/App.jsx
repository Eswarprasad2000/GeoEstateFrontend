import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, ROLES } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout/Layout';
import SignIn from './pages/SignIn';
import Dashboard from './pages/Dashboard';
import LayoutDesigner from './pages/LayoutDesigner';
import Companies from './pages/Companies';
import Team from './pages/Team';
import Layouts from './pages/Layouts';
import LayoutView from './pages/LayoutView';
import Layout3DView from './pages/Layout3DView';
import PlotConfig from './pages/PlotConfig';
import PlotPricing from './pages/PlotPricing';
import Reservations from './pages/Reservations';
import ReservePlot from './pages/ReservePlot';
import Sales from './pages/Sales';
import MyDeals from './pages/MyDeals';
import RevenueReport from './pages/RevenueReport';
import PortalSettings from './pages/PortalSettings';
import './App.css';

const ADMIN_UP = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER];
const OWNER_ONLY = [ROLES.SUPER_ADMIN];

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <Router>
          <Routes>
            <Route path="/" element={<SignIn />} />
            <Route path="/signin" element={<SignIn />} />

            {/* Layout handles auth guard internally */}
            <Route element={<Layout />}>
              {/* All authenticated users */}
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/layouts" element={<Layouts />} />
              <Route path="/layouts/:id" element={<LayoutView />} />
              <Route path="/customers" element={<Dashboard />} />
              <Route path="/help" element={<Dashboard />} />

              {/* Sales person */}
              <Route path="/layouts/:id/reserve/:plotId" element={<ReservePlot />} />
              <Route path="/my-deals" element={<ProtectedRoute allowedRoles={[ROLES.SALES]}><MyDeals /></ProtectedRoute>} />

              {/* Admin + Super Admin */}
              <Route path="/layouts/:id/plots" element={<ProtectedRoute allowedRoles={ADMIN_UP}><PlotConfig /></ProtectedRoute>} />
              <Route path="/reservations" element={<ProtectedRoute allowedRoles={ADMIN_UP}><Reservations /></ProtectedRoute>} />
              <Route path="/sales" element={<ProtectedRoute allowedRoles={ADMIN_UP}><Sales /></ProtectedRoute>} />
              <Route path="/transactions" element={<ProtectedRoute allowedRoles={ADMIN_UP}><Dashboard /></ProtectedRoute>} />
              <Route path="/documents" element={<ProtectedRoute allowedRoles={ADMIN_UP}><Dashboard /></ProtectedRoute>} />
              <Route path="/analytics" element={<ProtectedRoute allowedRoles={ADMIN_UP}><Dashboard /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute allowedRoles={ADMIN_UP}><Dashboard /></ProtectedRoute>} />

              {/* Super Admin only */}
              <Route path="/layout-designer" element={<ProtectedRoute allowedRoles={OWNER_ONLY}><LayoutDesigner /></ProtectedRoute>} />
              <Route path="/layout-designer/:id" element={<ProtectedRoute allowedRoles={OWNER_ONLY}><LayoutDesigner /></ProtectedRoute>} />
              <Route path="/layouts/:id/pricing" element={<ProtectedRoute allowedRoles={OWNER_ONLY}><PlotPricing /></ProtectedRoute>} />
              <Route path="/companies" element={<ProtectedRoute allowedRoles={OWNER_ONLY}><Companies /></ProtectedRoute>} />
              <Route path="/team" element={<ProtectedRoute allowedRoles={OWNER_ONLY}><Team /></ProtectedRoute>} />
              <Route path="/reports/revenue" element={<ProtectedRoute allowedRoles={OWNER_ONLY}><RevenueReport /></ProtectedRoute>} />
              <Route path="/portal-settings" element={<ProtectedRoute allowedRoles={OWNER_ONLY}><PortalSettings /></ProtectedRoute>} />
              <Route path="/roles" element={<ProtectedRoute allowedRoles={OWNER_ONLY}><Dashboard /></ProtectedRoute>} />
            </Route>

            {/* 3D View — fullscreen, outside Layout shell */}
            <Route path="/layouts/:id/3d" element={<Layout3DView />} />

            <Route path="*" element={<Navigate to="/signin" replace />} />
          </Routes>
        </Router>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
