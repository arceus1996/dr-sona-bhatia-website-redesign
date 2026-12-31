import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { damp, glow, Rig, useModel } from './Model'
import { reducedMotion } from '../lib/motion'
import { POSE, type Controls, type ExhibitState } from './meta'
import type { Model } from '../content/treatments'

type P = { s: RefObject<ExhibitState>; controls?: RefObject<Controls>; still?: boolean }

function Static({ name, controls, still }: { name: Model } & P) {
  const scene = useModel(name)
  const [pitch, yaw] = POSE[name]
  return <Rig pitch={pitch} yaw={yaw} controls={controls} float={!still}><primitive object={scene} /></Rig>
}

function Implant({ s, controls }: P) {
  const scene = useModel('implant')
  const parts = useMemo(() => ['Implant_Crown', 'Implant_Abutment', 'Implant_RetainingScrew', 'Implant_Fixture'].map((n) => { const o = scene.getObjectByName(n)!; return { n, o, y: o.position.y } }), [scene])
  const group = useRef<THREE.Group>(null)
  const e = useRef(0)
  useFrame((_, dt) => {
    e.current = damp(e.current, s.current.explode ?? 0, dt, 0.21)
    const lift = [0.95, 0.18, 0.55, -0.38]
    parts.forEach((p, i) => {
      p.o.position.y = p.y + lift[i] * e.current
      const f = s.current.focus
      glow(p.o, f === p.n ? 0.28 : 0)
    })
    if (group.current) {
      group.current.scale.setScalar(1 - 0.26 * e.current)
      group.current.position.y = -0.17 * e.current
    }
  })
  return <Rig pitch={8} yaw={20} controls={controls} float={false}><group ref={group}><primitive object={scene} /></group></Rig>
}

function Anatomy({ s, controls }: P) {
  const scene = useModel('anatomy')
  const front = useMemo(() => {
    const f = scene.getObjectByName('Front_Half')!
    f.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.transparent = true })
    f.userData.base ??= f.position.clone()
    return f
  }, [scene])
  const c = useRef(0)
  useFrame((_, dt) => {
    c.current = damp(c.current, s.current.cut ?? 1, dt, 0.2)
    const k = c.current
    front.visible = k < 0.98
    front.position.copy(front.userData.base).add(new THREE.Vector3(-k * 1.25, 0, k * 0.35))
    front.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.opacity = 1 - Math.max(0, (k - 0.45) / 0.55) })
    for (const n of ['Enamel_Layer', 'Dentin_Layer', 'Pulp', 'Cementum_Layer', 'Support_Bone', 'Support_Gum'])
      glow(scene.getObjectByName(n), s.current.focus === n ? 0.35 : 0)
  })
  return <Rig pitch={4} yaw={0} controls={controls} float={false}><primitive object={scene} /></Rig>
}

const REGIONS: Record<string, RegExp> = {
  molars: /[RL][67]$/, gap: /Tooth_LL6$/, front: /[RL][123]$/, incisors: /_U[RL]1$/, necks: /_L[RL][345]$/, all: /Tooth_/, smile: /_U[RL][12345]$/,
}

function Arch({ s, controls }: P) {
  const scene = useModel('arch')
  const teeth = useMemo(() => {
    const list: THREE.Mesh[] = []
    scene.traverse((o) => { if (o.name.startsWith('Tooth_') && (o as THREE.Mesh).isMesh) list.push(o as THREE.Mesh) })
    return list.sort((a, b) => a.position.x - b.position.x)
  }, [scene])
  useFrame(({ clock }) => {
    const { region, focus } = s.current
    const sweep = reducedMotion() ? -9 : ((clock.elapsedTime * 0.45) % 3) * 1.6 - 2.2
    for (const t of teeth) {
      const m = t.material as THREE.MeshStandardMaterial
      let on = 0
      if (region) on = REGIONS[region]?.test(t.name) ? 0.3 : 0
      else if (focus) on = t.name.endsWith(focus) ? 0.32 : 0
      else on = Math.max(0, 0.16 - Math.abs(t.position.x - sweep) * 0.5)
      m.emissive.set('#ff5a1f'); m.emissiveIntensity = on
      t.visible = !(region === 'gap' && t.name === 'Tooth_LL6')
    }
  })
  return <Rig pitch={14} yaw={-22} controls={controls} float={false}><primitive object={scene} /></Rig>
}

function Seating({ name, part, drop, s, controls }: { name: Model; part: string; drop: number } & P) {
  const scene = useModel(name)
  const node = useMemo(() => { const o = scene.getObjectByName(part)!; return { o, y: o.position.y } }, [scene, part])
  const v = useRef(0)
  useFrame(({ clock }, dt) => {
    const idle = reducedMotion() ? 0 : (Math.sin(clock.elapsedTime * 0.7) + 1) * 0.1
    v.current = damp(v.current, s.current.seat ?? idle, dt, 0.2)
    node.o.position.y = node.y - drop * v.current
  })
  const [pitch, yaw] = POSE[name]
  return <Rig pitch={pitch} yaw={yaw} controls={controls} float={false}><primitive object={scene} /></Rig>
}

function Shade({ s, controls }: P) {
  const scene = useModel('shade')
  const tabs = useMemo(() => Array.from({ length: 8 }, (_, i) => { const o = scene.getObjectByName(`Shade_${i + 1}`)!; return { o, z: o.position.z } }), [scene])
  useFrame((_, dt) => tabs.forEach((t, i) => (t.o.position.z = damp(t.o.position.z, t.z + (s.current.shade === i ? 0.22 : 0), dt))))
  return <Rig pitch={4} yaw={0} controls={controls}><primitive object={scene} /></Rig>
}

function Mirror({ s, controls }: P) {
  const mirror = useModel('mirror')
  const tooth = useModel('molar', 'mobile')
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }, dt) => {
    if (!g.current) return
    const t = reducedMotion() ? 0.8 : clock.elapsedTime * 0.35
    g.current.position.x = damp(g.current.position.x, 0.42 + Math.sin(t) * 0.14, dt)
    g.current.position.z = Math.cos(t) * 0.3
    g.current.rotation.y = damp(g.current.rotation.y, Math.sin(t) * 0.7 + (s.current.open ?? 0) * 0.35, dt)
    g.current.rotation.z = damp(g.current.rotation.z, 0.2 + (s.current.open ?? 0) * 0.08, dt)
  })
  return (
    <Rig pitch={8} yaw={0} controls={controls} float={false}>
      <group position={[-0.42, -0.1, 0]} scale={0.72} rotation={[0.2, 0.5, 0]}><primitive object={tooth} /></group>
      <group ref={g} position={[0.42, 0, 0]} scale={0.92}><primitive object={mirror} /></group>
    </Rig>
  )
}

const chairPath = new THREE.CatmullRomCurve3([
  [6, 3.8, 5.6], [4.4, 2.6, 5.5], [1.05, 1.38, 2.95],
  [-.52, .96, 3.28], [2.7, 3.85, 6.1],
].map(p => new THREE.Vector3(...p)), false, 'catmullrom', .33)

// World-space framing follows the headrest and lamp, then the handpiece rack.
const chairFocus = new THREE.CatmullRomCurve3([
  [0,.06,0], [0,.06,0], [-1.02,.66,0], [.85,.015,1.02], [0,.06,0],
].map(p => new THREE.Vector3(...p)), false, 'catmullrom', .26)

function Chair({ s }: P) {
  const scene = useModel('chair')
  const focus = useRef(new THREE.Vector3())
  const pose = useRef(new THREE.Vector3())
  const progress = useRef<number | null>(null)
  const { camera, size } = useThree()
  const nodes = useMemo(() => ['Lamp_Arm', 'Lamp_Head', 'Chair_Back', 'Chair_Headrest'].map((n) => { const o = scene.getObjectByName(n); return o ? { o, r: o.rotation.clone() } : null }), [scene])
  useFrame(({ clock }, dt) => {
    const step = (s.current.step ?? 0) + (s.current.entry ?? 1) - 1
    progress.current = reducedMotion() ? step : damp(progress.current ?? step, step, dt, .32)
    const phase = progress.current
    const segment = Math.floor(phase)
    const u = phase - segment
    const path = (1 + segment + .22*u + .78*u*u*(3 - 2*u)) / 4
    const target = chairFocus.getPoint(path, focus.current)
    const k = Math.max(1, 1.15 * size.height / size.width)
    chairPath.getPoint(path, pose.current)
    camera.position.copy(pose.current).sub(target).multiplyScalar(k).add(target)
    camera.lookAt(target)
    const a = THREE.MathUtils.smoothstep(phase, 1, 2) * (1 - THREE.MathUtils.smoothstep(phase, 2.1, 3))
    const t = reducedMotion() ? 0 : Math.sin(clock.elapsedTime * .9) * .04
    const [arm, head, back, rest] = nodes
    if (arm) arm.o.rotation.y = damp(arm.o.rotation.y, arm.r.y + a * 0.35 + t * a, dt, 0.12)
    if (head) head.o.rotation.x = damp(head.o.rotation.x, head.r.x + a * 0.4, dt, 0.12)
    if (back) back.o.rotation.z = damp(back.o.rotation.z, back.r.z + a * 0.35, dt, 0.12)
    if (rest) rest.o.rotation.z = damp(rest.o.rotation.z, rest.r.z - a * 0.12, dt, 0.12)
  })
  return <primitive object={scene} />
}

export function Exhibit({ model, ...p }: { model: Model } & P) {
  switch (model) {
    case 'implant': return <Implant {...p} />
    case 'anatomy': return <Anatomy {...p} />
    case 'arch': return <Arch {...p} />
    case 'crown': return <Seating name="crown" part="Ceramic_Crown" drop={0.36} {...p} />
    case 'bridge': return <Seating name="bridge" part="Bridge_Unit" drop={0.32} {...p} />
    case 'restorative': return <Seating name="restorative" part="Restoration_Inlay" drop={0.35} {...p} />
    case 'shade': return <Shade {...p} />
    case 'mirror': return <Mirror {...p} />
    case 'chair': return <Chair {...p} />
    default: return <Static name={model} {...p} />
  }
}
