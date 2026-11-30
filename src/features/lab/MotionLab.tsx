import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { Check, Copy, Pause, Play, RotateCcw, Square, Terminal } from 'lucide-react'
import { useApp } from '../../app/AppProvider'
import { SectionLoadingSkeleton } from '../../components/LoadingSkeleton'
import SelectField from '../../components/SelectField'
import type { PracticeLesson } from '../../data/types'
import { readConstant, replaceConstant } from '../../data/examples'
import ChallengePanel from './ChallengePanel'
import type { ChallengeFeedback } from './ChallengePanel'
import PreviewFrame from './PreviewFrame'
import type { PreviewControls } from './PreviewFrame'
import { checkChallenge } from './model'
import type { LabReport } from './model'
import { sceneCSS, sceneMarkup } from './scene'
import { explainRuntimeError, validateCode } from './diagnostics'
import type { LabDiagnostic } from './diagnostics'
import './lab.css'
const CodeEditor = lazy(() => import('./CodeEditor'))

function readDraft(key: string, initial: string) {
  try {
    const value = localStorage.getItem(key)
    if (!value) return initial
    const parsed: unknown = JSON.parse(value)
    return typeof parsed === 'string' && parsed.length <= 12000 ? parsed : initial
  } catch {
    return initial
  }
}

function saveDraft(key: string, code: string) {
  try {
    localStorage.setItem(key, JSON.stringify(code))
    return true
  } catch {
    return false
  }
}

export default function MotionLab({
  lesson,
  mode = 'lesson',
  namespace = 'lesson',
  passAction,
}: {
  lesson: PracticeLesson
  /** lesson: challenge closes the lesson; challenge: standalone page; playground: no challenge. */
  mode?: 'lesson' | 'challenge' | 'playground'
  namespace?: string
  passAction?: ReactNode
}) {
  const { c, text, locale, reducedMotion, completeChallenge } = useApp()
  const draftKey = `ranmotion.draft.${lesson.id}.v1`
  const comparisonKey = `${draftKey}.before-variation`
  const [code, setCode] = useState(() => readDraft(draftKey, lesson.code))
  const latestDraft = useRef({ key: draftKey, code })
  const scheduledDraft = useRef({ key: draftKey, code })
  latestDraft.current = { key: draftKey, code }
  const [comparisonCode, setComparisonCode] = useState<string | null>(
    () => readDraft(comparisonKey, '') || null,
  )
  const [tab, setTab] = useState('js')
  const [submitted, setSubmitted] = useState<string | null>(null)
  const [runId, setRunId] = useState(0)
  const generation = useRef(0)
  const [error, setError] = useState<LabDiagnostic | null>(null)
  const [focusRequest, setFocusRequest] = useState<{ key: number; line?: number }>()
  const editorPane = useRef<HTMLElement>(null)
  const executedCode = useRef<string | null>(null)
  const latestCode = useRef(code)
  latestCode.current = code
  const [report, setReport] = useState<LabReport | null>(null)
  const [progress, setProgress] = useState(0)
  const [paused, setPaused] = useState(true)
  const [loading, setLoading] = useState(false)
  const [draftSaved, setDraftSaved] = useState(true)
  const [copyStatus, setCopyStatus] = useState('')
  const [hints, setHints] = useState(0)
  const [feedback, setFeedback] = useState<ChallengeFeedback>(null)
  const preview = useRef<PreviewControls>(null)
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearRunTimeout = useCallback(() => {
    if (timeout.current) {
      clearTimeout(timeout.current)
      timeout.current = null
    }
  }, [])
  useEffect(() => {
    const changed = scheduledDraft.current.key !== draftKey || scheduledDraft.current.code !== code
    scheduledDraft.current = { key: draftKey, code }
    if (changed) setDraftSaved(false)
    const timer = window.setTimeout(() => setDraftSaved(saveDraft(draftKey, code)), 350)
    return () => window.clearTimeout(timer)
  }, [code, draftKey])
  useEffect(
    () => () => {
      saveDraft(latestDraft.current.key, latestDraft.current.code)
    },
    [],
  )
  useEffect(() => () => clearRunTimeout(), [clearRunTimeout])
  useEffect(() => {
    if (mode === 'lesson' && location.hash === '#challenge') {
      const id = requestAnimationFrame(() => document.getElementById('challenge')?.scrollIntoView())
      return () => cancelAnimationFrame(id)
    }
  }, [mode])
  useEffect(() => {
    if (copyStatus) {
      const timer = setTimeout(() => setCopyStatus(''), 2000)
      return () => clearTimeout(timer)
    }
  }, [copyStatus])
  const changeCode = (next: string) => {
    setCode(next)
    setError(null)
    setFeedback(null)
  }
  const focusEditor = (line?: number) => {
    setTab('js')
    setFocusRequest(previous => ({ key: (previous?.key ?? 0) + 1, line }))
    editorPane.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }
  const showError = (problem: LabDiagnostic) => {
    setError(problem)
    focusEditor(problem.line ?? latestCode.current.split('\n').length)
  }
  const loadPreset = (next: string) => {
    if (code !== lesson.code && code !== lesson.activity?.variation.code) {
      setComparisonCode(code)
      try {
        localStorage.setItem(comparisonKey, JSON.stringify(code))
      } catch {
        /* The in-memory backup remains available. */
      }
    }
    changeCode(next)
    focusEditor()
  }
  const restoreComparison = () => {
    if (!comparisonCode) return
    changeCode(comparisonCode)
    focusEditor()
    setComparisonCode(null)
    try {
      localStorage.removeItem(comparisonKey)
    } catch {
      /* Restoring the in-memory backup still works. */
    }
  }
  const run = async () => {
    clearRunTimeout()
    const currentGeneration = ++generation.current
    executedCode.current = code
    setLoading(true)
    setReport(null)
    setError(null)
    setPaused(true)
    let problem: LabDiagnostic | null
    try {
      problem = await validateCode(code, locale === 'en')
    } catch {
      problem = {
        message: c(
          'Pemeriksaan kode belum tersedia. Muat ulang halaman untuk mencoba lagi.',
          'Code validation is unavailable. Reload this page to try again.',
        ),
      }
    }
    if (currentGeneration !== generation.current) return
    if (latestCode.current !== executedCode.current) {
      setLoading(false)
      return
    }
    setFeedback(null)
    if (problem) {
      preview.current?.send('pause')
      setPaused(true)
      showError(problem)
      setLoading(false)
      return
    }
    setError(null)
    setReport(null)
    setProgress(0)
    setLoading(true)
    setPaused(reducedMotion)
    setSubmitted(code)
    setRunId(currentGeneration)
    timeout.current = setTimeout(() => {
      setLoading(false)
      if (latestCode.current !== executedCode.current) return
      showError({
        message: c(
          'Preview belum merespons. Coba Reset, lalu jalankan contoh yang lebih sederhana.',
          'The preview has not responded. Try Reset, then run a simpler example.',
        ),
      })
    }, 6500)
  }
  const activatePreview = () => {
    if (loading) return
    if (submitted !== code || !report || error) {
      void run()
      return
    }
    if (reducedMotion) {
      preview.current?.send('replay')
      return
    }
    const resume = paused
    const restart = resume && progress >= 0.999
    preview.current?.send(restart ? 'replay' : resume ? 'resume' : 'pause')
    setPaused(!resume)
    if (restart) setProgress(0)
  }
  const reset = () => {
    clearRunTimeout()
    setCode(lesson.code)
    setSubmitted(null)
    setRunId(++generation.current)
    setReport(null)
    setError(null)
    setProgress(0)
    setPaused(true)
    setLoading(false)
    setFeedback(null)
    setHints(0)
  }
  const receiveReport = (next: LabReport) => {
    clearRunTimeout()
    setLoading(false)
    if (executedCode.current !== code) {
      setReport(next)
      return
    }
    if (
      !next.animations.length &&
      !['interaction', 'cards-action', 'project'].includes(lesson.scene)
    ) {
      showError({
        message: c(
          'Belum ada tween yang dibuat. Coba gsap.to() dengan target dari tab HTML.',
          'No tweens were created. Try gsap.to() with a target from the HTML tab.',
        ),
      })
      return
    }
    if (next.animations.length && next.animations.every(a => a.targets === 0)) {
      const target = next.animations[0].target
      const position = code.split('\n').findIndex(line => line.includes(target))
      showError({
        message: c(
          'Target animasi tidak ditemukan. Cocokkan selector dengan class di tab HTML.',
          'No animation targets were found. Match your selector to a class in the HTML tab.',
        ),
        line: position < 0 ? undefined : position + 1,
      })
      return
    }
    setReport(next)
  }
  const receiveError = (problem: LabDiagnostic) => {
    clearRunTimeout()
    setLoading(false)
    if (executedCode.current === code) showError(explainRuntimeError(problem, locale === 'en'))
    setReport(null)
    setPaused(true)
  }
  const check = () => {
    if (!report || submitted !== code || error) {
      setFeedback('run')
      return
    }
    if (checkChallenge(lesson.challenge.rule, report)) {
      setFeedback('pass')
      completeChallenge(lesson.id)
    } else setFeedback('retry')
  }
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(
        tab === 'js'
          ? code
          : tab === 'html'
            ? sceneMarkup(lesson.scene, locale, lesson.id === 'easing')
            : sceneCSS,
      )
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
  }
  const scrollScene = lesson.scene === 'scroll' || lesson.scene === 'project'
  const duration = readConstant(code, 'duration')
  const distance = readConstant(code, 'distance')
  const ease = readConstant(code, 'ease')
  const controlEnabled = Boolean(report && !error && !loading)
  const tracks = report?.animations.filter(a => a.duration > 0).slice(0, 6) ?? []
  const maxTime = Math.max(0.01, report?.duration ?? 1)
  const supportedEases = [
    'none',
    'power1.in',
    'power2.in',
    'power2.out',
    'power2.inOut',
    'back.out(1.7)',
    'bounce.out',
    'elastic.out(1, 0.3)',
  ]
  const handleTabKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const order = ['js', 'html', 'css']
    const index = order.indexOf(tab)
    const next =
      event.key === 'ArrowRight'
        ? order[(index + 1) % 3]
        : event.key === 'ArrowLeft'
          ? order[(index + 2) % 3]
          : event.key === 'Home'
            ? 'js'
            : event.key === 'End'
              ? 'css'
              : null
    if (next) {
      event.preventDefault()
      setTab(next)
      document.getElementById(`tab-${namespace}-${next}`)?.focus()
    }
  }
  const challengePanel =
    mode === 'playground' ? null : (
      <ChallengePanel
        lesson={lesson}
        mode={mode}
        hints={hints}
        feedback={feedback}
        onCheck={check}
        onRevealHint={() => setHints(n => Math.min(n + 1, lesson.challenge.hints.length))}
        onUseSolution={() => {
          changeCode(lesson.solution)
          focusEditor()
        }}
        passAction={passAction}
      />
    )
  return (
    <>
      {mode === 'challenge' && challengePanel}
      <div className="motion-lab" id="experiment">
        <div className="lab-heading">
          <span>
            <Terminal size={15} />
            {mode === 'challenge'
              ? c('LEMBAR KERJA TANTANGAN', 'CHALLENGE WORKSPACE')
              : c('RUANG EKSPERIMEN', 'YOUR MOTION LAB')}
          </span>
          <span className="lab-draft-status">
            {draftSaved
              ? c('Draf tersimpan lokal', 'Draft saved locally')
              : c('Draf hanya untuk sesi ini', 'Draft for this session only')}
          </span>
        </div>
        {lesson.activity && mode !== 'challenge' && (
          <div className="lab-variations">
            <div>
              <strong>
                {c('Coba sudut pandang lain: ', 'Try another angle: ')}
                {text(lesson.activity.variation.title)}
              </strong>
              <p>
                {text(lesson.activity.variation.observation)}{' '}
                {c(
                  'Pilihan versi mengganti isi editor. Kode suntinganmu bisa dipulihkan. Tekan Jalankan kode untuk melihat hasil.',
                  'Choosing a version replaces the editor contents. Your edits can be restored. Press Run code to see the result.',
                )}
              </p>
            </div>
            <div className="lab-variation-actions">
              <button
                type="button"
                aria-pressed={code === lesson.code}
                onClick={() => loadPreset(lesson.code)}
              >
                {c('Contoh awal', 'Starting example')}
              </button>
              <button
                type="button"
                aria-pressed={code === lesson.activity.variation.code}
                onClick={() => loadPreset(lesson.activity!.variation.code)}
              >
                {c('Coba variasi', 'Try variation')}
              </button>
              {comparisonCode && comparisonCode !== code && (
                <button type="button" onClick={restoreComparison}>
                  {c('Kembali ke kode saya', 'Restore my code')}
                </button>
              )}
            </div>
          </div>
        )}
        <div className="lab-workspace">
          <section
            className="editor-pane"
            ref={editorPane}
            aria-label={c('Panel kode', 'Code panel')}
          >
            <div className="code-tabs">
              <div
                className="tab-buttons"
                role="tablist"
                aria-label={c('Berkas contoh', 'Example files')}
                onKeyDown={handleTabKey}
              >
                {[
                  ['js', 'JavaScript'],
                  ['html', 'HTML'],
                  ['css', 'CSS'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    id={`tab-${namespace}-${id}`}
                    role="tab"
                    tabIndex={tab === id ? 0 : -1}
                    aria-selected={tab === id}
                    aria-controls={`panel-${namespace}`}
                    className={tab === id ? 'active' : ''}
                    onClick={() => setTab(id)}
                  >
                    {label}
                    {id === 'js' && <span className="editable-dot" />}
                  </button>
                ))}
              </div>
              <button
                className="icon-button editor-run"
                onClick={run}
                disabled={loading}
                aria-label={c('Jalankan kode dari editor', 'Run code from editor')}
                title={c('Jalankan kode (Ctrl / ⌘ + Enter)', 'Run code (Ctrl / ⌘ + Enter)')}
              >
                <Play size={15} />
              </button>
              <button
                className="icon-button copy-button"
                onClick={copyCode}
                aria-label={c('Salin kode', 'Copy code')}
              >
                {copyStatus === 'copied' ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
            <div
              className="editor-content"
              id={`panel-${namespace}`}
              role="tabpanel"
              aria-labelledby={`tab-${namespace}-${tab}`}
            >
              <div hidden={tab !== 'js'} className="editor-js">
                <Suspense
                  fallback={
                    <SectionLoadingSkeleton
                      variant="editor"
                      label={c('Memuat editor', 'Loading the editor')}
                    />
                  }
                >
                  <CodeEditor
                    value={code}
                    onChange={changeCode}
                    onRun={run}
                    label={c('Editor JavaScript', 'JavaScript editor')}
                    problem={error}
                    problemLabel={
                      error
                        ? `${error.line ? `${c('Baris', 'Line')} ${error.line} · ` : ''}${error.message}`
                        : ''
                    }
                    focusRequest={focusRequest}
                  />
                </Suspense>
              </div>
              {tab !== 'js' && (
                <pre
                  className="readonly-code"
                  tabIndex={0}
                  role="region"
                  aria-label={c(
                    `${tab.toUpperCase()} preview, hanya baca`,
                    `${tab.toUpperCase()} preview, read only`,
                  )}
                >
                  <code>
                    {tab === 'html'
                      ? sceneMarkup(lesson.scene, locale, lesson.id === 'easing')
                      : sceneCSS}
                  </code>
                </pre>
              )}
            </div>
            <div className="editor-footnote">
              {error ? (
                <button
                  className="editor-problem-link"
                  onClick={() => focusEditor(error.line ?? code.split('\n').length)}
                >
                  !{' '}
                  {error.line
                    ? `${c('Periksa baris', 'Check line')} ${error.line}`
                    : c('Periksa pesan di kode', 'Check the message in your code')}
                </button>
              ) : (
                <span>
                  {tab === 'js'
                    ? c('Dapat diedit', 'Editable')
                    : c('Struktur preview · hanya baca', 'Preview structure · read only')}
                </span>
              )}
              <kbd>Ctrl / ⌘ + Enter</kbd>
            </div>
          </section>
          <section className="preview-pane" aria-label={c('Panel preview', 'Preview panel')}>
            <div className="preview-toolbar">
              <span className="eyebrow">
                <span className="status-dot" />
                LIVE PREVIEW
              </span>
              <span>{lesson.scene.toUpperCase()}</span>
            </div>
            <div className="preview-frame">
              <PreviewFrame
                key={`${runId}-${locale}-${reducedMotion}`}
                ref={preview}
                scene={lesson.scene}
                locale={locale}
                reduced={reducedMotion}
                code={submitted}
                comparison={lesson.id === 'easing'}
                onReport={value => {
                  if (runId === generation.current) receiveReport(value)
                }}
                onError={problem => {
                  if (runId === generation.current) receiveError(problem)
                }}
                onState={(value, isPaused) => {
                  if (runId === generation.current) {
                    setProgress(value)
                    setPaused(isPaused)
                  }
                }}
                onActivate={activatePreview}
              />
              {loading && (
                <div className="preview-loading" role="status">
                  {c('Menyiapkan animasi…', 'Preparing the animation…')}
                </div>
              )}
            </div>
            <div className="playback-controls">
              <button
                className="icon-button"
                disabled={!controlEnabled || reducedMotion}
                onClick={() => {
                  preview.current?.send(paused ? 'resume' : 'pause')
                  setPaused(!paused)
                }}
                aria-label={
                  paused
                    ? c('Lanjutkan animasi', 'Resume animation')
                    : c('Jeda animasi', 'Pause animation')
                }
              >
                {paused ? <Play size={14} /> : <Pause size={14} />}
              </button>
              <label className="scrubber">
                <span className="sr-only">
                  {scrollScene
                    ? c('Progres scroll', 'Scroll progress')
                    : c('Progres animasi', 'Animation progress')}
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={Math.round(progress * 100)}
                  disabled={!controlEnabled}
                  onInput={e => {
                    const value = Number(e.currentTarget.value) / 100
                    preview.current?.send(scrollScene ? 'scroll' : 'seek', value)
                    setProgress(value)
                    if (!scrollScene) setPaused(true)
                  }}
                />
              </label>
              <output aria-live="off">
                {String(Math.round(progress * 100)).padStart(2, '0')}%
              </output>
              <button
                className="icon-button"
                disabled={!controlEnabled}
                onClick={() => {
                  if (scrollScene) preview.current?.send('scroll', 0)
                  else preview.current?.send('replay')
                }}
                aria-label={c('Ulangi animasi', 'Replay animation')}
              >
                <RotateCcw size={14} />
              </button>
            </div>
            <p className="preview-help">
              {scrollScene
                ? c(
                    'Klik preview untuk menjalankan atau menjeda. Gulir atau geser slider untuk menjelajahi animasinya.',
                    'Click the preview to run or pause. Scroll or use the slider to explore the motion.',
                  )
                : lesson.scene === 'interaction'
                  ? c(
                      'Klik preview untuk menjalankan atau menjeda animasi dan mencoba interaksi.',
                      'Click the preview to run or pause the motion and try its interactions.',
                    )
                  : reducedMotion
                    ? c(
                        'Klik preview untuk menjalankan kode. Animasi dikurangi; gunakan slider untuk melihat tiap keadaan.',
                        'Click the preview to run the code. Motion is reduced; use the slider to inspect each state.',
                      )
                    : c(
                        'Klik atau sentuh area preview untuk menjalankan atau menjeda animasi.',
                        'Click or touch the preview area to run or pause the animation.',
                      )}
            </p>
          </section>
        </div>
        <div className="experiment-controls">
          <label hidden={duration === undefined}>
            {c('Durasi', 'Duration')}
            <input
              type="range"
              min="0.3"
              max="3"
              step="0.1"
              value={Number(duration) || 1.2}
              disabled={duration === undefined}
              onChange={e => changeCode(replaceConstant(code, 'duration', Number(e.target.value)))}
            />
            <output>{duration ?? '-'}s</output>
          </label>
          <label hidden={distance === undefined}>
            {c('Jarak', 'Distance')}
            <input
              type="range"
              min="40"
              max="280"
              step="10"
              value={Number(distance) || 180}
              disabled={distance === undefined}
              onChange={e => changeCode(replaceConstant(code, 'distance', Number(e.target.value)))}
            />
            <output>{distance ?? '-'}px</output>
          </label>
          <label className="ease-control" hidden={ease === undefined}>
            Easing
            <SelectField
              label="Easing"
              size="sm"
              value={ease ?? ''}
              disabled={ease === undefined}
              onValueChange={value => changeCode(replaceConstant(code, 'ease', value))}
              options={(ease && !supportedEases.includes(ease)
                ? [ease, ...supportedEases]
                : supportedEases
              ).map(value => ({ value, label: value }))}
            />
          </label>
        </div>
        {lesson.scene === 'scroll' && (
          <div className="scroll-mode-controls">
            <span>{c('Mode scroll', 'Scroll mode')}</span>
            <button
              className={readConstant(code, 'scrub') === 'false' ? 'active' : ''}
              disabled={readConstant(code, 'scrub') === undefined}
              onClick={() => changeCode(replaceConstant(code, 'scrub', false))}
              aria-pressed={readConstant(code, 'scrub') === 'false'}
            >
              Trigger
            </button>
            <button
              className={readConstant(code, 'scrub') === 'true' ? 'active' : ''}
              disabled={readConstant(code, 'scrub') === undefined}
              onClick={() => changeCode(replaceConstant(code, 'scrub', true))}
              aria-pressed={readConstant(code, 'scrub') === 'true'}
            >
              Scrub
            </button>
            <label>
              <input
                type="checkbox"
                checked={readConstant(code, 'pin') === 'true'}
                disabled={readConstant(code, 'pin') === undefined}
                onChange={e => changeCode(replaceConstant(code, 'pin', e.target.checked))}
              />
              Pin
            </label>
            <small>{c('Terapkan dengan Jalankan', 'Apply with Run')}</small>
          </div>
        )}
        <div className="lab-actionbar">
          <div className="button-row">
            <button className="button primary small" onClick={run} disabled={loading}>
              <Play size={13} />
              {loading ? c('Menjalankan…', 'Running…') : c('Jalankan kode', 'Run code')}
            </button>
            <button className="button ghost small" onClick={reset}>
              <RotateCcw size={13} />
              {c('Reset contoh', 'Reset example')}
            </button>
            {controlEnabled && (
              <button
                className="button ghost small"
                onClick={() => {
                  preview.current?.send('pause')
                  setPaused(true)
                }}
              >
                <Square size={11} />
                {c('Berhenti', 'Stop')}
              </button>
            )}
          </div>
          <span className="run-status" role="status">
            {copyStatus === 'copied'
              ? c('Kode disalin', 'Code copied')
              : copyStatus === 'failed'
                ? c(
                    'Salin tidak tersedia. Pilih teks secara manual.',
                    'Copy unavailable. Select the text manually.',
                  )
                : loading
                  ? c('Menjalankan kode…', 'Running code…')
                  : submitted && submitted !== code
                    ? c('Kode berubah · jalankan lagi', 'Code changed · run again')
                    : error
                      ? c('Periksa pesan di editor', 'Check the message in the editor')
                      : report && !error
                        ? c('Kode berhasil dijalankan', 'Code ran successfully')
                        : c('Siap bereksperimen', 'Ready to experiment')}
          </span>
        </div>
      </div>
      {(lesson.scene === 'timeline' ||
        ['stagger', 'stagger-order', 'keyframes', 'scroll-timeline'].includes(lesson.id)) && (
        <section
          className="timeline-visualizer"
          aria-label={c('Visualisasi timeline', 'Timeline visualization')}
        >
          <div className="timeline-heading">
            <span className="eyebrow">TIMELINE INSPECTOR</span>
            <span>
              {report
                ? `${maxTime.toFixed(2)}s · ${report.timelineScale}×`
                : c('Jalankan untuk melihat urutan', 'Run to see the sequence')}
            </span>
          </div>
          {tracks.length ? (
            <div className="timeline-tracks">
              <div
                className="timeline-playhead"
                style={{ left: `calc(90px + (100% - 100px) * ${progress})` }}
              />
              {tracks.map((a, i) => (
                <div className="timeline-row" key={i}>
                  <span>{a.target}</span>
                  <div>
                    <div
                      className={`timeline-bar tone-${i % 3}`}
                      style={{
                        left: `${(a.start / maxTime) * 100}%`,
                        width: `${Math.max(2, (a.duration / maxTime) * 100)}%`,
                      }}
                    >
                      {a.duration.toFixed(1)}s
                    </div>
                  </div>
                </div>
              ))}
              <div className="timeline-labels">
                {report?.labels.map((label, i) => (
                  <span key={i} style={{ left: `${(label.time / maxTime) * 100}%` }}>
                    ⚑ {label.name}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="quiet-note">
              {c(
                'Track menampilkan waktu mulai dan durasi tween dari kode yang benar-benar kamu jalankan.',
                'Tracks show the start time and duration of tweens your code actually created.',
              )}
            </p>
          )}
          <p className="quiet-note">
            {c(
              'Ubah progres preview untuk melihat posisi playhead. Track yang bertumpuk berarti tween berlangsung bersamaan.',
              'Scrub preview progress to inspect the playhead position. Overlapping tracks mean tweens run together.',
            )}
          </p>
        </section>
      )}
      <p className="lab-limit-note">
        {c(
          'GSAP, ScrollTrigger, dan MotionPathPlugin sudah tersedia. Editor latihan mendukung tween, timeline, dan event; import serta loop tidak didukung. Kontrol hanya mengubah konstanta yang masih ada di kodemu.',
          'GSAP, ScrollTrigger, and MotionPathPlugin are ready to use. The exercise editor supports tweens, timelines, and events; imports and loops are not supported. Controls only edit constants that still exist in your code.',
        )}
      </p>
      {mode === 'lesson' && challengePanel}
    </>
  )
}
