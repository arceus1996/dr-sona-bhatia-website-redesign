import { useRef, type UIEvent } from 'react'
import { reducedMotion } from '../lib/motion'

/** Native scroll-snap rail: swiping reports the item in view, buttons scroll to it. */
export function useRail(onIndex: (i: number) => void) {
  const ref = useRef<HTMLUListElement>(null)
  const silent = useRef(false)
  const onScroll = (e: UIEvent<HTMLUListElement>) => {
    const el = e.currentTarget
    if (silent.current || el.scrollWidth - el.clientWidth < 8) return
    const items = [...el.children] as HTMLElement[]
    const step = items.length > 1 ? (el.scrollWidth - el.clientWidth) / (items.length - 1) : 1
    onIndex(Math.max(0, Math.min(items.length - 1, Math.round(el.scrollLeft / step))))
  }
  const show = (i: number) => {
    const el = ref.current, item = el?.children[i] as HTMLElement | undefined
    if (!el || !item || el.scrollWidth - el.clientWidth < 8) return
    silent.current = true
    el.scrollTo({ left: item.offsetLeft - (el.children[0] as HTMLElement).offsetLeft, behavior: reducedMotion() ? 'auto' : 'smooth' })
    setTimeout(() => (silent.current = false), 600)
  }
  return { ref, onScroll, show }
}
