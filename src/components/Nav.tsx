import { useEffect, useRef, useState } from 'react'
import { asset, Link, useRouter } from '../router'
import { published } from '../content/treatments'
import { practice, tel } from '../content/doctor'
import { lockScroll } from '../lib/motion'
import { Mark } from './Mark'

const LINKS: [string, string][] = [['Treatments', '/treatments'], ['Concerns', '/dental-concerns'], ['Patient care', '/patient-care'], ['Journal', '/resources'], ['About', '/about'], ['Contact', '/contact']]
const MORE: [string, string][] = [['Gallery', '/gallery'], ['Questions', '/faqs']]

export default function Nav() {
  const { path } = useRouter()
  const [menu, setMenu] = useState(false)
  const [mega, setMega] = useState(false)
  const [preview, setPreview] = useState(published[0])
  const burger = useRef<HTMLButtonElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const timer = useRef(0)

  useEffect(() => { setMenu(false); setMega(false) }, [path])
  useEffect(() => {
    if (!menu) return
    lockScroll(true)
    document.documentElement.dataset.menu = 'open'
    const rest = [document.getElementById('main'), document.querySelector('footer'), document.querySelector<HTMLElement>('.dock')]
    rest.forEach((el) => el && (el.inert = true))
    dispatchEvent(new Event('stage:check'))
    const wide = matchMedia('(min-width: 1100px)')
    const close = () => wide.matches && setMenu(false)
    wide.addEventListener('change', close)
    return () => {
      wide.removeEventListener('change', close)
      lockScroll(false)
      delete document.documentElement.dataset.menu
      rest.forEach((el) => el && (el.inert = false))
      dispatchEvent(new Event('stage:check'))
    }
  }, [menu])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (mega) { setMega(false); toggle.current?.focus() }
      if (menu) { setMenu(false); burger.current?.focus() }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [mega, menu])

  const open = () => { clearTimeout(timer.current); setMega(true) }
  const leave = () => { timer.current = window.setTimeout(() => setMega(false), 220) }

  return (
    <header className="nav" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setMega(false) }}>
      <div className="nav-bar">
        <Link to="/" className="brand" aria-label="Dr. Sona Bhatia, home">
          <Mark className="brand-mark" />
          <span>Dr. Sona Bhatia</span>
        </Link>
        <nav aria-label="Primary" className="nav-links">
          {LINKS.map(([l, to]) => to === '/treatments' ? (
            <span key={to} className="nav-mega" onPointerEnter={(e) => e.pointerType === 'mouse' && open()} onPointerLeave={leave}>
              <Link to={to}>{l}</Link>
              <button ref={toggle} type="button" aria-expanded={mega} aria-controls="mega" aria-label="Show treatments menu" onClick={(e) => (e.detail && matchMedia('(hover: hover)').matches ? open() : setMega((v) => !v))}><i /></button>
            </span>
          ) : <Link key={to} to={to}>{l}</Link>)}
        </nav>
        <div className="nav-end">
          <Link to="/book-appointment" className="btn btn-go nav-book">Book a visit</Link>
          <button ref={burger} type="button" className="burger" aria-expanded={menu} aria-controls="mobile-menu" onClick={() => setMenu((v) => !v)}>
            <span className="sr-only">{menu ? 'Close menu' : 'Open menu'}</span><i /><i />
          </button>
        </div>
      </div>

      {mega && (
        <div id="mega" className="mega" onPointerEnter={open} onPointerLeave={leave}>
          <ul>
            {published.map((t) => (
              <li key={t.slug}><Link to={`/treatments/${t.slug}`} onPointerEnter={() => setPreview(t)} onFocus={() => setPreview(t)}>{t.title}</Link></li>
            ))}
          </ul>
          <div className="mega-art">
            <img key={preview.slug} src={asset(`posters/sm/${preview.model}.webp`)} alt="" />
            <p>{preview.short}</p>
          </div>
        </div>
      )}

      {menu && (
        <div id="mobile-menu" className="mmenu">
          <nav aria-label="Mobile">
            {[...LINKS, ...MORE].map(([l, to], i) => <Link key={to} to={to} style={{ animationDelay: `${i * 35}ms` }}>{l}</Link>)}
          </nav>
          <div className="actions">
            <a className="btn btn-go" href={tel(practice.phone)}>Call {practice.phone}</a>
            <Link className="btn btn-line" to="/book-appointment">Book a visit</Link>
          </div>
        </div>
      )}
    </header>
  )
}
