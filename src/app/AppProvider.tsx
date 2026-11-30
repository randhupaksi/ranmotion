import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Copy, Locale } from '../data/types'

const PROGRESS_KEY = 'ranmotion.progress.v1'
const SETTINGS_KEY = 'ranmotion.settings.v1'
type Progress = {
  completed: string[]
  challenges: string[]
  lastLesson: string | null
}
type Settings = { locale: Locale; motion: boolean | null }
const empty: Progress = { completed: [], challenges: [], lastLesson: null }
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function isStringList(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.length <= 100 && value.every(item => typeof item === 'string')
  )
}
function parseProgress(value: unknown): Progress | null {
  if (!isRecord(value)) return null
  const { completed, challenges, lastLesson } = value
  if (
    !isStringList(completed) ||
    !isStringList(challenges) ||
    !(lastLesson === null || typeof lastLesson === 'string')
  )
    return null
  return { completed, challenges, lastLesson }
}
function parseSettings(value: unknown): Settings | null {
  if (!isRecord(value)) return null
  const { locale, motion } = value
  if (!(locale === 'id' || locale === 'en') || !(motion === null || typeof motion === 'boolean'))
    return null
  return { locale, motion }
}
function read<T>(key: string, parse: (value: unknown) => T | null, fallback: T) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return { data: fallback, available: true }
    const data = parse(JSON.parse(raw))
    return { data: data ?? fallback, available: data !== null }
  } catch {
    return { data: fallback, available: false }
  }
}
interface AppState extends Progress {
  locale: Locale
  c: (id: string, en: string) => string
  text: (copy: Copy) => string
  setLocale: (locale: Locale) => void
  reducedMotion: boolean
  toggleMotion: () => void
  storageAvailable: boolean
  /** Lesson completion is only ever set by the learner's own lesson action. */
  completeLesson: (id: string) => void
  /** Challenge completion is tracked separately and never marks the lesson complete. */
  completeChallenge: (id: string) => void
  visitLesson: (id: string) => void
  resetProgress: () => void
}
const Context = createContext<AppState | null>(null)
export function AppProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => read(PROGRESS_KEY, parseProgress, empty))
  const [initialSettings] = useState(() =>
    read(SETTINGS_KEY, parseSettings, { locale: 'id', motion: null }),
  )
  const [progress, setProgress] = useState(initial.data)
  const [settings, setSettings] = useState(initialSettings.data)
  const [storageAvailable, setStorageAvailable] = useState(
    initial.available && initialSettings.available,
  )
  const [systemMotion, setSystemMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const reducedMotion = settings.motion ?? systemMotion
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setSystemMotion(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    document.documentElement.lang = settings.locale
    document.documentElement.dataset.motion = reducedMotion ? 'reduce' : 'full'
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress))
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
      setStorageAvailable(true)
    } catch {
      setStorageAvailable(false)
    }
  }, [progress, settings, reducedMotion])
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === PROGRESS_KEY || event.key === null)
        setProgress(read(PROGRESS_KEY, parseProgress, empty).data)
      if (event.key === SETTINGS_KEY || event.key === null)
        setSettings(read(SETTINGS_KEY, parseSettings, { locale: 'id', motion: null }).data)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  const completeLesson = useCallback(
    (id: string) =>
      setProgress(p => (p.completed.includes(id) ? p : { ...p, completed: [...p.completed, id] })),
    [],
  )
  const completeChallenge = useCallback(
    (id: string) =>
      setProgress(p =>
        p.challenges.includes(id) ? p : { ...p, challenges: [...p.challenges, id] },
      ),
    [],
  )
  const visitLesson = useCallback(
    (id: string) => setProgress(p => (p.lastLesson === id ? p : { ...p, lastLesson: id })),
    [],
  )
  const resetProgress = useCallback(() => {
    setProgress(empty)
    try {
      localStorage.removeItem(PROGRESS_KEY)
      setStorageAvailable(true)
    } catch {
      setStorageAvailable(false)
    }
  }, [])
  const setLocale = useCallback((locale: Locale) => setSettings(s => ({ ...s, locale })), [])
  const toggleMotion = useCallback(
    () => setSettings(s => ({ ...s, motion: !(s.motion ?? systemMotion) })),
    [systemMotion],
  )
  const c = useCallback(
    (id: string, en: string) => (settings.locale === 'id' ? id : en),
    [settings.locale],
  )
  const text = useCallback((copy: Copy) => copy[settings.locale], [settings.locale])
  const value = useMemo(
    () => ({
      ...progress,
      locale: settings.locale,
      c,
      text,
      setLocale,
      reducedMotion,
      toggleMotion,
      storageAvailable,
      completeLesson,
      completeChallenge,
      visitLesson,
      resetProgress,
    }),
    [
      progress,
      settings.locale,
      c,
      text,
      setLocale,
      reducedMotion,
      toggleMotion,
      storageAvailable,
      completeLesson,
      completeChallenge,
      visitLesson,
      resetProgress,
    ],
  )
  return <Context.Provider value={value}>{children}</Context.Provider>
}
export function useApp() {
  const value = useContext(Context)
  if (!value) throw new Error('AppProvider is missing')
  return value
}
