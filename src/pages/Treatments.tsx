import { useState } from 'react'
import { published } from '../content/treatments'
import { CTA, PageHead, Seg, TreatmentRows } from '../components/ui'
import { Link } from '../router'

export default function Treatments() {
  const cats = ['All', ...new Set(published.map((t) => t.category))]
  const [cat, setCat] = useState('All')
  return (
    <>
      <PageHead crumbs={[['Treatments']]} title="Treatments" lead="Start with a treatment, or start with what you have noticed."
        stage={{ model: 'crown', label: 'A ceramic crown above a prepared tooth' }}>
        <div className="actions"><Link className="ulink" to="/dental-concerns">Start from a concern</Link></div>
      </PageHead>
      <section className="section wrap" aria-labelledby="all-h">
        <h2 id="all-h" className="sr-only">All treatments</h2>
        <Seg label="Filter by type of care" value={cat} onChange={setCat} options={cats.map((c) => [c, c])} />
        <TreatmentRows slugs={published.filter((t) => cat === 'All' || t.category === cat).map((t) => t.slug)} />
      </section>
      <CTA title="Not sure which one you need?" />
    </>
  )
}
