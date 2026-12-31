import { useRef, useState } from 'react'
import Stage from '../three/Stage'
import type { ExhibitState } from '../three/meta'
import { concerns } from '../content/library'
import { Link } from '../router'
import { Btn, Seg } from '../components/ui'

export default function ConcernArch() {
  const state = useRef<ExhibitState>({ region: concerns[0].region })
  const [slug, setSlug] = useState(concerns[0].slug)
  const c = concerns.find((x) => x.slug === slug)!
  return (
    <section className="section wrap concern-arch" aria-labelledby="noticed-h">
      <h2 id="noticed-h" className="h-sec">What have you noticed?</h2>
      <Seg label="Choose what you have noticed" value={slug} onChange={(v) => { setSlug(v); state.current.region = concerns.find((x) => x.slug === v)!.region }} options={concerns.map((x) => [x.slug, x.title])} />
      <Stage model="arch" state={state} drag className="arch-stage" label="Upper and lower dental arches with the relevant teeth highlighted" />
      <div className="concern-read" aria-live="polite">
        <p className="lead">{c.line} {c.guidance}</p>
        {c.urgent && <p className="notice"><strong>Seek prompt care.</strong> {c.urgent}</p>}
        <div className="actions">
          <Btn to={`/dental-concerns/${c.slug}`} kind="ink">Read about {c.title.toLowerCase()}</Btn>
          <Link to="/dental-concerns" className="ulink">All concerns</Link>
        </div>
      </div>
    </section>
  )
}
