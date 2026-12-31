import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import gsap from 'gsap'
import { asset } from '../router'
import { reducedMotion } from '../lib/motion'
import { create } from './store'
import { detect } from './tier'
import type { Light } from '../content/treatments'

const dprStore = create<number>(Math.min(globalThis.devicePixelRatio || 1, 1.75))

/** One clock for everything: GSAP's ticker advances every canvas (no extra rAF loops). */
function Ticker({ visible }: { visible: boolean }) {
  const advance = useThree((s) => s.advance)
  useEffect(() => {
    let n = 0, slow = 0, last = performance.now()
    const half = detect() === 'low' || reducedMotion()
    const tick = () => {
      const now = performance.now()
      const dt = now - last
      last = now
      if (!visible || document.hidden) return
      if (half && n++ % 2) return
      if (!half && dt > 34 && dt < 200) slow++
      else slow = Math.max(0, slow - 1)
      if (slow > 90 && dprStore.get() > 1) { dprStore.set(1); slow = 0 }
      advance(now / 1000)
    }
    gsap.ticker.add(tick)
    advance(performance.now() / 1000)
    return () => gsap.ticker.remove(tick)
  }, [visible, advance])
  return null
}

/** Camera distance matches the Blender poster camera so poster -> model has no jump. */
function Fit({ fill }: { fill: number }) {
  const { camera, size } = useThree()
  useLayoutEffect(() => {
    const d = 1 / Math.tan(THREE.MathUtils.degToRad(14)) / fill
    camera.position.set(0, 0, d / Math.min(1, size.width / size.height))
    camera.lookAt(0, 0, 0)
  }, [camera, size, fill])
  return null
}

// Cache decoded HDR pixels only. Each scene owns and disposes its GPU texture.
const studios = new Map<Light, Promise<THREE.DataTexture | null>>()
export function primeStudio(light: Light) {
  let pending = studios.get(light)
  if (!pending) {
    pending = new HDRLoader().loadAsync(asset(`environments/${light}.hdr`)).catch(err => {
      studios.delete(light)
      console.warn('Using studio lights without ' + light, err)
      return null
    })
    studios.set(light, pending)
  }
  return pending
}

function Studio({ light }: { light: Light }) {
  const scene = useThree((s) => s.scene)
  const sweep = useRef<THREE.DirectionalLight>(null)
  useLayoutEffect(() => {
    let active = true
    let texture: THREE.DataTexture | undefined
    primeStudio(light).then(source => {
      if (!active || !source) return
      texture = source.clone()
      texture.mapping = THREE.EquirectangularReflectionMapping
      scene.environment = texture
      scene.environmentIntensity = light === 'precision' ? 1.05 : 0.85
    })
    return () => { active = false; scene.environment = null; texture?.dispose() }
  }, [scene, light])
  useFrame(({ clock }) => {
    if (!sweep.current || reducedMotion()) return
    const t = clock.elapsedTime * 0.35
    sweep.current.position.set(Math.sin(t) * 4, 2, 2.5 + Math.cos(t))
  })
  return (
    <>
      {/* warm neutral key keeps enamel white; gutta-percha and mint rims tie it to the page */}
      <hemisphereLight intensity={0.85} color="#ffffff" groundColor="#e6ddcf" />
      <directionalLight position={[2.6, 2.2, -2.6]} intensity={1.8} color="#ff9461" />
      <directionalLight ref={sweep} position={[-3, 3, 3]} intensity={0.9} color="#fff6ee" />
      <directionalLight position={[-3, 0.2, -2]} intensity={0.7} color="#9dffd6" />
      <directionalLight position={[1.5, 1, 4]} intensity={0.55} color="#fffaf4" />
    </>
  )
}

function Shadow({ground=false}:{ground?:boolean}) {
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(1,26,18,.34)'); r.addColorStop(1, 'rgba(1,26,18,0)')
    g.fillStyle = r; g.fillRect(0, 0, 128, 128)
    return new THREE.CanvasTexture(c)
  }, [])
  useEffect(() => () => map.dispose(), [map])
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={ground ? -1.24 : -1.15} scale={ground ? 1.65 : 1}>
      <planeGeometry args={ground ? [2.4, 1.4] : [1.7, 0.85]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} />
    </mesh>
  )
}

// Three disposes detached canvases by intentionally losing their context.
// Only the current mounted viewer can report a real loss or restoration.
function ContextEvents({ onLost, onReady }: { onLost: () => void; onReady: () => void }) {
  const canvas = useThree(s => s.gl.domElement)
  useLayoutEffect(() => {
    const lost = (event: Event) => {
      if (!canvas.isConnected) return
      event.preventDefault()
      onLost()
    }
    const restored = () => { if (canvas.isConnected) onReady() }
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
    }
  }, [canvas, onLost, onReady])
  return null
}

function Ready({ onReady }: { onReady: () => void }) {
  const phase = useRef<'cold' | 'linking' | 'live'>('cold')
  const pollUntil = useRef(0)
  // Take over the existing frame, never add another ticker. Poll only mounted
  // programs so a rapid model change cannot leave async work on disposed GLs.
  useFrame(({ gl, scene, camera }) => {
    if (phase.current !== 'live') {
      const ctx = gl.getContext()
      const ext = ctx.getExtension('KHR_parallel_shader_compile')
      if (phase.current === 'cold') {
        phase.current = 'linking'
        gl.compile(scene, camera)
        // Some drivers leave completion queries pending until a draw flushes
        // the queue. Give them a few frames, then let render finish linking.
        pollUntil.current = performance.now() + 80
        if (!ext) return
      }
      if (ext && performance.now() < pollUntil.current && gl.info.programs?.some(p =>
        p.program && !ctx.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)
      )) return
      gl.render(scene, camera)
      phase.current = 'live'
      onReady()
      return
    }
    gl.render(scene, camera)
  }, 1)
  return null
}

export default function Scene3D({ model, visible, light, fill, children, onReady, onLost }: { model: string; visible: boolean; light: Light; fill: number; children: ReactNode; onReady: () => void; onLost: () => void }) {
  const dpr = dprStore.use()
  const tier = detect()
  return (
    <Canvas
      frameloop="never"
      dpr={tier === 'low' ? 1 : Math.min(dpr, tier === 'mobile' ? 1.5 : 1.75)}
      camera={{ fov: 28, position: [0, 0, 4.8], near: 0.1, far: 60 }}
      gl={{ antialias: tier !== 'low', alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping

      }}
      resize={{ offsetSize: true }}
      style={{ touchAction: 'pan-y', pointerEvents: 'none' }}
    >
      <ContextEvents onLost={onLost} onReady={onReady} />
      <Ticker visible={visible} />
      <Fit fill={fill} />
      <Studio light={light} />
      <Suspense fallback={null}>
        {children}
        {model === 'chair' ? <Shadow ground /> : tier !== 'low' && fill > 0.6 && <Shadow />}
        <Ready key={model} onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}
