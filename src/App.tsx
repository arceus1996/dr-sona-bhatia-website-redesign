import { Component, useEffect, useRef, type ReactNode } from 'react'
import { RouterProvider, useRouter } from './router'
import { routes } from './routes'
import { initMotion, useReveals } from './lib/motion'
import { setMeta } from './lib/seo'
import { cache, pageFor } from './pages/registry'
import Nav from './components/Nav'
import Footer, { Dock } from './components/Footer'

function Shell() {
  const { path } = useRouter()
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return } // prerendered head is already correct
    setMeta(path, routes[path])
  }, [path])
  useReveals(main, path)
  const { key, slug } = pageFor(path)
  const Page = cache[key]
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
      <Nav />
      <main id="main" ref={main} tabIndex={-1} key={path}>
        <ErrorState><Page slug={slug} /></ErrorState>
      </main>
      <Footer />
      <Dock />
    </>
  )
}

class ErrorState extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="wrap section">
        <h1 className="h-page">Something went wrong.</h1>
        <p className="lead">Please reload the page. To arrange a visit, call the hospital on 022-45108989.</p>
        <button type="button" className="btn btn-go" onClick={() => location.reload()}>Reload</button>
      </div>
    )
  }
}

export default function App({ initialPath }: { initialPath?: string }) {
  useEffect(() => initMotion(), [])
  return <RouterProvider initialPath={initialPath}><Shell /></RouterProvider>
}
