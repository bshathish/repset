import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '@/providers/auth-provider'
import { AppShell } from '@/components/layout/app-shell'
import { PageSpinner } from '@/components/ui/spinner'
import { ErrorBoundary } from '@/components/ui/error-boundary'

const LoginPage = lazy(() => import('@/pages/login'))
const TodayPage = lazy(() => import('@/pages/today'))
const HistoryPage = lazy(() => import('@/pages/history'))
const StatsPage = lazy(() => import('@/pages/stats'))
const EnergyPage = lazy(() => import('@/pages/energy'))
const ExercisesPage = lazy(() => import('@/pages/exercises'))
const SettingsPage = lazy(() => import('@/pages/settings'))

function Protected({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <PageSpinner />
  if (!user) return <Navigate to="/login" replace />
  return children
}

function App() {
  const { user, loading } = useAuth()

  return (
    <ErrorBoundary>
      <Routes>
        <Route
          path="/login"
          element={
            loading ? (
              <PageSpinner />
            ) : user ? (
              <Navigate to="/" replace />
            ) : (
              <Suspense fallback={<PageSpinner />}>
                <LoginPage />
              </Suspense>
            )
          }
        />
        <Route
          element={
            <Protected>
              <AppShell />
            </Protected>
          }
        >
          <Route index element={<TodayPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/energy" element={<EnergyPage />} />
          <Route path="/exercises" element={<ExercisesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  )
}

export default App
