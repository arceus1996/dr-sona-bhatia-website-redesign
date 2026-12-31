import { useEffect, useState, type RefObject } from 'react'

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const pointer = { x: 0, y: 0 }
let lenis: import('lenis').default | null = null

/** GSAP ships in its own chunk so first paint never waits for it. */
export const loadGsap = () => import('./gsap')

export function initMotion() {
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    pointer.x = (e.clientX / innerWidth) * 2 - 1
    pointer.y = (e.clientY / innerHeight) * 2 - 1
  }
  addEventListener('pointermove', onMove, { passive: true })
  let dispose = () => {}
  let dead = false
  if (!reducedMotion() && matchMedia('(pointer: fine) and (min-width: 1024px)').matches) {
    Promise.all([loadGsap(), import('lenis')]).then(([{ gsap, ScrollTrigger }, { default: Lenis }]) => {
      if (dead) return
      const l = new Lenis({ lerp: 0.14 })
      lenis = l
      l.on('scroll', ScrollTrigger.update)
      const tick = (t: number) => l.raf(t * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
      const ro = new ResizeObserver(() => { l.resize(); ScrollTrigger.refresh() })
      ro.observe(document.body)
      dispose = () => { ro.disconnect(); gsap.ticker.remove(tick); l.destroy(); lenis = null }
    })
  }
  return () => { dead = true; removeEventListener('pointermove', onMove); dispose() }
}

export function scrollToY(y: number, immediate = false) {
  if (lenis) { if (immediate) lenis.resize(); lenis.scrollTo(y, { immediate, force: true }) }
  else window.scrollTo({ top: y, behavior: immediate || reducedMotion() ? 'instant' : 'smooth' })
}

export function lockScroll(lock: boolean) {
  document.documentElement.style.overflow = lock ? 'hidden' : ''
  if (lock) lenis?.stop()
  else lenis?.start()
}

/** false on the server and on the hydration render, then the real value. */
export function useMedia(query: string) {
  const [match, setMatch] = useState(false)
  useEffect(() => {
    const m = matchMedia(query)
    const f = () => setMatch(m.matches)
    f()
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [query])
  return match
}

/** Scroll-scrubbed choreography is for tall, wide screens without a reduced-motion preference. */
export const usePinned = () => useMedia('(min-width: 1024px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)')

export function useScrub(ref: RefObject<HTMLElement | null>, onProgress: (p: number) => void, enabled: boolean, start = 'top top', end = 'bottom bottom') {
  useEffect(() => {
    if (!enabled) return
    let kill: (() => void) | undefined
    let dead = false
    loadGsap().then(({ ScrollTrigger }) => {
      if (dead || !ref.current) return
      const st = ScrollTrigger.create({ trigger: ref.current, start, end, onUpdate: (s) => onProgress(s.progress), onRefresh: (s) => onProgress(s.progress) })
      onProgress(st.progress)
      kill = () => st.kill()
    })
    return () => { dead = true; kill?.() }
  }, [enabled]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** Quiet rise for [data-reveal] blocks that start below the fold. Content is never hidden without JS. */
export function useReveals(ref: RefObject<HTMLElement | null>, key?: unknown) {
  useEffect(() => {
    if (!ref.current || reducedMotion()) return
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return
      e.target.classList.add('in')
      io.unobserve(e.target)
    }), { rootMargin: '0px 0px -6% 0px' })
    ref.current.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) return
      el.classList.add('rv')
      io.observe(el)
    })
    return () => io.disconnect()
  }, [ref, key])
}
