import { useEffect, useRef, useState } from 'react'
import { CTA, PageHead, Seg } from '../components/ui'
import Stage from '../three/Stage'
import { asset } from '../router'
import type { Model } from '../content/treatments'

const SHOTS: [Model, string, string][] = [
  ['chair', 'A treatment room study: chair, lamp and tray.', 'Practice'],
  ['molar', 'Lower molar: cusps, grooves and two roots.', 'Patient education'],
  ['implant', 'Implant assembly with ceramic crown.', 'Treatment'],
  ['instruments', 'Mirror, explorer, handpiece, scaler and tweezers.', 'Technology'],
  ['anatomy', 'Cross-section showing enamel, dentin and pulp.', 'Patient education'],
  ['crown', 'Ceramic crown above a prepared tooth.', 'Treatment'],
  ['arch', 'Upper and lower dental arches.', 'Patient education'],
  ['shade', 'Shade guide used to record tooth colour.', 'Technology'],
  ['bridge', 'A three-unit bridge.', 'Treatment'],
  ['restorative', 'A molar with a fitted ceramic inlay.', 'Treatment'],
  ['pediatric', 'A primary (milk) molar with spreading roots.', 'Patient education'],
  ['tray', 'A clear whitening tray.', 'Technology'],
  ['mirror', 'Examination mirror in stainless steel.', 'Technology'],
  ['monogram', 'The practice monogram as a ceramic medallion.', 'Practice'],
]

export default function Gallery() {
  const [cat, setCat] = useState('All')
  const [open, setOpen] = useState<number | null>(null)
  const dlg = useRef<HTMLDialogElement>(null)
  const touch = useRef(0)
  const list = SHOTS.filter((s) => cat === 'All' || s[2] === cat)
  const step = (d: number) => setOpen((i) => (i === null ? i : (i + d + list.length) % list.length))
  useEffect(() => {
    if (open !== null && !dlg.current!.open) dlg.current!.showModal()
    dispatchEvent(new Event('stage:check'))
  }, [open])
  const shot = open === null ? null : list[open]
  return (
    <>
      <PageHead crumbs={[['Gallery']]} title="Gallery" lead="Every image here is a computer-generated educational illustration made in Blender. None is a clinical photograph or a patient result." />
      <section className="section wrap" aria-labelledby="g-h">
        <h2 id="g-h" className="sr-only">Illustrations</h2>
        <Seg label="Gallery category" value={cat} onChange={setCat} options={['All', 'Practice', 'Technology', 'Patient education', 'Treatment'].map((c) => [c, c])} />
        <ul className="gallery">
          {list.map(([m, alt], i) => (
            <li key={m}>
              <button type="button" onClick={() => setOpen(i)} aria-label={`Inspect: ${alt}`}><img src={asset(`posters/sm/${m}.webp`)} alt={alt} loading="lazy" width="600" height="600" /></button>
              <p>{alt}</p>
            </li>
          ))}
        </ul>
      </section>
      <dialog ref={dlg} className="lightbox" aria-label="3D viewer" onClose={() => { setOpen(null); dispatchEvent(new Event('stage:check')) }}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => { if ((e.target as HTMLElement).closest('.stage')) return; const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 60) step(d < 0 ? 1 : -1) }}>
        {shot && (
          <div className="lightbox-body">
            <Stage key={shot[0]} model={shot[0]} drag className="lightbox-stage" label={shot[1]} />
            <p aria-live="polite">{shot[1]}</p>
            <div className="actions">
              <button type="button" className="btn btn-line" onClick={() => step(-1)}>Previous</button>
              <button type="button" className="btn btn-line" onClick={() => step(1)}>Next</button>
              <button type="button" className="btn btn-go" onClick={() => dlg.current!.close()}>Close</button>
            </div>
          </div>
        )}
      </dialog>
      <CTA />
    </>
  )
}
