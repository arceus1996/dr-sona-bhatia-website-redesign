import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { reducedMotion, scrollToY } from './lib/motion'
import { load } from './pages/registry'

export const asset = (p: string) => '/' + p
export const readPath = () => location.pathname.replace(/\/+$/, '') || '/'

type Ctx = { path: string; navigate: (to: string) => void }
const Router = createContext<Ctx>({ path: '/', navigate: () => {} })
export const useRouter = () => useContext(Router)

export function RouterProvider({ children, initialPath }: { children: ReactNode; initialPath?: string }) {
  const [path, setPath] = useState(() => initialPath ?? readPath())
  const positions = useRef(new Map<string, number>())
  const restore = useRef<{ y: number; hash: string } | null>(null)

  const go = useCallback(async (to: string, push: boolean) => {
    const url = new URL(to, location.origin)
    const next = url.pathname.replace(/\/+$/, '') || '/'
    try { await load(next) } catch { location.assign(to); return }
    const commit = () => flushSync(() => {
      if (push) history.pushState({ k: Math.random().toString(36).slice(2) }, '', to)
      restore.current = { y: push ? 0 : positions.current.get(history.state?.k ?? 'root') ?? 0, hash: url.hash.slice(1) }
      setPath(next)
    })
    if (!reducedMotion() && 'startViewTransition' in document) document.startViewTransition(commit)
    else commit()
  }, [])

  const navigate = useCallback((to: string) => {
    positions.current.set(history.state?.k ?? 'root', scrollY)
    const [p, hash] = to.split('#')
    if ((p || '/') === readPath()) {
      const el = hash ? document.getElementById(hash) : null
      scrollToY(el ? el.getBoundingClientRect().top + scrollY - 90 : 0)
      return
    }
    void go(to, true)
  }, [go])

  useEffect(() => {
    history.scrollRestoration = 'manual'
    const pop = () => void go(location.pathname + location.hash, false)
    addEventListener('popstate', pop)
    return () => removeEventListener('popstate', pop)
  }, [go])

  useLayoutEffect(() => {
    const r = restore.current
    if (!r) return
    restore.current = null
    const el = r.hash ? document.getElementById(r.hash) : null
    scrollToY(el ? el.getBoundingClientRect().top + scrollY - 90 : r.y, true)
    document.getElementById('main')?.focus({ preventScroll: true })
    dispatchEvent(new Event('stage:check'))
  }, [path])

  return <Router.Provider value={{ path, navigate }}>{children}</Router.Provider>
}

export function Link({ to, onClick, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const { navigate, path } = useRouter()
  return (
    <a href={to} aria-current={to === path ? 'page' : undefined} {...rest} onClick={(e) => {
      onClick?.(e)
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      e.preventDefault()
      navigate(to)
    }}>{children}</a>
  )
}
