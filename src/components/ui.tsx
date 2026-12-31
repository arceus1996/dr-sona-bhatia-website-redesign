import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import { asset, Link } from '../router'
import { practice, tel } from '../content/doctor'
import { slugify, type Article } from '../content/library'
import { treatment } from '../content/treatments'
import Stage, { type StageProps } from '../three/Stage'
import type { QA } from '../content/treatments'

export const readMinutes = (a: Article) => Math.max(1, Math.round(a.sections.flatMap((s) => [s[0], ...s[1]]).join(' ').split(/\s+/).length / 180))

export function Btn({ to, href, children, kind = 'go' }: { to?: string; href?: string; children: ReactNode; kind?: 'go' | 'line' | 'ink' }) {
  const cls = `btn btn-${kind}`
  return to ? <Link to={to} className={cls}>{children}</Link>
    : <a href={href} className={cls} {...(href?.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>{children}</a>
}

export function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <nav aria-label="Breadcrumb" className="crumbs">
      <ol>
        <li><Link to="/">Home</Link></li>
        {items.map(([label, to]) => <li key={label}>{to ? <Link to={to}>{label}</Link> : <span aria-current="page">{label}</span>}</li>)}
      </ol>
    </nav>
  )
}

/** Inner-page opening: the green window, a plain headline, and optionally one exhibit. */
export function PageHead({ crumbs, title, lead, children, stage, long }: { crumbs: [string, string?][]; title: string; lead?: string; children?: ReactNode; stage?: StageProps; long?: boolean }) {
  return (
    <header className={`window phead ${stage ? 'phead-split' : ''}`}>
      <div className="phead-copy">
        <Crumbs items={crumbs} />
        <h1 className={long ? 'h-long' : 'h-page'}>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
        {children}
      </div>
      {stage && <Stage priority drag {...stage} className={`phead-stage ${stage.className ?? ''}`} />}
    </header>
  )
}

export function Seg<T extends string | number | boolean>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="seg">
      {options.map(([v, l]) => <button key={l} type="button" className="chip" aria-pressed={v === value} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  )
}

export const Range = ({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => (
  <label className="range"><span>{label}</span><input type="range" min={0} max={1} step={0.01} value={value} onChange={(e) => onChange(Number(e.target.value))} /></label>
)

export function Tabs({ label, tabs }: { label: string; tabs: [string, ReactNode][] }) {
  const [i, setI] = useState(0)
  const id = useId()
  const key = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    const n = (i + d + tabs.length) % tabs.length
    setI(n)
    document.getElementById(`${id}t${n}`)?.focus()
  }
  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} className="seg" onKeyDown={key}>
        {tabs.map(([t], n) => <button key={t} id={`${id}t${n}`} role="tab" type="button" className="chip" aria-selected={n === i} aria-controls={`${id}p${n}`} tabIndex={n === i ? 0 : -1} onClick={() => setI(n)}>{t}</button>)}
      </div>
      {/* every panel stays in the HTML for crawlers; only one is shown */}
      {tabs.map(([t, body], n) => <div key={t} id={`${id}p${n}`} role="tabpanel" aria-labelledby={`${id}t${n}`} hidden={n !== i} className="tabpanel">{body}</div>)}
    </div>
  )
}

export function Accordion({ items, onToggle }: { items: QA[]; onToggle?: (open: boolean) => void }) {
  const [open, setOpen] = useState<number | null>(null)
  const uid = useId()
  useEffect(() => {
    const i = items.findIndex(([q]) => location.hash === '#' + slugify(q))
    if (i >= 0) { setOpen(i); setTimeout(() => document.getElementById(slugify(items[i][0]))?.scrollIntoView({ block: 'center' }), 250) }
  }, [items])
  return (
    <div className="accordion">
      {items.map(([q, a], i) => (
        <div key={q} id={slugify(q)} className="acc-item" data-open={open === i}>
          <h3>
            <button type="button" id={`${uid}b${i}`} aria-expanded={open === i} aria-controls={`${uid}p${i}`} onClick={() => { setOpen(open === i ? null : i); onToggle?.(open !== i) }}>
              <span>{q}</span><span className="acc-icon" aria-hidden="true" />
            </button>
          </h3>
          <div id={`${uid}p${i}`} role="region" aria-labelledby={`${uid}b${i}`} className="acc-panel" inert={open !== i}>
            <div><p>{a}</p></div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function TreatmentRows({ slugs }: { slugs: string[] }) {
  return (
    <ul className="rows">
      {slugs.map((s) => { const t = treatment(s); return t && (
        <li key={s}><Link to={`/treatments/${s}`} className="row">
          <img src={asset(`posters/sm/${t.model}.webp`)} alt="" width="96" height="96" loading="lazy" />
          <span className="row-title">{t.title}</span>
          <span className="row-text">{t.short}</span>
        </Link></li>
      ) })}
    </ul>
  )
}

export function ArticleCard({ a, big }: { a: Article; big?: boolean }) {
  return (
    <article className={`story ${big ? 'story-big' : ''}`} data-reveal>
      <Link to={`/resources/${a.slug}`}>
        <span className="story-art"><img src={asset(`posters/sm/${a.model}.webp`)} alt="" loading={big ? "eager" : "lazy"} fetchPriority={big ? "high" : "auto"} width="400" height="400" /></span>
        <span className="story-copy">
          <span className="story-meta">{a.category}, {readMinutes(a)} min read</span>
          <h3>{a.title}</h3>
          <span className="story-text">{a.excerpt}</span>
        </span>
      </Link>
    </article>
  )
}

export function CTA({ title = 'Have a question about your teeth?' }: { title?: string }) {
  return (
    <section className="window cta" aria-label="Arrange a visit">
      <h2 className="h-sec">{title}</h2>
      <p className="lead">Call the outpatient desk at P. D. Hinduja Hospital, Khar, and ask for Dr. Sona Bhatia.</p>
      <div className="actions">
        <Btn href={tel(practice.phone)} kind="ink">Call {practice.phone}</Btn>
        <Btn to="/book-appointment" kind="line">How to book</Btn>
      </div>
    </section>
  )
}
