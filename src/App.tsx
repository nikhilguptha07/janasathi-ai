import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { LanguageProvider } from './context/LanguageContext'
import { MotionProvider } from './context/MotionContext'
import { SessionProvider } from './context/SessionContext'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { MainLayout } from './components/layout/MainLayout'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { DashboardPage } from './pages/DashboardPage'
import { SchemesPage } from './pages/SchemesPage'
import { SchemeDetailsPage } from './pages/SchemeDetailsPage'
import { EligibilityPage } from './pages/EligibilityPage'
import { DocumentsPage } from './pages/DocumentsPage'
import { JourneyPage } from './pages/JourneyPage'
import { AssistantPage } from './pages/AssistantPage'
import { SettingsPage } from './pages/SettingsPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { AboutPage } from './pages/AboutPage'
import { NotFoundPage } from './pages/NotFoundPage'

export function App() {
  return (
    <LanguageProvider>
      <MotionProvider>
        <SessionProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<MainLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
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
                <Route path="/eligibility" element={<EligibilityPage />} />
                <Route path="/documents" element={<DocumentsPage />} />
                <Route path="/journey" element={<JourneyPage />} />
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </SessionProvider>
      </MotionProvider>
    </LanguageProvider>
  )
}

export default App
