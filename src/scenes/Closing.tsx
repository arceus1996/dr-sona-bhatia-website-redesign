import { useEffect, useRef, useState } from 'react'
import Stage from '../three/Stage'
import type { ExhibitState } from '../three/meta'
import { detect } from '../three/tier'
import { useMedia, useScrub } from '../lib/motion'
import { Btn } from '../components/ui'
import { practice, tel } from '../content/doctor'

export default function Closing() {
  const root = useRef<HTMLElement>(null)
  const state = useRef<ExhibitState>({ morph: 1 })
  const motion = useMedia('(prefers-reduced-motion: no-preference)')
  const [gl, setGl] = useState(false)
  useEffect(() => setGl(detect() !== 'none'), [])
  useScrub(root, (p) => (state.current.morph = p), motion && gl, 'top 90%', 'center 66%')
  return (
    <section ref={root} className="window deep closing" aria-labelledby="closing-h">
      <Stage model="morph" still={motion && gl ? 'molar' : 'monogram'} state={state} className="closing-stage" label="A molar turning into the Dr. Sona Bhatia monogram" />
      <h2 id="closing-h" className="h-page">Ready when you are.</h2>
      <p className="lead">Call the Khar hospital desk and ask for Dr. Sona Bhatia.</p>
      <div className="actions">
        <Btn href={tel(practice.phone)}>Call {practice.phone}</Btn>
        <Btn to="/book-appointment" kind="line">How to book</Btn>
      </div>
    </section>
  )
}
