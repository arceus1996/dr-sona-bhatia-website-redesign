import { useRef, useState } from 'react'
import Stage from '../three/Stage'
import type { ExhibitState } from '../three/meta'
import { Range, Seg } from '../components/ui'
import { Link } from '../router'

const LAYERS: [string, string, string][] = [
  ['Enamel_Layer', 'Enamel', 'The hard outer covering of the crown. It has no nerves and cannot regrow.'],
  ['Dentin_Layer', 'Dentin', 'The bulk of the tooth, containing fine channels that can transmit sensitivity.'],
  ['Pulp', 'Pulp and canals', 'Soft tissue with nerves and vessels. Root canal treatment cleans and seals this space.'],
  ['Cementum_Layer', 'Root surface', 'A thin layer covering the root, to which supporting fibres attach.'],
  ['Support_Bone', 'Bone and gum', 'The tissues that hold the tooth in place.'],
]
const RCT: [string, string, number][] = [['Pulp', 'Inflamed pulp', 1], ['Dentin_Layer', 'Access through the crown', 1], ['Pulp', 'Canals cleaned', 1], ['', 'Sealed and restored', 0]]

export default function Cutaway({ rootCanal = false, link = false }: { rootCanal?: boolean; link?: boolean }) {
  const state = useRef<ExhibitState>({ cut: 1, focus: '' })
  const [cut, setCut] = useState(1)
  const [layer, setLayer] = useState('')
  const [step, setStep] = useState(-1)
  const set = (v: number) => { setCut(v); state.current.cut = v }
  const pick = (v: string) => { setLayer(v); state.current.focus = v }
  const info = LAYERS.find((l) => l[0] === layer)
  return (
    <section className="window lab lab-flip" aria-labelledby="cut-h">
      <div className="lab-copy">
        <h2 id="cut-h" className="h-sec">What is inside a tooth?</h2>
        <p className="lead">Pick a layer. Close the cutaway to see the outside again.</p>
        <Seg label="Highlight a layer" value={layer} onChange={(v) => { pick(v === layer ? '' : v); set(1) }} options={LAYERS.map(([id, n]) => [id, n])} />
        <p className="readout" aria-live="polite">{info?.[2] ?? 'Enamel outside, dentin beneath it and living pulp at the centre.'}</p>
        {rootCanal && (
          <>
            <h3 className="h-item">Root canal treatment, in order</h3>
            <Seg label="Treatment sequence" value={step} onChange={(i) => { setStep(i); pick(RCT[i][0]); set(RCT[i][2]) }} options={RCT.map((s, i) => [i, s[1]])} />
          </>
        )}
        <Range label="Cutaway" value={cut} onChange={set} />
        {link && <Link to="/treatments/root-canal-treatment" className="ulink">About root canal treatment</Link>}
      </div>
      <Stage model="anatomy" state={state} drag className="lab-stage" label="Cross-section of a molar showing enamel, dentin, pulp and supporting bone" />
    </section>
  )
}
