// DOM side of a 3D exhibit: poster first, canvas leased lazily. Must not import three.js.
import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { asset } from '../router'
import { detect } from './tier'
import { FILL, LIGHT, type Controls, type ExhibitState, type StageModel } from './meta'
import type { Light, Model } from '../content/treatments'

const Live = lazy(() => import('./Live'))

/* ---- canvas lease: one live canvas on phones and tablets, up to three on desktop ---- */
type Entry = { el: HTMLElement; set: (on: boolean, visible: boolean) => void }
const entries = new Set<Entry>()
let frame = 0, armed = false, started = false

function schedule() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    if (!armed) return
    const narrow = innerWidth < 1024
    const dialog = document.querySelector('dialog[open]')
    const menu = document.documentElement.dataset.menu === 'open'
    const list = [...entries].map((e) => {
      const r = e.el.getBoundingClientRect()
      const margin = narrow ? -40 : innerHeight * 0.3
      const area = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * r.width
      const near = r.width > 0 && r.height > 0 && r.bottom > -margin && r.top < innerHeight + margin && !menu && (!dialog || dialog.contains(e.el))
      return { e, near, area, score: area * 1000 - Math.abs(r.top + r.height / 2 - innerHeight / 2) }
    })
    const winners = new Set(list.filter((x) => x.near).sort((a, b) => b.score - a.score).slice(0, narrow ? 1 : 3).map((x) => x.e))
    list.forEach((x) => x.e.set(winners.has(x.e), x.area > 0))
  })
}

/** 3D waits for the page to load; touch devices also wait for a first gesture (or 4s). */
function arm() {
  if (started) return
  started = true
  const events = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll']
  const go = () => { if (armed) return; armed = true; events.forEach((n) => removeEventListener(n, go)); schedule() }
  const wait = () => {
    if (matchMedia('(pointer: coarse), (max-width: 1023px)').matches) {
      events.forEach((n) => addEventListener(n, go, { passive: true }))
      setTimeout(go, 4000)
    } else setTimeout(go, 250)
  }
  if (document.readyState === 'complete') wait()
  else addEventListener('load', wait, { once: true })
  addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', schedule)
  addEventListener('click', () => setTimeout(schedule, 60))
  addEventListener('stage:check', schedule)
}

class Boundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: unknown) { console.warn('3D unavailable, showing the still render.', e); this.props.onError() }
  render() { return this.state.failed ? null : this.props.children }
}

export type StageProps = {
  model: StageModel
  label: string
  state?: RefObject<ExhibitState>
  controlsRef?: RefObject<Controls>
  light?: Light
  fill?: number
  drag?: boolean
  priority?: boolean
  /** still image for composite scenes */
  still?: Model
  className?: string
}

export default function Stage({ model, label, state, controlsRef, light, fill, drag, priority, still, className = '' }: StageProps) {
  const poster: Model = model === 'morph' ? still ?? 'monogram' : model
  const ref = useRef<HTMLDivElement>(null)
  const ownControls = useRef<Controls>({ yaw: 0, pitch: 0, dragging: false })
  const ownState = useRef<ExhibitState>({})
  const controls = controlsRef ?? ownControls
  const [on, setOn] = useState(false)
  const [visible, setVisible] = useState(false)
  const [rendered, setRendered] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [none, setNone] = useState(false)
  const ready = on && rendered === model && !failed
  const f = fill ?? FILL[poster]

  useEffect(() => {
    if (detect() === 'none') { setNone(true); return }
    const entry: Entry = { el: ref.current!, set: (o, v) => { setOn(o); setVisible(v); if (!o) setRendered(null) } }
    entries.add(entry)
    arm()
    schedule()
    const later = setTimeout(schedule, 500)
    return () => { clearTimeout(later); entries.delete(entry); schedule() }
  }, [])

  useEffect(() => {
    if (!drag || !ref.current) return
    const el = ref.current
    let x = 0, y = 0, down = false
    const start = (e: PointerEvent) => { if ((e.target as HTMLElement).closest('button,a,input')) return; down = true; x = e.clientX; y = e.clientY; controls.current.dragging = true }
    const move = (e: PointerEvent) => {
      if (!down) return
      controls.current.yaw += (e.clientX - x) * 0.01
      if (e.pointerType === 'mouse') controls.current.pitch = Math.max(-0.7, Math.min(0.9, controls.current.pitch + (e.clientY - y) * 0.006))
      x = e.clientX; y = e.clientY
    }
    const up = () => { down = false; controls.current.dragging = false }
    el.addEventListener('pointerdown', start)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    return () => { el.removeEventListener('pointerdown', start); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [drag, controls])

  return (
    <div ref={ref} className={`stage ${drag ? 'stage-drag' : ''} ${className}`} data-model={model} data-ready={ready}>
      <img className="stage-poster" src={asset(`posters/${poster}.webp`)} srcSet={`${asset(`posters/sm/${poster}.webp`)} 600w, ${asset(`posters/${poster}.webp`)} ${poster === 'chair' ? 1400 : 1200}w`} sizes="(max-width: 899px) 70vw, 45vw" alt={label} width={poster === 'chair' ? 1400 : 1200} height={1200}
        style={{ opacity: ready ? 0 : 1, scale: String(f / FILL[poster]) }} fetchPriority={priority ? 'high' : 'auto'} loading={priority ? 'eager' : 'lazy'} draggable={false} />
      {on && !failed && !none && (
        <Boundary onError={() => setFailed(true)}>
          <div className="stage-canvas" style={{ opacity: ready ? 1 : 0 }} aria-hidden="true">
            <Suspense fallback={null}>
              <Live model={model} visible={visible || !ready} light={light ?? LIGHT[poster]} fill={fill ?? FILL[model === 'morph' ? 'monogram' : model]} state={state ?? ownState} controls={controls}
                onReady={() => setRendered(model)} onLost={() => setRendered(null)} />
            </Suspense>
          </div>
        </Boundary>
      )}
      {drag && on && !failed && (
        <div className="stage-tools">
          <button type="button" aria-label="Rotate model left" onClick={() => (controls.current.yaw -= 0.5)}>←</button>
          <button type="button" onClick={() => { controls.current.yaw = 0; controls.current.pitch = 0 }}>Reset view</button>
          <button type="button" aria-label="Rotate model right" onClick={() => (controls.current.yaw += 0.5)}>→</button>
        </div>
      )}
    </div>
  )
}
