import { useRef, useState } from 'react'
import Stage from '../three/Stage'
import type { ExhibitState } from '../three/meta'
import { useMedia, useScrub } from '../lib/motion'
import { Range, Seg } from '../components/ui'
import { Link } from '../router'

type Kind = 'crown' | 'bridge' | 'restorative'
const KINDS: Record<Kind, [string, string, string]> = {
  crown: ['Single crown', 'A custom ceramic cover settles over a prepared tooth, with a thin layer of cement between them.', 'Ceramic crown above a prepared tooth'],
  bridge: ['Bridge', 'Crowns on the neighbouring teeth carry a replacement tooth across the gap.', 'Three-unit ceramic bridge above two prepared teeth'],
  restorative: ['Inlay', 'Decayed material is removed and a shaped ceramic piece restores the chewing surface.', 'Molar with a prepared cavity and a ceramic inlay'],
}

export default function Restore({ initial = 'crown', link = false }: { initial?: Kind; link?: boolean }) {
  const root = useRef<HTMLElement>(null)
  const state = useRef<ExhibitState>({ seat: 0 })
  const touched = useRef(false)
  const [kind, setKind] = useState<Kind>(initial)
  const [seat, setSeat] = useState(0)
  const motion = useMedia('(prefers-reduced-motion: no-preference)')
  const set = (v: number) => { state.current.seat = v; setSeat(v) }
  useScrub(root, (p) => { if (!touched.current) set(Math.round(p * 100) / 100) }, motion, 'top 60%', 'center 40%')
  return (
    <section ref={root} className="window soft lab" aria-labelledby="restore-h">
      <div className="lab-copy">
        <h2 id="restore-h" className="h-sec">Rebuild only what needs it.</h2>
        <Seg label="Restoration" value={kind} onChange={(v) => { setKind(v); touched.current = false; set(0) }} options={(Object.keys(KINDS) as Kind[]).map((k) => [k, KINDS[k][0]])} />
        <p className="readout" aria-live="polite">{KINDS[kind][1]}</p>
        <Range label="Seat the restoration" value={seat} onChange={(v) => { touched.current = true; set(v) }} />
        {link && <Link to="/treatments/crowns-and-bridges" className="ulink">About crowns and bridges</Link>}
      </div>
      <Stage key={kind} model={kind} state={state} drag className="lab-stage" label={KINDS[kind][2]} />
    </section>
  )
}
