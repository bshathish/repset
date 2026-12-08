import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '@/providers/auth-provider'
import { AppShell } from '@/components/layout/app-shell'
import { PageSpinner } from '@/components/ui/spinner'
import { ErrorBoundary } from '@/components/ui/error-boundary'

const LoginPage = lazy(() => import('@/pages/login'))
const TodayPage = lazy(() => import('@/pages/today'))
const PlanPage = lazy(() => import('@/pages/plan'))
const HistoryPage = lazy(() => import('@/pages/history'))
const StatsPage = lazy(() => import('@/pages/stats'))
const EnergyPage = lazy(() => import('@/pages/energy'))
const ExercisesPage = lazy(() => import('@/pages/exercises'))
const WeightPage = lazy(() => import('@/pages/weight'))
const SettingsPage = lazy(() => import('@/pages/settings'))

function App() {
  const { user, loading } = useAuth()

  if (loading) return <PageSpinner />

  return (
    <ErrorBoundary>
      <Suspense fallback={<PageSpinner />}>
        <Routes>
          {!user ? (
            <>
              <Route path="/" element={<LoginPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </>
          ) : (
            <Route element={<AppShell />}>
              <Route index element={<TodayPage />} />
              <Route path="plan" element={<PlanPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="stats" element={<StatsPage />} />
              <Route path="energy" element={<EnergyPage />} />
              <Route path="exercises" element={<ExercisesPage />} />
              <Route path="weight" element={<WeightPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          )}
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}

export default App
