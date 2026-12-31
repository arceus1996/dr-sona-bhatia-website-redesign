import { useRef } from 'react'
import { articles, concerns } from '../content/library'
import { Btn, CTA, PageHead, TreatmentRows } from '../components/ui'
import type { ExhibitState } from '../three/meta'
import { asset, Link } from '../router'
import type { PageProps } from './registry'

export default function Concerns({ slug }: PageProps) {
  return slug ? <Concern slug={slug} /> : <Index />
}

function Index() {
  return (
    <>
      <PageHead crumbs={[['Dental concerns']]} title="What have you noticed?" lead="General information to help you prepare. It cannot tell you what is wrong; an examination can."
        stage={{ model: 'arch', label: 'Upper and lower dental arches' }} />
      <section className="section wrap" aria-labelledby="c-h">
        <h2 id="c-h" className="sr-only">Concerns</h2>
        <ul className="rows">
          {concerns.map((c) => (
            <li key={c.slug}><Link to={`/dental-concerns/${c.slug}`} className="row">
              <img src={asset(`posters/sm/${c.model}.webp`)} alt="" width="96" height="96" loading="lazy" />
              <span className="row-title">{c.title}</span><span className="row-text">{c.line}</span>
            </Link></li>
          ))}
        </ul>
      </section>
      <CTA />
    </>
  )
}

function Concern({ slug }: PageProps) {
  const c = concerns.find((x) => x.slug === slug)!
  const state = useRef<ExhibitState>({ region: c.region, cut: 1 })
  const model = c.slug === 'missing-teeth' || c.slug === 'tooth-pain' ? 'arch' : c.model
  const reading = articles.filter((a) => c.treatments.includes(a.treatment))
  return (
    <>
      <PageHead crumbs={[['Dental concerns', '/dental-concerns'], [c.title]]} title={c.title} lead={c.about} long stage={{ model, state, label: `${c.title}: illustration only, not a diagnosis` }}>
        <p className="small">Illustration only, not a diagnosis.</p>
      </PageHead>
      <section className="section wrap split">
        <div data-reveal>
          <h2 className="h-sec">Possible causes</h2>
          <ul className="ticks">{c.causes.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div data-reveal>
          <h2 className="h-sec">When to have it checked</h2>
          <p className="lead">{c.guidance}</p>
          {c.urgent && <p className="notice"><strong>Seek prompt care.</strong> {c.urgent}</p>}
          <Btn to="/book-appointment">Request a consultation</Btn>
        </div>
      </section>
      <section className="section wrap">
        <h2 className="h-sec">Treatments you may hear about</h2>
        <p>Which, if any, is appropriate depends on examination.</p>
        <TreatmentRows slugs={c.treatments} />
        <p className="inline-links">
          {reading.slice(0, 2).map((a) => <Link key={a.slug} to={`/resources/${a.slug}`} className="ulink">{a.title}</Link>)}
          <Link to="/faqs" className="ulink">Common questions</Link>
        </p>
      </section>
      <CTA />
    </>
  )
}
