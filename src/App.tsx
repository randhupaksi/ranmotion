import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppProvider } from './app/AppProvider'
import SiteLayout from './components/SiteLayout'
import ErrorBoundary from './components/ErrorBoundary'
import { RouteSkeleton } from './components/LoadingSkeleton'
import HomePage from './pages/HomePage'
// Keep a brief branded intro without delaying the app once its first route has rendered.
const BOOT_LOADER_MIN_MS = 320

const LearnPage = lazy(() => import('./pages/LearnPage'))
const LessonPage = lazy(() => import('./pages/LessonPage'))
const PlaygroundPage = lazy(() => import('./pages/PlaygroundPage'))
const ChallengesPage = lazy(() => import('./pages/ChallengesPage'))
const ChallengePage = lazy(() => import('./pages/ChallengePage'))
const ProgressPage = lazy(() => import('./pages/ProgressPage'))
const ReferencePage = lazy(() => import('./pages/ReferencePage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

function DismissInitialLoader() {
  useEffect(() => {
    const loader = document.getElementById('initial-loader')
    if (!loader) return

    const startedAt = Number(loader.getAttribute('data-started-at'))
    const elapsed = Number.isFinite(startedAt) ? performance.now() - startedAt : 0
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const wait = prefersReducedMotion ? 0 : Math.max(0, BOOT_LOADER_MIN_MS - elapsed)
    let removeTimeout = 0
    const readyTimeout = window.setTimeout(() => {
      loader.classList.add('is-ready')
      removeTimeout = window.setTimeout(() => loader.remove(), 260)
    }, wait)

    return () => {
      window.clearTimeout(readyTimeout)
      window.clearTimeout(removeTimeout)
    }
  }, [])

  return null
}

export default function App() {
  return (
    <AppProvider>
      <DismissInitialLoader />
      <ErrorBoundary fullScreen>
        <Suspense fallback={<RouteSkeleton />}>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route index element={<HomePage />} />
              <Route path="learn" element={<LearnPage />} />
              <Route path="learn/:lessonId" element={<LessonPage />} />
              <Route path="playground" element={<PlaygroundPage />} />
              <Route path="challenges" element={<ChallengesPage />} />
              <Route path="challenges/:lessonId" element={<ChallengePage />} />
              <Route path="progress" element={<ProgressPage />} />
              <Route path="reference" element={<ReferencePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </AppProvider>
  )
}
