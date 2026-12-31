import { useSyncExternalStore } from 'react'

export function create<T>(initial: T) {
  let value = initial
  const subs = new Set<() => void>()
  const get = () => value
  const set = (v: T) => {
    value = v
    subs.forEach((f) => f())
  }
  const subscribe = (f: () => void) => {
    subs.add(f)
    return () => { subs.delete(f) }
  }
  const use = () => useSyncExternalStore(subscribe, get, get)
  return { get, set, use }
}
