import React, { Suspense } from 'react';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
// Future flags to suppress React Router deprecation warnings
const routerFutureFlags = {
  v7_startTransition: true,
  v7_relativeSplatPath: true
};
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import { AccessibilityProvider } from '@/context/AccessibilityContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { OfficeStoreProvider } from '@/context/OfficeStoreContext';
import ErrorBoundary from '@/components/ErrorBoundary';
import ProtectedRoute from '@/components/ProtectedRoute';

// Lazy load shared overlays and layouts so the shell stays light on first paint.
const AlertCenter = React.lazy(() => import('@/components/ui/AlertCenter'));
const LanguagePopup = React.lazy(() => import('@/components/ui/LanguagePopup'));
const CitizenLayout = React.lazy(() => import('@/components/citizen/CitizenLayout'));
const AdminLayout = React.lazy(() => import('@/components/admin/AdminLayout'));

// Lazy load Citizen Pages
const Landing = React.lazy(() => import('@/pages/Landing'));
const MapDashboard = React.lazy(() => import('@/pages/MapDashboard'));
const OfficeDetail = React.lazy(() => import('@/pages/OfficeDetail'));
const TokenDetail = React.lazy(() => import('@/pages/TokenDetail'));
const Analytics = React.lazy(() => import('@/pages/Analytics'));
const SmartAlerts = React.lazy(() => import('@/pages/SmartAlerts'));
const Profile = React.lazy(() => import('@/pages/Profile'));
const CitizenAuth = React.lazy(() => import('@/pages/CitizenAuth'));
const About = React.lazy(() => import('@/pages/About'));
const PrivacySecurity = React.lazy(() => import('@/pages/PrivacySecurity'));
const HelpSupport = React.lazy(() => import('@/pages/HelpSupport'));

// Lazy load Admin Pages
const AdminDashboard     = React.lazy(() => import('@/pages/admin/AdminDashboard'));
const AdminQueue         = React.lazy(() => import('@/pages/admin/AdminQueue'));
const AdminAnalytics     = React.lazy(() => import('@/pages/admin/AdminAnalytics'));
const AdminOfficeManager = React.lazy(() => import('@/pages/admin/AdminOfficeManager'));
const AdminServices      = React.lazy(() => import('@/pages/admin/AdminServices'));
const AdminTickets       = React.lazy(() => import('@/pages/admin/AdminTickets'));
const Login              = React.lazy(() => import('@/pages/Login'));

const LoadingFallback = () => (
  <div className="fixed inset-0 flex items-center justify-center bg-background">
    <div className="text-center">
      <div className="w-10 h-10 border-4 border-[#0B1F3A]/20 border-t-[#0B1F3A] rounded-full animate-spin mx-auto mb-3" />
      <p className="font-inter text-sm text-muted-foreground">Loading...</p>
    </div>
  </div>
);

const AuthenticatedApp = () => {
  const { isLoadingAuth, authError, navigateToLogin } = useAuth();

  if (isLoadingAuth) {
    return <LoadingFallback />;
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        {/* Citizen App Routes */}
        <Route element={<CitizenLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/map" element={<MapDashboard />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/alerts" element={<SmartAlerts />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/auth" element={<CitizenAuth />} />
          <Route path="/office/:id" element={<OfficeDetail />} />
          <Route path="/token/:id" element={<TokenDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<PrivacySecurity />} />
          <Route path="/support" element={<HelpSupport />} />
        </Route>

        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />

        {/* Admin Routes (Protected - Requires 'admin' role) */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="queue" element={<AdminQueue />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="offices" element={<AdminOfficeManager />} />
            <Route path="services" element={<AdminServices />} />
            <Route path="tickets" element={<AdminTickets />} />
          </Route>
        </Route>

        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </Suspense>
  );
};

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <LanguageProvider>
            <AccessibilityProvider>
              <OfficeStoreProvider>
                <Router future={routerFutureFlags}>
                  <Suspense fallback={null}>
                    <AlertCenter />
                    <LanguagePopup />
                  </Suspense>
                  <AuthenticatedApp />
                </Router>
                <Toaster />
              </OfficeStoreProvider>
            </AccessibilityProvider>
          </LanguageProvider>
        </QueryClientProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
