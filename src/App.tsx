import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { LanguageProvider } from './context/LanguageContext'
import { MotionProvider } from './context/MotionContext'
import { SessionProvider } from './context/SessionContext'
import { useSession } from './context/contextStore'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { IrisTransitionProvider } from './components/layout/IrisPageTransition'
import { NavigationMorphProvider } from './components/layout/NavigationMorphProvider'
import { MainLayout } from './components/layout/MainLayout'
import { WorkspaceLayout } from './components/layout/WorkspaceLayout'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { HomePage } from './pages/HomePage'

const IrisGenesisRouteLayout = lazy(() =>
  import('./components/auth/IrisGenesisAuthShell').then((m) => ({
    default: m.IrisGenesisRouteLayout,
  })),
)

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
)
const VerifyOtpPage = lazy(() =>
  import('./pages/VerifyOtpPage').then((m) => ({ default: m.VerifyOtpPage })),
)
const AuthCallbackPage = lazy(() =>
  import('./pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })),
)
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const SchemesPage = lazy(() =>
  import('./pages/SchemesPage').then((m) => ({ default: m.SchemesPage })),
)
const SchemeDetailsPage = lazy(() =>
  import('./pages/SchemeDetailsPage').then((m) => ({ default: m.SchemeDetailsPage })),
)
const EligibilityPage = lazy(() =>
  import('./pages/EligibilityPage').then((m) => ({ default: m.EligibilityPage })),
)
const DocumentsPage = lazy(() =>
  import('./pages/DocumentsPage').then((m) => ({ default: m.DocumentsPage })),
)
const JourneyPage = lazy(() =>
  import('./pages/JourneyPage').then((m) => ({ default: m.JourneyPage })),
)
const AssistantPage = lazy(() =>
  import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage })),
)
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)
const ComparePage = lazy(() =>
  import('./pages/ComparePage').then((m) => ({ default: m.ComparePage })),
)
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })),
)
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })),
)
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[65vh] w-full items-center justify-center bg-[#F8FAFC] px-4"
    >
      <div className="flex items-center gap-3 rounded-full border border-[#0B1528]/15 bg-[#F8FAFC] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0B1528] shadow-sm">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#047857]" />
        <span>Loading workspace...</span>
      </div>
    </div>
  )
}

function AuthCallbackCoordinator() {
  const {
    authLoading,
    isAuthenticated,
    hasPendingOtp,
    authCallbackStatus,
    consumeAuthCallbackRedirect,
  } = useSession()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (authLoading || authCallbackStatus === 'idle' || authCallbackStatus === 'processing') {
      return
    }

    if (authCallbackStatus === 'authenticated') {
      if (hasPendingOtp) {
        consumeAuthCallbackRedirect()
        if (location.pathname !== '/verify-otp') {
          navigate('/verify-otp', { replace: true, state: { skipIrisGenesis: true } })
        }
        return
      }
      if (isAuthenticated) {
        consumeAuthCallbackRedirect()
        if (
          location.pathname === '/' ||
          location.pathname === '/login' ||
          location.pathname === '/register' ||
          location.pathname === '/verify-otp' ||
          location.pathname === '/auth/callback'
        ) {
          navigate('/dashboard', { replace: true })
        }
      }
      return
    }

    if (authCallbackStatus === 'error') {
      consumeAuthCallbackRedirect()
      if (location.pathname !== '/login' && location.pathname !== '/auth/callback') {
        navigate('/login', { replace: true })
      }
    }
  }, [
    authLoading,
    authCallbackStatus,
    consumeAuthCallbackRedirect,
    hasPendingOtp,
    isAuthenticated,
    location.pathname,
    navigate,
  ])

  return null
}

export function App() {
  return (
    <ErrorBoundary>
    <LanguageProvider>
      <MotionProvider>
        <SessionProvider>
          <BrowserRouter>
            <AuthCallbackCoordinator />
            <NavigationMorphProvider>
              <IrisTransitionProvider>
                <Suspense fallback={<RouteLoadingFallback />}>
                <Routes>
                  {/* Dedicated Full-Screen Architectural Authentication Gateway (No Public Navbar/Footer) */}
                  <Route path="/auth/callback" element={<AuthCallbackPage />} />
                  <Route element={<IrisGenesisRouteLayout />}>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/verify-otp" element={<VerifyOtpPage />} />
                  </Route>

                  {/* Public Editorial Pages (Horizontal Navbar) */}
                  <Route element={<MainLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>

                  {/* Functional Application Workspace Pages (Midnight Navy Sidebar) */}
                  <Route element={<WorkspaceLayout />}>
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <DashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/schemes" element={<SchemesPage />} />
                    <Route path="/schemes/:slug" element={<SchemeDetailsPage />} />
                    <Route path="/compare" element={<ComparePage />} />
                    <Route path="/eligibility" element={<EligibilityPage />} />
                    <Route path="/documents" element={<DocumentsPage />} />
                    <Route path="/journey" element={<JourneyPage />} />
                    <Route path="/assistant" element={<AssistantPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </IrisTransitionProvider>
            </NavigationMorphProvider>
          </BrowserRouter>
        </SessionProvider>
      </MotionProvider>
    </LanguageProvider>
    </ErrorBoundary>
  )
}

export default App
