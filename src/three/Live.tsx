// The only entry into three.js. Loaded on demand by Stage.
import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import * as THREE from 'three'
import Scene3D from './Scene3D'
import { Exhibit } from './Exhibit'
import { damp, useModel } from './Model'
import { pointer, reducedMotion } from '../lib/motion'
import type { Controls, ExhibitState, StageModel } from './meta'
import type { Light } from '../content/treatments'

/** Closing chapter: the molar turns away as the monogram turns in. */
function Morph({ state }: { state: RefObject<ExhibitState> }) {
  const molar = useModel('molar', 'mobile')
  const mono = useModel('monogram')
  const a = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null)
  const v = useRef(state.current.morph ?? 1)
  useFrame(({ clock }, dt) => {
    v.current = damp(v.current, state.current.morph ?? 1, dt, 0.18)
    const k = THREE.MathUtils.smoothstep(v.current, 0, 1)
    const t = reducedMotion() ? 0 : Math.sin(clock.elapsedTime * 0.6) * 0.08
    a.current!.scale.setScalar(Math.max(0.001, 1 - k * 1.4))
    a.current!.rotation.y = 0.5 + k * Math.PI
    b.current!.scale.setScalar(Math.max(0.001, k * 1.3 - 0.3))
    b.current!.rotation.y = -0.31 + (1 - k) * -Math.PI + t + pointer.x * 0.15
    b.current!.rotation.x = 0.105
  })
  return <><group rotation-x={0.314}><group ref={a}><primitive object={molar} /></group></group><group ref={b}><primitive object={mono} /></group></>
}

export default function Live({ model, visible, light, fill, state, controls, onReady, onLost }: {
  model: StageModel; visible: boolean; light: Light; fill: number; state: RefObject<ExhibitState>; controls: RefObject<Controls>
  onReady: () => void; onLost: () => void
}) {
  return (
    <Scene3D model={model} visible={visible} light={light} fill={fill} onReady={onReady} onLost={onLost}>
      {model === 'morph' ? <Morph state={state} />
        : <Exhibit model={model} s={state} controls={controls} />}
    </Scene3D>
  )
}
