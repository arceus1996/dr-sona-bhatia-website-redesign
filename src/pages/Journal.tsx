import { useEffect, useRef, useState } from 'react'
import { articles, slugify } from '../content/library'
import { treatment } from '../content/treatments'
import { ArticleCard, CTA, Crumbs, PageHead, Seg, readMinutes } from '../components/ui'
import Stage from '../three/Stage'
import { Link } from '../router'
import { reducedMotion } from '../lib/motion'
import type { PageProps } from './registry'

export default function Journal({ slug }: PageProps) {
  return slug ? <Article slug={slug} /> : <Resources />
}

function Resources() {
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const cats = ['All', ...new Set(articles.map((a) => a.category))]
  const list = articles.filter((a) => (cat === 'All' || a.category === cat) && JSON.stringify(a).toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <PageHead crumbs={[['Journal']]} title="The dental journal." lead="General education in plain language. It does not replace an examination, and articles have not yet been reviewed by Dr. Bhatia." />
      <section className="section wrap" aria-labelledby="art-h">
        <h2 id="art-h" className="sr-only">Articles</h2>
        <div className="filters">
          <Seg label="Filter by category" value={cat} onChange={setCat} options={cats.map((c) => [c, c])} />
          <label className="search"><span className="sr-only">Search articles</span><input type="search" placeholder="Search articles" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        </div>
        <p className="sr-only" role="status">{list.length} articles shown</p>
        {!list.length && <p className="lead">No articles match. Try another word.</p>}
        <div className="stories">{list.map((a, i) => <ArticleCard key={a.slug} a={a} big={i === 0} />)}</div>
      </section>
      <CTA />
    </>
  )
}

const day = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

function Article({ slug }: PageProps) {
  const a = articles.find((x) => x.slug === slug)!
  const bar = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLElement>(null)
  const [shared, setShared] = useState('')
  useEffect(() => {
    const f = () => {
      if (!body.current || !bar.current) return
      const r = body.current.getBoundingClientRect()
      bar.current.style.transform = `scaleX(${Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)))})`
    }
    addEventListener('scroll', f, { passive: true })
    f()
    return () => removeEventListener('scroll', f)
  }, [])
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: a.title, url: location.href })
      else { await navigator.clipboard.writeText(location.href); setShared('Link copied') }
    } catch { /* share sheet dismissed */ }
  }
  const t = treatment(a.treatment)
  const related = [...new Set([...articles.filter((x) => x.category === a.category || x.treatment === a.treatment), ...articles])].filter((x) => x.slug !== slug).slice(0, 3)
  return (
    <>
      <div className="readbar" aria-hidden="true"><div ref={bar} /></div>
      <header className="window phead phead-split">
        <div className="phead-copy">
          <Crumbs items={[['Journal', '/resources'], [a.title]]} />
          <h1 className="h-long">{a.title}</h1>
          <p>{a.category}, {readMinutes(a)} min read. Updated <time dateTime={a.date}>{day(a.date)}</time>. Awaiting clinical review.</p>
          <div className="actions"><button type="button" className="btn btn-line" onClick={share}>Share article</button><span role="status">{shared}</span></div>
        </div>
        <Stage model={a.model} priority drag className="phead-stage" label={`3D illustration accompanying ${a.title}`} />
      </header>
      <article ref={body} className="section wrap article">
        <nav aria-label="Contents" className="toc">
          <h2>Contents</h2>
          <ol>{a.sections.map(([h]) => <li key={h}><a href={`#${slugify(h)}`} onClick={(e) => { e.preventDefault(); document.getElementById(slugify(h))?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }) }}>{h}</a></li>)}</ol>
        </nav>
        <div className="prose">
          <p className="lead">{a.excerpt}</p>
          {a.sections.map(([h, ps]) => (
            <section key={h} id={slugify(h)}>
              <h2>{h}</h2>
              {ps.map((p) => <p key={p}>{p}</p>)}
            </section>
          ))}
          <h2>Sources</h2>
          <ul>{a.sources.map(([n, u]) => <li key={u}><a className="ulink" href={u} target="_blank" rel="noreferrer">{n}</a></li>)}</ul>
          {t && <p>Related treatment: <Link className="ulink" to={`/treatments/${t.slug}`}>{t.title}</Link></p>}
          <p><Link className="ulink" to="/faqs">Common questions</Link></p>
        </div>
      </article>
      <section className="section wrap" aria-labelledby="more-h">
        <h2 id="more-h" className="h-sec">Keep reading</h2>
        <div className="stories">{related.map((x) => <ArticleCard key={x.slug} a={x} />)}</div>
      </section>
      <CTA />
    </>
  )
}
