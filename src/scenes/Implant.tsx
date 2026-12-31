import { useRef, useState } from 'react'
import Stage from '../three/Stage'
import type { ExhibitState } from '../three/meta'
import { usePinned, useScrub } from '../lib/motion'
import { Range } from '../components/ui'
import { Link } from '../router'
import { useRail } from './rail'

const PARTS: [string, string, string][] = [
  ['Implant_Crown', 'Ceramic crown', 'The visible tooth, shaped and shaded to work with its neighbours.'],
  ['Implant_Abutment', 'Abutment', 'The connector that passes through the gum and supports the crown.'],
  ['Implant_RetainingScrew', 'Retaining screw', 'In many systems, a small screw that holds the abutment to the implant.'],
  ['Implant_Fixture', 'Titanium implant', 'The threaded fixture in the jawbone. Bone integrates with its surface during healing.'],
]

export default function ImplantStory({ link = false }: { link?: boolean }) {
  const root = useRef<HTMLElement>(null)
  const state = useRef<ExhibitState>({ explode: 0, focus: '' })
  const [explode, setExplode] = useState(0)
  const [part, setPart] = useState(-1)
  const pinned = usePinned()
  const set = (v: number) => { state.current.explode = v; setExplode(v) }
  const focus = (i: number) => { state.current.focus = PARTS[i]?.[0] ?? ''; setPart(i) }
  const rail = useRail((i) => { focus(i); set(1) })

  useScrub(root, (p) => {
    set(Math.round(Math.min(1, p * 2.2) * 100) / 100)
    focus(p < 0.12 ? -1 : Math.min(3, Math.floor((p - 0.12) / 0.22)))
  }, pinned)

  return (
    <section ref={root} className={`story-scroll ${pinned ? 'is-pinned' : ''}`} aria-labelledby="implant-h">
      <div className="window deep lab">
        <div className="lab-copy">
          <h2 id="implant-h" className="h-sec">One new tooth, four parts.</h2>
          <p className="lead">{pinned ? 'Scroll to take the implant apart.' : 'Swipe the parts to take the implant apart.'}</p>
          <ul className="parts rail" ref={rail.ref} onScroll={rail.onScroll} tabIndex={0} aria-label="Implant parts">
            {PARTS.map(([id, n, d], i) => (
              <li key={id}><button type="button" aria-pressed={part === i} onClick={() => { focus(i); set(1); rail.show(i) }}><strong>{n}</strong><span>{d}</span></button></li>
            ))}
          </ul>
          <Range label="Separate the parts" value={explode} onChange={set} />
          {link && <Link to="/treatments/dental-implants" className="ulink">How implant treatment works</Link>}
        </div>
        <Stage model="implant" state={state} drag className="lab-stage" label="Dental implant with crown, abutment, screw and titanium fixture" />
      </div>
    </section>
  )
}
