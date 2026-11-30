import gsapSource from 'gsap/dist/gsap.min.js?raw'
import scrollSource from 'gsap/dist/ScrollTrigger.min.js?raw'
import pathSource from 'gsap/dist/MotionPathPlugin.min.js?raw'
import type { Locale, Scene } from '../../data/types'
import { sceneCSS, sceneMarkup } from './scene'
import { userCodeLocation } from './diagnostics'

// Runs only in an opaque-origin iframe. User code is sent after load, never interpolated into HTML.
function sandboxRuntime(locateError: typeof userCodeLocation) {
  const config = JSON.parse(document.getElementById('ran-config')!.textContent!) as {
    token: string
    locale: Locale
  }
  const gsap = (window as unknown as { gsap: typeof import('gsap').gsap }).gsap
  const ScrollTrigger = (
    window as unknown as { ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger }
  ).ScrollTrigger
  const MotionPathPlugin = (
    window as unknown as {
      MotionPathPlugin: typeof import('gsap/MotionPathPlugin').MotionPathPlugin
    }
  ).MotionPathPlugin
  gsap.registerPlugin(ScrollTrigger, MotionPathPlugin)
  let reduced = false
  let started = false
  let failed = false
  let clicks = 0
  let focused = false
  let transportPaused = false
  let manualProgress: number | null = null
  let contexts = 0
  let media = 0
  let lastStatus = ''
  let lastProgress = -1
  let lastPaused: boolean | null = null
  const records: {
    target: string
    method: string
    tween: gsap.core.Tween | gsap.core.Timeline
    vars: Record<string, string | number | boolean>
    targets: number
    scroll?: { start: string; end: string; scrub: boolean; pin: boolean; scroller: boolean }
  }[] = []
  const timelines: gsap.core.Timeline[] = []
  let top: gsap.core.Animation[] = []
  const post = (type: string, payload: Record<string, unknown> = {}) =>
    parent.postMessage({ token: config.token, type, ...payload }, '*')
  const report = () => {
    if (failed) return
    top = [...new Set([...top, ...gsap.globalTimeline.getChildren(false, true, true)])]
    const firstStart =
      timelines.length || !records.length ? 0 : Math.min(...records.map(r => r.tween.startTime()))
    const animations = records.map(r => ({
      target: r.target,
      method: r.method,
      targets: r.targets,
      vars: r.vars,
      scroll: r.scroll,
      start: Math.max(0, r.tween.startTime() - firstStart),
      duration: r.tween.duration(),
    }))
    const labels = timelines.flatMap(t =>
      Object.entries(t.labels).map(([name, time]) => ({ name, time })),
    )
    const cards = [...document.querySelectorAll<HTMLElement>('.card')]
    const status = (document.querySelector('.status')?.textContent ?? '').slice(0, 160)
    lastStatus = status
    post('report', {
      report: {
        animations,
        labels,
        clicks,
        focused,
        duration: Math.max(0, ...animations.map(a => a.start + a.duration)),
        status,
        contexts,
        media,
        timelineScale: timelines[0]?.timeScale() ?? 1,
        cleaned:
          cards.length > 0 && cards.every(card => !card.style.transform && !card.style.opacity),
      },
    })
  }
  const capture = (
    method: string,
    args: unknown[],
    tween: gsap.core.Tween | gsap.core.Timeline,
  ) => {
    if (records.length >= 150)
      throw new Error('Too many animations. Keep this experiment below 150 tweens.')
    const raw = (args[method === 'fromTo' ? 2 : 1] ?? {}) as Record<string, unknown>
    const inherited = tween.vars as Record<string, unknown>
    const vars: Record<string, string | number | boolean> = {}
    for (const key of [
      'x',
      'y',
      'xPercent',
      'yPercent',
      'rotation',
      'scale',
      'opacity',
      'autoAlpha',
      'transformOrigin',
      'ease',
      'delay',
      'repeat',
      'repeatDelay',
      'yoyo',
      'stagger',
      'paused',
      'overwrite',
      'strokeDashoffset',
    ]) {
      const value = raw[key] ?? inherited[key]
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
        vars[key] = value
      if (key === 'stagger' && value && typeof value === 'object' && 'each' in value)
        vars.stagger = Number(value.each)
      if (key === 'stagger' && value && typeof value === 'object' && 'from' in value)
        vars.staggerFrom = String(value.from)
    }
    if (method === 'fromTo') {
      const from = args[1] as Record<string, unknown>
      for (const [key, value] of Object.entries(from))
        if (typeof value === 'number' || typeof value === 'string')
          vars[`from${key[0].toUpperCase()}${key.slice(1)}`] = value
    }
    if (typeof raw.onComplete === 'function') vars.hasOnComplete = true
    if (raw.attr && typeof raw.attr === 'object')
      for (const [key, value] of Object.entries(raw.attr))
        if (typeof value === 'number' || typeof value === 'string') vars[`attr_${key}`] = value
    if (Array.isArray(raw.keyframes)) {
      vars.keyframeCount = raw.keyframes.length
      const last = raw.keyframes.at(-1) as Record<string, unknown> | undefined
      if (typeof last?.rotation === 'number') vars.keyframeEndRotation = last.rotation
    }
    if (raw.motionPath && typeof raw.motionPath === 'object') {
      const path = raw.motionPath as Record<string, unknown>
      vars.motionPath = String(path.path ?? '')
      vars.motionEnd = Number(path.end ?? 1)
      vars.motionAutoRotate = Boolean(path.autoRotate)
    }
    const nodes =
      typeof args[0] === 'string'
        ? document.querySelectorAll(args[0])
        : gsap.utils.toArray(args[0] as object | Element | string | null)
    const s = (raw.scrollTrigger ?? tween.parent?.vars.scrollTrigger) as
      Record<string, unknown> | undefined
    const scroll =
      s && typeof s === 'object'
        ? {
            start: String(s.start ?? ''),
            end: String(s.end ?? ''),
            scrub: Boolean(s.scrub),
            pin: Boolean(s.pin),
            scroller: s.scroller === '.scroll-scene',
          }
        : undefined
    records.push({
      target:
        typeof args[0] === 'string'
          ? args[0]
          : args[0] instanceof Element
            ? args[0].getAttribute('class') || args[0].tagName
            : 'element',
      method,
      tween,
      vars,
      targets: nodes.length,
      scroll,
    })
    queueMicrotask(() => {
      report()
      if (reduced) freeze()
    })
    return tween
  }
  // Instrument public creation methods to validate actual executed values rather than source text.
  const engine = gsap as unknown as Record<
    string,
    (...args: unknown[]) => gsap.core.Tween | gsap.core.Timeline
  >
  const factories = gsap as unknown as Record<string, (...args: unknown[]) => unknown>
  for (const method of ['context', 'matchMedia']) {
    const original = factories[method]
    factories[method] = function (...args: unknown[]) {
      if (method === 'context') contexts++
      else media++
      return original.apply(gsap, args)
    }
  }
  for (const method of ['to', 'from', 'fromTo', 'set']) {
    const original = engine[method]
    engine[method] = function (...args: unknown[]) {
      const tween = original.apply(gsap, args)
      capture(method, args, tween)
      return tween
    }
  }
  const originalTimeline = gsap.timeline
  gsap.timeline = function (vars?: gsap.TimelineVars) {
    const tl = originalTimeline(vars)
    timelines.push(tl)
    const target = tl as unknown as Record<string, (...args: unknown[]) => unknown>
    for (const method of ['to', 'from', 'fromTo', 'set']) {
      const original = target[method]
      target[method] = function (...args: unknown[]) {
        original.apply(tl, args)
        const child = tl.recent()
        if (child && typeof child !== 'function') capture(method, args, child)
        return tl
      }
    }
    return tl
  }
  const freeze = () => {
    top.forEach(t => t.totalProgress(1).pause())
    ScrollTrigger.getAll().forEach(t => t.disable(false))
    transportPaused = true
    manualProgress = 1
  }
  const sendError = (error: unknown) => {
    failed = true
    const detail = error as { message?: unknown; name?: unknown; stack?: unknown } | null
    post('error', {
      message: String(
        detail?.message ? `${detail.name ?? 'Error'}: ${detail.message}` : error,
      ).slice(0, 400),
      ...locateError(String(detail?.stack ?? '')),
    })
  }
  window.addEventListener('error', event => sendError(event.error ?? event.message))
  window.addEventListener('unhandledrejection', event => sendError(event.reason))
  document.addEventListener(
    'click',
    event => {
      if (!event.isTrusted || !(event.target instanceof Element)) return
      // Demo controls keep their own meaning; only the background and transport button play/pause.
      if (
        event.target.closest('.canvas-transport') ||
        !event.target.closest('button, a, input, select, textarea, [tabindex]')
      )
        post('activate')
    },
    true,
  )
  document.addEventListener(
    'click',
    event => {
      if (started && event.target instanceof Element && event.target.closest('.demo-button')) {
        clicks++
        queueMicrotask(() => {
          if (reduced) freeze()
          if (records.length) report()
        })
      }
    },
    true,
  )
  for (const event of ['pointerenter', 'focusin'])
    document.addEventListener(
      event,
      e => {
        if (started && e.target instanceof Element && e.target.matches('.box')) {
          focused = true
          queueMicrotask(() => {
            if (reduced) freeze()
            if (records.length) report()
          })
        }
      },
      true,
    )
  window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.token !== config.token) return
    const message = event.data
    if (message.type === 'run' && !started) {
      started = true
      reduced = Boolean(message.reduced)
      try {
        new Function(
          'gsap',
          'ScrollTrigger',
          'MotionPathPlugin',
          '"use strict";\n' + message.code + '\n//# sourceURL=ranmotion-user-code.js',
        )(gsap, ScrollTrigger, MotionPathPlugin)
        ScrollTrigger.refresh()
        top = gsap.globalTimeline.getChildren(false, true, true)
        if (reduced) freeze()
        report()
        setInterval(() => {
          if ((document.querySelector('.status')?.textContent ?? '').slice(0, 160) !== lastStatus)
            report()
          const trigger = ScrollTrigger.getAll()[0]
          const animation = timelines[0] ?? top.find(t => t.duration() > 0)
          const progress =
            manualProgress ??
            (trigger ? trigger.progress : animation ? animation.totalProgress() : 0)
          const boundedProgress = Math.max(0, Math.min(1, progress))
          const paused = trigger ? transportPaused : top.every(t => t.paused() || !t.isActive())
          if (
            lastProgress < 0 ||
            Math.abs(boundedProgress - lastProgress) >= 0.005 ||
            paused !== lastPaused
          ) {
            post('state', { progress: boundedProgress, paused })
            lastProgress = boundedProgress
            lastPaused = paused
          }
          const transport = document.querySelector('.canvas-transport')
          if (transport) {
            const label = reduced
              ? config.locale === 'id'
                ? 'Lihat hasil'
                : 'Show result'
              : paused
                ? boundedProgress >= 0.999
                  ? config.locale === 'id'
                    ? 'Ulangi'
                    : 'Replay'
                  : config.locale === 'id'
                    ? 'Putar'
                    : 'Play'
                : config.locale === 'id'
                  ? 'Jeda'
                  : 'Pause'
            if (transport.textContent !== label) transport.textContent = label
          }
        }, 90)
      } catch (error) {
        sendError(error)
      }
    }
    if (message.type === 'pause') {
      top.forEach(t => t.pause())
      ScrollTrigger.getAll().forEach(t => t.disable(false))
      transportPaused = true
    }
    if (message.type === 'resume' && !reduced) {
      const triggers = ScrollTrigger.getAll()
      triggers.forEach(t => t.enable(false, false))
      top
        .filter(animation => !triggers.some(trigger => trigger.animation === animation))
        .forEach(animation => animation.resume())
      transportPaused = false
      manualProgress = null
    }
    if (message.type === 'replay') {
      if (reduced) freeze()
      else {
        manualProgress = null
        transportPaused = false
        top.forEach(t => t.restart(true))
      }
    }
    if (message.type === 'seek') {
      const value = Math.max(0, Math.min(1, Number(message.value) || 0))
      top.forEach(t => t.totalProgress(value).pause())
      manualProgress = value
      transportPaused = true
    }
    if (message.type === 'scroll') {
      const scroller = document.querySelector('.scroll-scene') as HTMLElement | null
      const trigger = ScrollTrigger.getAll()[0]
      if (scroller && trigger) {
        const value = Math.max(0, Math.min(1, Number(message.value) || 0))
        trigger.enable(false, false)
        scroller.scrollTop = trigger.start + (trigger.end - trigger.start) * value
        ScrollTrigger.update()
        if (reduced || transportPaused) {
          trigger.animation?.progress(value).pause()
          trigger.disable(false)
          manualProgress = value
        } else manualProgress = null
      }
    }
  })
}
const safeScript = (code: string) => code.replace(/<\/script/gi, '<\\/script')
export function previewDocument(scene: Scene, locale: Locale, token: string, comparison: boolean) {
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${sceneCSS}.canvas-transport{position:fixed;z-index:5;right:12px;top:10px;min-width:60px;min-height:36px;border:1px solid #3a5944;background:#071411;color:#a5ed08;padding:7px 10px;font:11px system-ui,sans-serif;border-radius:3px}</style></head><body>${sceneMarkup(scene, locale, comparison)}<button class="canvas-transport" type="button">${locale === 'id' ? 'Jalankan' : 'Run'}</button><script id="ran-config" type="application/json">${JSON.stringify({ token, locale })}</script><script>${safeScript(gsapSource)}</script><script>${safeScript(scrollSource)}</script><script>${safeScript(pathSource)}</script><script>(${sandboxRuntime.toString()})(${userCodeLocation.toString()});</script></body></html>`
}
