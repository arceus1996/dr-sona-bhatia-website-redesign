import { useRef, useState } from 'react'
import { treatment, type Treatment as T } from '../content/treatments'
import { articles, concerns } from '../content/library'
import { Accordion, CTA, PageHead, Range, Seg, Tabs, TreatmentRows, Btn } from '../components/ui'
import Stage from '../three/Stage'
import type { Controls, ExhibitState } from '../three/meta'
import { asset, Link } from '../router'
import ImplantStory from '../scenes/Implant'
import Cutaway from '../scenes/Cutaway'
import Restore from '../scenes/Restore'
import type { PageProps } from './registry'

const bullets = (l: string[]) => <ul className="ticks">{l.map((x) => <li key={x}>{x}</li>)}</ul>

export default function Treatment({ slug }: PageProps) {
  const t = treatment(slug)!
  const arts = articles.filter((a) => t.articles.includes(a.slug))
  const linked = concerns.filter((c) => t.concerns.includes(c.slug))
  return (
    <>
      <PageHead crumbs={[['Treatments', '/treatments'], [t.title]]} title={t.title} lead={t.short} long
        stage={{ model: t.model, label: `${t.title}: 3D educational illustration` }}>
        <div className="actions"><Btn to="/book-appointment">Book a consultation</Btn></div>
      </PageHead>

      <section className="section wrap split">
        <p className="statement">{t.overview}</p>
        <div data-reveal>
          <h2 className="h-item">The concern behind it</h2>
          <p>{t.concern}</p>
          <ul className="seg">{linked.map((c) => <li key={c.slug}><Link className="chip" to={`/dental-concerns/${c.slug}`}>{c.title}</Link></li>)}</ul>
        </div>
      </section>

      <Lab t={t} />

      <section className="section wrap split">
        <div data-reveal><h2 className="h-sec">When it may be considered</h2>{bullets(t.consider)}</div>
        <div data-reveal><h2 className="h-sec">Your assessment</h2><p className="lead">{t.assessment}</p></div>
      </section>

      <section className="window deep steps-band" aria-labelledby="steps-h">
        <h2 id="steps-h" className="h-sec">How it usually goes</h2>
        <ol className="path">{t.steps.map(([h, d]) => <li key={h} data-reveal><h3 className="h-item">{h}</h3><p>{d}</p></li>)}</ol>
        <p className="small">A general outline. Your own steps depend on the examination.</p>
      </section>

      <section className="section wrap split">
        <h2 className="h-sec">Weigh it up</h2>
        <Tabs label="Benefits, limits and aftercare" tabs={[['Potential benefits', bullets(t.benefits)], ['Limits', bullets(t.limits)], ['Aftercare', bullets(t.aftercare)]]} />
      </section>

      <section className="section wrap split">
        <div>
          <h2 className="h-sec">Common questions</h2>
          <p className="small">General information, pending clinical review. Further reading: <a className="ulink" href={t.reading[1]} target="_blank" rel="noreferrer">{t.reading[0]}</a></p>
        </div>
        <Accordion items={t.faqs} />
      </section>

      <section className="section wrap">
        <h2 className="h-sec">Related treatments</h2>
        <TreatmentRows slugs={t.related} />
        {arts.length > 0 && <p className="inline-links">From the journal: {arts.map((a) => <Link key={a.slug} to={`/resources/${a.slug}`} className="ulink">{a.title}</Link>)}</p>}
        <p className="inline-links"><Link className="ulink" to="/treatments">All treatments</Link><Link className="ulink" to="/faqs">Questions about visiting</Link></p>
      </section>
      <CTA title={`Questions about ${t.title.toLowerCase()}?`} />
    </>
  )
}

/* ---------------- interactive labs ---------------- */
function Lab({ t }: { t: T }) {
  switch (t.slug) {
    case 'dental-implants': return <ImplantStory />
    case 'root-canal-treatment': return <Cutaway rootCanal />
    case 'dental-surgery': return <Cutaway />
    case 'cosmetic-dentistry': return <ArchLab smile={false} />
    case 'smile-designing': return <ArchLab smile />
    case 'teeth-whitening': return <WhiteningLab />
    case 'crowns-and-bridges': return <Restore initial="crown" />
    case 'restorative-dentistry': return <Restore initial="restorative" />
    case 'pediatric-dentistry': return <GentleLab child />
    default: return <GentleLab child={false} />
  }
}

const NOTE = 'Illustrative model. It does not represent or predict any individual patient.'

function ArchLab({ smile }: { smile: boolean }) {
  const state = useRef<ExhibitState>({})
  const controls = useRef<Controls>({ yaw: 0, pitch: 0, dragging: false })
  const [tooth, setTooth] = useState('')
  const [view, setView] = useState('angle')
  // yaw/pitch offsets from the resting three-quarter pose
  const VIEWS: Record<string, [number, number]> = { angle: [0, 0], front: [0.384, -0.244], left: [1.1, -0.244], right: [-0.35, -0.244], below: [0.384, 0.35] }
  return (
    <section className="window deep lab" aria-labelledby="lab-h">
      <div className="lab-copy">
        <h2 id="lab-h" className="h-sec">{smile ? 'Proportion and balance' : 'Shape and symmetry'}</h2>
        <p className="lead">{smile ? 'Dentists study the midline, the edge curve and the relative widths of neighbouring teeth. These are guides, not a formula.' : 'Turn the arch and highlight teeth to see how shape and symmetry are read.'}</p>
        <Seg label="Viewpoint" value={view} onChange={(v) => { setView(v); [controls.current.yaw, controls.current.pitch] = VIEWS[v] }} options={[['angle', 'Angle'], ['front', 'Front'], ['left', 'Left'], ['right', 'Right'], ['below', 'Arch view']]} />
        <Seg label="Highlight teeth" value={tooth} onChange={(v) => { setTooth(v); state.current.focus = v; state.current.region = v === 'smile' ? 'smile' : '' }} options={[['', 'Light sweep'], ['R1', 'Central incisors'], ['R2', 'Laterals'], ['L3', 'Canine'], ['smile', 'Smile zone']]} />
        <p className="small">{NOTE}</p>
      </div>
      <Stage model="arch" state={state} controlsRef={controls} drag className="lab-stage" label="Interactive dental arches" />
    </section>
  )
}

const SHADES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
function WhiteningLab() {
  const state = useRef<ExhibitState>({ shade: 5 })
  const [shade, setShade] = useState(5)
  const [x, setX] = useState(0.5)
  const [show, setShow] = useState<'shade' | 'tray'>('shade')
  return (
    <section className="window deep lab" aria-labelledby="lab-h">
      <div className="lab-copy">
        <h2 id="lab-h" className="h-sec">Reading shade</h2>
        <p className="lead">A shade guide records a starting point. Crowns and fillings do not change colour.</p>
        <Seg label="Object" value={show} onChange={setShow} options={[['shade', 'Shade guide'], ['tray', 'Home tray']]} />
        {show === 'shade' && <Seg label="Select a shade tab" value={shade} onChange={(i) => { setShade(i); state.current.shade = i }} options={SHADES.map((s, i) => [i, `Tab ${s}`])} />}
        <div className="compare" style={{ ['--x' as string]: `${x * 100}%` }}>
          <img src={asset('posters/molar.webp')} alt="Tooth illustration with a warmer, deeper tone" style={{ filter: `sepia(${0.2 + shade * 0.07}) saturate(1.25) brightness(.93)` }} />
          <img className="compare-top" src={asset('posters/molar.webp')} alt="Tooth illustration with a lighter tone" style={{ filter: 'brightness(1.06) saturate(.75)' }} />
          <i />
        </div>
        <Range label="Compare tones" value={x} onChange={setX} />
        <p className="small">Illustrative colours, not a prediction. No result can be guaranteed.</p>
      </div>
      <Stage key={show} model={show} state={state} drag className="lab-stage" label={show === 'shade' ? 'Dental shade guide with eight tabs' : 'Clear custom whitening tray'} />
    </section>
  )
}

function GentleLab({ child }: { child: boolean }) {
  const state = useRef<ExhibitState>({})
  const topics: [string, string][] = child
    ? [['Say hello', 'Your child can see the mirror, hold it and watch it “count” teeth.'], ['Count together', 'There are 20 primary teeth when complete, usually by about age three.'], ['Brush talk', 'A smear of fluoride toothpaste for under-threes, a pea-sized amount from three to six.'], ['Go home proud', 'Praise cooperation, however small. The next visit starts from there.']]
    : [['Look', 'The mirror reflects light and reveals surfaces that are hard to see directly.'], ['Check gums', 'Bleeding, recession and pocket depth indicate gum health.'], ['Screen soft tissue', 'Tongue, cheeks, palate and floor of the mouth are looked over.'], ['Prevent', 'Advice on cleaning, diet and fluoride, fitted to what was found.']]
  const [i, setI] = useState(0)
  return (
    <section className="window soft lab" aria-labelledby="lab-h">
      <div className="lab-copy">
        <h2 id="lab-h" className="h-sec">{child ? 'A first visit, gently' : 'The routine check-up'}</h2>
        <Seg label={child ? 'First-visit guidance' : 'Parts of a check-up'} value={i} onChange={(v) => { setI(v); state.current.open = v * 0.4 }} options={topics.map(([h], k) => [k, h])} />
        <p className="readout" aria-live="polite">{topics[i][1]}</p>
        <p className="small">{NOTE}</p>
      </div>
      <Stage model={child ? 'pediatric' : 'mirror'} state={state} drag className="lab-stage" label={child ? 'A primary molar' : 'Dental mirror beside a molar'} />
    </section>
  )
}
