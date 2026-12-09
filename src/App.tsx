import React, { useEffect, useRef, lazy, Suspense } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate,
  useLocation 
} from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthProvider';
import { ThemeProvider } from './ThemeProvider';
import { SidebarProvider, useSidebar } from './SidebarContext';
import Navigation from './components/Navigation';

// Route-level Code Splitting for ultra-fast bundle loading
const Login = lazy(() => import('./components/Login'));
const SignUp = lazy(() => import('./components/SignUp'));
const ForgotPassword = lazy(() => import('./components/ForgotPassword'));
const ResetPassword = lazy(() => import('./components/ResetPassword'));
const Dashboard = lazy(() => import('./components/Dashboard'));
const Profile = lazy(() => import('./components/Profile'));
const Settings = lazy(() => import('./components/Settings'));
const UserManagement = lazy(() => import('./components/UserManagement'));
const DemographicSettings = lazy(() => import('./components/DemographicSettings'));
const VoterManagement = lazy(() => import('./components/VoterManagement'));
const VoterSurvey = lazy(() => import('./components/VoterSurvey'));
const ElectionSetup = lazy(() => import('./components/ElectionSetup'));
const SurveyManagement = lazy(() => import('./components/SurveyManagement'));
const VolunteerManagement = lazy(() => import('./components/VolunteerManagement'));
const BoothAgentManagement = lazy(() => import('./components/BoothAgentManagement'));
const Benefits = lazy(() => import('./components/Benefits'));
const PredictionsAnalytics = lazy(() => import('./components/PredictionsAnalytics'));
const AdminSentimentComparison = lazy(() => import('./components/AdminSentimentComparison'));
const FinanceTracker = lazy(() => import('./components/FinanceTracker'));
const WBSender = lazy(() => import('./components/WBSender'));
const MandalManagement = lazy(() => import('./components/MandalManagement'));
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./components/TermsOfService'));
const BroadcastFeedView = lazy(() => import('./components/BroadcastFeedView'));

function PageLoader() {
  return (
    <div className="flex-1 min-h-[50vh] flex flex-col items-center justify-center p-8 text-zinc-400">
      <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mb-3"></div>
      <p className="text-xs font-medium tracking-wide text-zinc-500 dark:text-zinc-400 uppercase">Loading module...</p>
    </div>
  );
}

function ScrollToTop() {
  const { pathname, search } = useLocation();

  React.useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTo(0, 0);
    document.body.scrollTo(0, 0);
    const scrollContainers = document.querySelectorAll('main, [data-scroll-container]');
    scrollContainers.forEach((el) => {
      el.scrollTo(0, 0);
    });
  }, [pathname, search]);

  return null;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
  const { isCollapsed } = useSidebar();
  const { pathname } = useLocation();
  const mainRef = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    window.scrollTo(0, 0);
    if (mainRef.current) {
      mainRef.current.scrollTo(0, 0);
    }
  }, [pathname]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user && !profile) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="min-h-screen text-zinc-900 dark:text-zinc-100 flex flex-col md:flex-row">
      <Navigation />
      <main ref={mainRef} className={`flex-1 min-w-0 overflow-x-hidden transition-all duration-200 min-h-screen ${isCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
        <div className="w-full px-4 sm:px-6 md:px-8 py-5 sm:py-6 min-w-0">
          <Suspense fallback={<PageLoader />}>
            {children}
          </Suspense>
        </div>
      </main>
    </div>
  );
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (user || profile) {
    return <Navigate to="/dashboard" />;
  }

  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-zinc-950">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    }>
      {children}
    </Suspense>
  );
}

function PermissionRoute({ children, moduleId }: { children: React.ReactNode, moduleId: string }) {
  const { profile, isSuperAdmin, user, loading } = useAuth();
  
  if (loading) return null;
  
  const userEmail = (user?.email || profile?.email || '').toLowerCase().trim();
  const isSuper = isSuperAdmin || userEmail === 'vijaychauhanofficial01@gmail.com';
  const userRole = (profile?.role || (user as any)?.role || '').toLowerCase();

  // Super admins and dashboard route are always allowed
  if (isSuper || userRole === 'super_admin' || moduleId === 'dashboard') {
    return <>{children}</>;
  }

  if (!profile || profile.disabled || userRole === 'guest') {
    return <Navigate to="/dashboard" replace />;
  }

  const permKey = moduleId === 'predictions'
    ? (profile.permissions?.predictions ?? profile.permissions?.analytics ?? profile.rights?.predictions ?? profile.rights?.analytics)
    : (moduleId === 'survey_campaigns' ? (profile.permissions?.survey_campaigns ?? profile.permissions?.surveys ?? profile.rights?.survey_campaigns ?? profile.rights?.surveys)
    : (profile.permissions?.[moduleId] ?? profile.rights?.[moduleId]));

  const hasAccess = Boolean(
    permKey === true || 
    permKey === 1 || 
    permKey === '*' ||
    (typeof permKey === 'string' && permKey.length > 0) ||
    (Array.isArray(permKey) && permKey.length > 0)
  );
  
  if (!hasAccess) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return <>{children}</>;
}

function SuperAdminRoute({ children }: { children: React.ReactNode }) {
  const { profile, isSuperAdmin, user, loading } = useAuth();
  
  if (loading) return null;
  
  const userEmail = (user?.email || profile?.email || '').toLowerCase().trim();
  const isSuper = isSuperAdmin || userEmail === 'vijaychauhanofficial01@gmail.com';

  if (!isSuper) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <SidebarProvider>
        <AuthProvider>
          <Router>
            <ScrollToTop />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
                <Route path="/signup" element={<PublicRoute><SignUp /></PublicRoute>} />
                <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
                <Route path="/reset-password" element={<ResetPassword />} />
                
                {/* Public Legal & Policy Pages (accessible without login) */}
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/terms-of-service" element={<TermsOfService />} />

                {/* Public WhatsApp Extension Live Stream Feeds (Token-verified, accessible without app login) */}
                <Route path="/broadcast-feed/:token" element={<BroadcastFeedView />} />
                <Route path="/voter-feed/:token" element={<BroadcastFeedView />} />
                <Route path="/w/:token" element={<BroadcastFeedView />} />
                
                <Route path="/dashboard" element={<ProtectedRoute><PermissionRoute moduleId="dashboard"><Dashboard /></PermissionRoute></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute><PermissionRoute moduleId="users"><UserManagement /></PermissionRoute></ProtectedRoute>} />
                <Route path="/admin/surveys" element={<ProtectedRoute><PermissionRoute moduleId="survey_campaigns"><SurveyManagement /></PermissionRoute></ProtectedRoute>} />
                <Route path="/admin/demographics" element={<ProtectedRoute><PermissionRoute moduleId="demographics"><DemographicSettings /></PermissionRoute></ProtectedRoute>} />
                <Route path="/admin/elections" element={<ProtectedRoute><PermissionRoute moduleId="elections"><ElectionSetup /></PermissionRoute></ProtectedRoute>} />
                <Route path="/voters" element={<ProtectedRoute><PermissionRoute moduleId="voters"><VoterManagement /></PermissionRoute></ProtectedRoute>} />
                <Route path="/surveys" element={<ProtectedRoute><PermissionRoute moduleId="surveys"><VoterSurvey /></PermissionRoute></ProtectedRoute>} />
                <Route path="/admin/volunteers" element={<ProtectedRoute><PermissionRoute moduleId="volunteers"><VolunteerManagement /></PermissionRoute></ProtectedRoute>} />
                <Route path="/admin/booths" element={<ProtectedRoute><PermissionRoute moduleId="booths"><BoothAgentManagement /></PermissionRoute></ProtectedRoute>} />
                <Route path="/admin/benefits" element={<ProtectedRoute><PermissionRoute moduleId="benefits"><Benefits /></PermissionRoute></ProtectedRoute>} />
                <Route path="/admin/finance" element={<ProtectedRoute><PermissionRoute moduleId="finance"><FinanceTracker /></PermissionRoute></ProtectedRoute>} />
                <Route path="/admin/whatsapp" element={<ProtectedRoute><PermissionRoute moduleId="whatsapp"><WBSender /></PermissionRoute></ProtectedRoute>} />
                <Route path="/admin/mandals" element={<ProtectedRoute><PermissionRoute moduleId="mandals"><MandalManagement /></PermissionRoute></ProtectedRoute>} />
                <Route path="/admin/analytics" element={<ProtectedRoute><PermissionRoute moduleId="predictions"><PredictionsAnalytics /></PermissionRoute></ProtectedRoute>} />
                <Route path="/admin/sentiment-comparison" element={<ProtectedRoute><PermissionRoute moduleId="sentiment_comparison"><AdminSentimentComparison /></PermissionRoute></ProtectedRoute>} />
                
                <Route path="/" element={<Navigate to="/dashboard" />} />
              </Routes>
            </Suspense>
          </Router>
      </AuthProvider>
      </SidebarProvider>
    </ThemeProvider>
  );
}
