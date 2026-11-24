import { lazy, Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { BrowserRouter as Router, Navigate, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CapstoneProvider } from './contexts/CapstoneProvider';
import { LicenseProvider } from './contexts/LicenseContext';
import { PermissionsProvider } from './contexts/PermissionsContext';
import ErrorFallback from './components/ErrorFallback';
import LicenseGuard from './components/guards/LicenseGuard';
import LandingGuard from './components/guards/LandingGuard';
import DownloadGuard from './components/guards/DownloadGuard';
import PlanFeatureGuard from './components/guards/PlanFeatureGuard';
import RouteFallback from './components/RouteFallback';
import { PLAN_FEATURES } from './config/planFeatures';
import AuthLayout from './components/layouts/AuthLayout';
import NavigationLoader from './components/NavigationLoader';
import SessionManager from './components/SessionManager';
import PermissionGuard from './components/guards/PermissionGuard';

const Dashboard = lazy(() => import('./components/layouts/Dashboard'));
const Home = lazy(() => import('./pages/Home'));
const VipMembership = lazy(() => import('./pages/VipMembership'));
const ClinicAnalytics = lazy(() => import('./pages/ClinicAnalytics'));
const About = lazy(() => import('./pages/About'));
const Theme = lazy(() => import('./pages/Theme'));
const Access = lazy(() => import('./pages/Access'));
const Staffs = lazy(() => import('./pages/Staffs'));
const StaffProfile = lazy(() => import('./pages/StaffProfile'));
const Customers = lazy(() => import('./pages/Customers'));
const CustomerProfile = lazy(() => import('./pages/CustomerProfile'));
const License = lazy(() => import('./pages/License'));
const LicenseExpiredPage = lazy(() => import('./pages/LicenseExpiredPage'));
const MaintenancePage = lazy(() => import('./pages/MaintenancePage'));
const LicenseDetails = lazy(() => import('./pages/LicenseDetails'));
const Settings = lazy(() => import('./pages/Settings'));
const Legality = lazy(() => import('./pages/Legality'));
const Services = lazy(() => import('./pages/Services'));
const Appointments = lazy(() => import('./pages/Appointments'));
const AppointmentDetail = lazy(() => import('./pages/AppointmentDetail'));
const Transactions = lazy(() => import('./pages/Transactions'));
const Messages = lazy(() => import('./pages/Messages'));
const Landing = lazy(() => import('./pages/Landing'));
const Download = lazy(() => import('./pages/Download'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const CookiePolicy = lazy(() => import('./pages/CookiePolicy'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const PaymentReturn = lazy(() => import('./pages/PaymentReturn'));

const DASHBOARD_ROUTES = [
  { path: '/', permission: '/dashboard', page: Home },
  { path: '/vip', permission: '/dashboard', page: VipMembership },
  { path: '/analytics', redirect: '/dashboard/reports' },
  { path: '/reports', permission: '/dashboard/reports', page: ClinicAnalytics },
  { path: '/about', page: About },
  { path: '/theme', permission: '/dashboard/theme', feature: PLAN_FEATURES.THEME_SETTINGS, page: Theme },
  { path: '/theme/palette', permission: '/dashboard/theme', feature: PLAN_FEATURES.THEME_SETTINGS, page: Theme },
  { path: '/access', permission: '/dashboard/access', feature: PLAN_FEATURES.ACCESS_RIGHTS, page: Access },
  { path: '/staffs', permission: '/dashboard/staffs', page: Staffs },
  { path: '/staffs/:staffId', permission: '/dashboard/staffs', page: StaffProfile },
  { path: '/customers', permission: '/dashboard/customers', page: Customers },
  { path: '/customers/:customerId', permission: '/dashboard/customers', page: CustomerProfile },
  { path: '/licensing', permission: '/dashboard/licensing', feature: PLAN_FEATURES.LICENSING_UI, page: LicenseDetails },
  { path: '/services', permission: '/dashboard/services', page: Services },
  { path: '/appointments', permission: '/dashboard/appointments', page: Appointments },
  { path: '/appointments/:appointmentId', permission: '/dashboard/appointments', page: AppointmentDetail },
  { path: '/pos', permission: '/dashboard/pos', page: Transactions },
  { path: '/messages', permission: '/dashboard/messages', feature: PLAN_FEATURES.CUSTOMER_CHAT, page: Messages },
  { path: '/legality', permission: '/dashboard/legality', feature: PLAN_FEATURES.LEGALITY, page: Legality },
  { path: '/settings', permission: '/dashboard/settings', page: Settings },
];

function suspended(page) {
  return (
    <Suspense fallback={<RouteFallback />}>
      {page}
    </Suspense>
  );
}

function dashboardElement(route) {
  const Page = route.page;
  let element = suspended(<Page />);
  if (route.feature) {
    element = (
      <PlanFeatureGuard feature={route.feature} fallback="/dashboard">
        {element}
      </PlanFeatureGuard>
    );
  }
  if (route.permission) {
    element = <PermissionGuard path={route.permission}>{element}</PermissionGuard>;
  }
  return element;
}

function App() {
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <CapstoneProvider>
      <AuthProvider>
        <PermissionsProvider>
          <LicenseProvider>
          <Router>
            <NavigationLoader>
              <SessionManager />
              <Routes>
              <Route path="/" element={<LandingGuard>{suspended(<Landing />)}</LandingGuard>} />
              <Route
                path="/download"
                element={(
                  <LandingGuard>
                    <PlanFeatureGuard feature={PLAN_FEATURES.DOWNLOAD_APP} fallback="/">
                      <DownloadGuard>
                        {suspended(<Download />)}
                      </DownloadGuard>
                    </PlanFeatureGuard>
                  </LandingGuard>
                )}
              />
              <Route path="/privacy-policy" element={suspended(<PrivacyPolicy />)} />
              <Route path="/terms-of-service" element={suspended(<TermsOfService />)} />
              <Route path="/cookie-policy" element={suspended(<CookiePolicy />)} />
              <Route path="/license" element={suspended(<License />)} />
              <Route path="/license-expired" element={suspended(<LicenseExpiredPage />)} />
              <Route path="/maintenance" element={suspended(<MaintenancePage />)} />
              <Route path="/payment/return" element={suspended(<PaymentReturn />)} />
              <Route element={<AuthLayout />}>
                <Route path="/login" element={suspended(<Login />)} />
                <Route path="/signup" element={suspended(<Signup />)} />
              </Route>

              <Route
                path="/dashboard/*"
                element={suspended(
                  <LicenseGuard>
                    <Dashboard>
                      <Routes>
                        {DASHBOARD_ROUTES.map((route) => (
                          <Route
                            key={route.path}
                            path={route.path}
                            element={route.redirect
                              ? <Navigate to={route.redirect} replace />
                              : dashboardElement(route)}
                          />
                        ))}
                      </Routes>
                    </Dashboard>
                  </LicenseGuard>,
                )}
              />
              </Routes>
            </NavigationLoader>
          </Router>
          </LicenseProvider>
        </PermissionsProvider>
      </AuthProvider>
      </CapstoneProvider>
    </ErrorBoundary>
  );
}

export default App;
