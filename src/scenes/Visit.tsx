import { useRef, useState } from 'react'
import Stage from '../three/Stage'
import type { ExhibitState } from '../three/meta'
import { scrollToY, usePinned, useScrub } from '../lib/motion'
import { Link } from '../router'
import { useRail } from './rail'

const GUIDE: [string, string][] = [
  ['Arriving', 'Give yourself a few minutes. Tell the desk if you are nervous; it helps everyone plan.'],
  ['Talking', 'You will be asked about your concern, health and medicines. Nothing starts before you have had a chance to speak.'],
  ['In the chair', 'The chair reclines and the lamp is positioned. Raise your hand at any moment to pause.'],
  ['Before you leave', 'You should know what was found, what is suggested, roughly what it involves and when to return.'],
]

export default function Visit({ link = false }: { link?: boolean }) {
  const root = useRef<HTMLElement>(null)
  const state = useRef<ExhibitState>({ step: 0, entry: 1 })
  const [i, setI] = useState(0)
  const pinned = usePinned()
  const update = (v: number) => { state.current.step = v; setI(Math.round(v)) }
  const rail = useRail(update)
  useScrub(root, (p) => update(p * 3), pinned)
  const go = (n: number) => {
    const el = root.current
    if (!pinned || !el) { update(n); rail.show(n); return }
    scrollToY(el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * n / 3)
  }
  return (
    <section ref={root} className={`story-scroll ${pinned ? 'is-pinned' : ''}`} aria-labelledby="visit-h">
      <div className="window soft lab lab-flip">
        <div className="lab-copy">
          <h2 id="visit-h" className="h-sec">Your visit, step by step.</h2>
          <div className="seg" role="group" aria-label="Visit step">
            {GUIDE.map(([t], n) => <button key={t} type="button" className="chip" aria-pressed={n === i} onClick={() => go(n)}>{t}</button>)}
          </div>
          <ul className="steps rail" ref={rail.ref} onScroll={rail.onScroll} tabIndex={0} aria-label="Visit steps">
            {GUIDE.map(([t, d], n) => <li key={t} data-on={n === i}><h3 className="h-item">{t}</h3><p>{d}</p></li>)}
          </ul>
          {link && <Link to="/patient-care" className="ulink">Preparing for your appointment</Link>}
        </div>
        <Stage model="chair" state={state} className="lab-stage" label="Illustrative dental chair with lamp and instrument tray" />
      </div>
    </section>
  )
}
