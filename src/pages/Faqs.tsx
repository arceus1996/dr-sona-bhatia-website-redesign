import { useRef, useState } from 'react'
import { faqs, slugify } from '../content/library'
import { Accordion, CTA, PageHead, Seg } from '../components/ui'
import type { ExhibitState } from '../three/meta'
import { Link } from '../router'

export default function Faqs() {
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const mirror = useRef<ExhibitState>({ open: 0 })
  const groups = faqs.filter((g) => cat === 'All' || g.category === cat).map((g) => ({ ...g, items: g.items.filter(([a, b]) => (a + b).toLowerCase().includes(q.toLowerCase())) })).filter((g) => g.items.length)
  return (
    <>
      <PageHead crumbs={[['Questions']]} title="Questions are welcome." lead="Short answers about visits, treatments and aftercare." stage={{ model: 'mirror', state: mirror, label: 'Dental mirror beside a molar' }} />
      <section className="section wrap">
        <div className="filters">
          <Seg label="Category" value={cat} onChange={setCat} options={['All', ...faqs.map((f) => f.category)].map((c) => [c, c])} />
          <label className="search"><span className="sr-only">Search questions</span><input type="search" placeholder="Search questions" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        </div>
        {!groups.length && <p role="status" className="lead">No matching questions.</p>}
        {groups.map((g) => (
          <section key={g.category} className="faq-group" id={slugify(g.category)}>
            <h2 className="h-item">{g.category}</h2>
            <Accordion key={q + cat} items={g.items} onToggle={(o) => (mirror.current.open = o ? 1 : 0)} />
          </section>
        ))}
        <p className="inline-links"><Link className="ulink" to="/treatments">Treatments</Link><Link className="ulink" to="/dental-concerns">Dental concerns</Link><Link className="ulink" to="/resources">Journal</Link></p>
      </section>
      <CTA />
    </>
  )
}
