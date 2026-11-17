import { ErrorBoundary } from 'react-error-boundary';
import { BrowserRouter as Router, Navigate, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CapstoneProvider } from './contexts/CapstoneProvider';
import { LicenseProvider } from './contexts/LicenseContext';
import { PermissionsProvider } from './contexts/PermissionsContext';
import ErrorFallback from './components/ErrorFallback';
import Dashboard from './components/Dashboard';
import LicenseGuard from './components/LicenseGuard';
import LandingGuard from './components/LandingGuard';
import DownloadGuard from './components/DownloadGuard';
import PlanFeatureGuard from './components/PlanFeatureGuard';
import { PLAN_FEATURES } from './config/planFeatures';
import Home from './pages/Home';
import VipMembership from './pages/VipMembership';
import ClinicAnalytics from './pages/ClinicAnalytics';
import About from './pages/About';
import Theme from './pages/theme/Theme';
import Access from './pages/Access';
import Staffs from './pages/Staffs';
import StaffProfile from './pages/StaffProfile';
import Customers from './pages/Customers';
import CustomerProfile from './pages/CustomerProfile';
import License from './pages/License';
import LicenseExpiredPage from './pages/LicenseExpiredPage';
import MaintenancePage from './pages/MaintenancePage';
import LicenseDetails from './pages/LicenseDetails';
import Settings from './pages/Settings';
import Legality from './pages/Legality';
import Services from './pages/Services';
import Appointments from './pages/Appointments';
import AppointmentDetail from './pages/AppointmentDetail';
import Transactions from './pages/Transactions';
import Messages from './pages/Messages';
import Landing from './pages/Landing';
import Download from './pages/Download';
import PrivacyPolicy from './pages/legal/PrivacyPolicy';
import TermsOfService from './pages/legal/TermsOfService';
import CookiePolicy from './pages/legal/CookiePolicy';
import Login from './pages/Login';
import Signup from './pages/Signup';
import PaymentReturn from './pages/PaymentReturn';
import AuthLayout from './components/auth/AuthLayout';
import NavigationLoader from './components/NavigationLoader';
import SessionManager from './components/SessionManager';
import PermissionGuard from './components/PermissionGuard';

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
              {/* Public Routes */}
              <Route path="/" element={<LandingGuard><Landing /></LandingGuard>} />
              <Route
                path="/download"
                element={(
                  <LandingGuard>
                    <PlanFeatureGuard feature={PLAN_FEATURES.DOWNLOAD_APP} fallback="/">
                      <DownloadGuard>
                        <Download />
                      </DownloadGuard>
                    </PlanFeatureGuard>
                  </LandingGuard>
                )}
              />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/terms-of-service" element={<TermsOfService />} />
              <Route path="/cookie-policy" element={<CookiePolicy />} />
              <Route path="/license" element={<License />} />
              <Route path="/license-expired" element={<LicenseExpiredPage />} />
              <Route path="/maintenance" element={<MaintenancePage />} />
              <Route path="/payment/return" element={<PaymentReturn />} />
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
              </Route>

              {/* Dashboard Routes — requires auth + active registered license */}
              <Route
                path="/dashboard/*"
                element={
                  <LicenseGuard>
                    <Dashboard>
                      <Routes>
                        <Route
                          path="/"
                          element={(
                            <PermissionGuard path="/dashboard">
                              <Home />
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/vip"
                          element={(
                            <PermissionGuard path="/dashboard">
                              <VipMembership />
                            </PermissionGuard>
                          )}
                        />
                        <Route path="/analytics" element={<Navigate to="/dashboard/reports" replace />} />
                        <Route
                          path="/reports"
                          element={(
                            <PermissionGuard path="/dashboard/reports">
                              <ClinicAnalytics />
                            </PermissionGuard>
                          )}
                        />
                        <Route path="/about" element={<About />} />
                        <Route
                          path="/theme"
                          element={(
                            <PermissionGuard path="/dashboard/theme">
                              <PlanFeatureGuard feature={PLAN_FEATURES.THEME_SETTINGS} fallback="/dashboard">
                                <Theme />
                              </PlanFeatureGuard>
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/theme/palette"
                          element={(
                            <PermissionGuard path="/dashboard/theme">
                              <PlanFeatureGuard feature={PLAN_FEATURES.THEME_SETTINGS} fallback="/dashboard">
                                <Theme />
                              </PlanFeatureGuard>
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/access"
                          element={(
                            <PermissionGuard path="/dashboard/access">
                              <PlanFeatureGuard feature={PLAN_FEATURES.ACCESS_RIGHTS} fallback="/dashboard">
                                <Access />
                              </PlanFeatureGuard>
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/staffs"
                          element={(
                            <PermissionGuard path="/dashboard/staffs">
                              <Staffs />
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/staffs/:staffId"
                          element={(
                            <PermissionGuard path="/dashboard/staffs">
                              <StaffProfile />
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/customers"
                          element={(
                            <PermissionGuard path="/dashboard/customers">
                              <Customers />
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/customers/:customerId"
                          element={(
                            <PermissionGuard path="/dashboard/customers">
                              <CustomerProfile />
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/licensing"
                          element={(
                            <PermissionGuard path="/dashboard/licensing">
                              <PlanFeatureGuard feature={PLAN_FEATURES.LICENSING_UI} fallback="/dashboard">
                                <LicenseDetails />
                              </PlanFeatureGuard>
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/services"
                          element={(
                            <PermissionGuard path="/dashboard/services">
                              <Services />
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/appointments"
                          element={(
                            <PermissionGuard path="/dashboard/appointments">
                              <Appointments />
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/appointments/:appointmentId"
                          element={(
                            <PermissionGuard path="/dashboard/appointments">
                              <AppointmentDetail />
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/pos"
                          element={(
                            <PermissionGuard path="/dashboard/pos">
                              <Transactions />
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/messages"
                          element={(
                            <PermissionGuard path="/dashboard/messages">
                              <PlanFeatureGuard feature={PLAN_FEATURES.CUSTOMER_CHAT} fallback="/dashboard">
                                <Messages />
                              </PlanFeatureGuard>
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/legality"
                          element={(
                            <PermissionGuard path="/dashboard/legality">
                              <PlanFeatureGuard feature={PLAN_FEATURES.LEGALITY} fallback="/dashboard">
                                <Legality />
                              </PlanFeatureGuard>
                            </PermissionGuard>
                          )}
                        />
                        <Route
                          path="/settings"
                          element={(
                            <PermissionGuard path="/dashboard/settings">
                              <Settings />
                            </PermissionGuard>
                          )}
                        />
                      </Routes>
                    </Dashboard>
                  </LicenseGuard>
                }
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
