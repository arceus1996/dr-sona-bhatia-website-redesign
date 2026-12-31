import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { asset } from '../router'
import { pointer, reducedMotion } from '../lib/motion'
import { detect } from './tier'
import type { Model as Name } from '../content/treatments'
import type { Controls } from './meta'

let ktx2: KTX2Loader | null = null

function configure(gl: THREE.WebGLRenderer) {
  return (loader: GLTFLoader) => {
    if (!ktx2) {
      ktx2 = new KTX2Loader().setTranscoderPath(asset('basis/')).detectSupport(gl)
    }
    loader.setKTX2Loader(ktx2)
    loader.setMeshoptDecoder(MeshoptDecoder)
  }
}

const TINT: Record<string, string> = { Upholstery: '#0d7a58', BurgundyEnamel: '#075b41', CreamCeramic: '#f3fbf6', TrayResin: '#c9f4de', MirrorGlass: '#d5ece2' }

export function useModel(name: Name, forceTier?: 'mobile' | 'low') {
  const gl = useThree((s) => s.gl)
  const t = detect()
  const tier = t === 'none' || t === 'low' ? 'low' : forceTier ?? t
  const gltf = useLoader(GLTFLoader, asset(`models/${tier}/${name}.glb`), configure(gl))
  // Geometry & textures stay shared in the loader cache; each instance owns its materials.
  const scene = useMemo(() => {
    const s = gltf.scene.clone(true)
    s.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const mat = (m.material as THREE.MeshStandardMaterial).clone()
      // polished metals need a stronger studio response than ceramics
      if (/Titanium|Steel|Champagne/.test(mat.name)) { mat.envMapIntensity = 2.1; mat.roughness = Math.min(mat.roughness, 0.27) }
      if (name === 'molar') {
        mat.color.setRGB(1.08,1.13,1.18)
        mat.roughness = 1.12
        if (mat instanceof THREE.MeshPhysicalMaterial) {
          mat.clearcoat = 0.28
          mat.clearcoatRoughness = 0.18
        }
      }
      // Re-dress the old burgundy finishes in the rubber-dam / gutta-percha system.
      if (TINT[mat.name]) mat.color.set(TINT[mat.name])
      if (name === 'monogram' && mat.name === 'Champagne') mat.color.set('#ff7d47')
      if (name === 'shade' && m.geometry.getAttribute('color')) {
        m.geometry = m.geometry.clone()
        const c = m.geometry.getAttribute('color') as THREE.BufferAttribute
        for (let i = 0; i < c.count; i++) if (c.getX(i) > c.getY(i) * 2.5 && c.getX(i) > c.getZ(i) * 2) c.setXYZ(i, 0.003, 0.15, 0.09)
      }
      m.material = mat
    })
    return s
  }, [gltf,name])
  useEffect(() => () => scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.Material).dispose() }), [scene])
  return scene
}

export const damp = (cur: number, to: number, dt: number, k = 0.14) => cur + (to - cur) * (1 - Math.pow(1 - k, Math.min(dt, 0.1) * 60))

/** Emissive tint on every mesh under `node` (component highlighting). */
export function glow(node: THREE.Object3D | undefined, amount: number, color = '#ff6a2b') {
  node?.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
    if (m?.emissive) { m.emissive.set(color); m.emissiveIntensity = amount }
  })
}

/** Resting pose + gentle float, pointer response and user drag, all time-damped. */
export function Rig({ pitch = 0, yaw = 0, float = true, follow = true, controls, children }: { pitch?: number; yaw?: number; float?: boolean; follow?: boolean; controls?: RefObject<Controls>; children: ReactNode }) {
  const outer = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const rad = THREE.MathUtils.degToRad
  useFrame(({ clock }, dt) => {
    const o = outer.current, i = inner.current
    if (!o || !i) return
    const still = reducedMotion()
    const t = still ? 0 : clock.elapsedTime
    const c = controls?.current
    const px = follow && !still ? pointer.x : 0, py = follow && !still ? pointer.y : 0
    o.rotation.x = damp(o.rotation.x, rad(pitch) + py * 0.07 + (c?.pitch ?? 0), dt)
    i.rotation.y = damp(i.rotation.y, rad(yaw) + px * 0.16 + (c?.yaw ?? 0) + (float && !c?.dragging ? Math.sin(t * 0.32) * 0.09 : 0), dt)
    o.position.y = float ? Math.sin(t * 0.8) * 0.025 : 0
  })
  return (
    <group ref={outer} rotation-x={rad(pitch)}>
      <group ref={inner} rotation-y={rad(yaw)}>{children}</group>
    </group>
  )
}
