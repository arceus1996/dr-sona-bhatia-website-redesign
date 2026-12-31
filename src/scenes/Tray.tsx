import { useState } from 'react'
import Stage from '../three/Stage'
import { Seg } from '../components/ui'
import type { Model } from '../content/treatments'

const ITEMS: [Model, string, string][] = [
  ['mirror', 'Mouth mirror', 'Reflects light and shows surfaces that are hard to see directly.'],
  ['instruments', 'Examination set', 'A mirror, probe, handpiece, scaler and tweezers, each with its own job.'],
  ['shade', 'Shade guide', 'Records the colour of a tooth before whitening or a new restoration.'],
  ['tray', 'Whitening tray', 'A clear custom tray that holds gel against the teeth at home, under supervision.'],
  ['pediatric', 'A milk tooth', 'Children’s molars have spreading roots that make room for the adult tooth beneath.'],
]

export default function Tray() {
  const [m, setM] = useState<Model>('mirror')
  const item = ITEMS.find((x) => x[0] === m)!
  return (
    <section className="section wrap tray" aria-labelledby="tray-h">
      <div>
        <h2 id="tray-h" className="h-sec">Meet what is on the tray.</h2>
        <p className="lead">Unfamiliar tools are less worrying once you know them.</p>
        <Seg label="Choose an object" value={m} onChange={setM} options={ITEMS.map(([k, n]) => [k, n])} />
        <p className="readout" aria-live="polite">{item[2]}</p>
      </div>
      <div className="tray-well"><Stage key={m} model={m} drag label={`${item[1]}, 3D illustration`} /></div>
    </section>
  )
}
