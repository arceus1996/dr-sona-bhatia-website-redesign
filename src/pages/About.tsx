import { CTA, PageHead } from '../components/ui'
import Portrait from '../components/Portrait'
import { interests, publicFacts, practice } from '../content/doctor'
import { Link } from '../router'
import Stage from '../three/Stage'

// Only confirmed milestones; no dates are invented.
const PATH: [string, string][] = [
  ['Dental degree', 'Bachelor of Dental Surgery (BDS), Mumbai.'],
  ['Further interest', 'Cosmetic dentistry, including smile design and whitening.'],
  ['Clinical range', 'General and paediatric care, rotary endodontics, prosthetic work and implant-supported restorations.'],
  ['Hospital practice', 'Dr. Bhatia appeared on the 2024 consultant schedule at P. D. Hinduja Hospital, Khar.'],
]

export default function About() {
  return (
    <>
      <PageHead crumbs={[['About']]} title="Dr. Sona Bhatia" lead="Dental Surgeon, BDS (Mumbai)." stage={{ model: 'instruments', label: 'A matched set of dental instruments' }} />

      <section className="section wrap meet">
        <div data-reveal>
          <h2 className="h-sec">Detail-minded care, personally given.</h2>
          <p className="lead">Dr. Sona Bhatia is a dental surgeon in Mumbai. Her work spans everyday dentistry as well as cosmetic, restorative, implant and children’s care.</p>
          <p>Consultations can be discussed in English or Hindi. Call the Khar hospital desk to confirm current availability.</p>
          <dl className="facts">{publicFacts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
        </div>
        <Portrait />
      </section>

      <section className="window deep steps-band">
        <p className="statement">Listen first. Examine carefully. Explain plainly. Recommend only what is appropriate, and leave room for questions.</p>
        <p className="lead">Bring your questions about timing, costs and alternatives to your consultation.</p>
      </section>

      <section className="section wrap" aria-labelledby="path-h">
        <h2 id="path-h" className="h-sec">Qualification and practice</h2>
        <ol className="path">{PATH.map(([t, d]) => <li key={t} data-reveal><h3 className="h-item">{t}</h3><p>{d}</p></li>)}</ol>
      </section>

      <section className="section wrap split">
        <div>
          <h2 className="h-sec">Clinical interests</h2>
          <ul className="interests">{interests.map((x) => <li key={x} data-reveal>{x}</li>)}</ul>
          <Link to="/treatments" className="ulink">Explore treatments</Link>
        </div>
        <figure>
          <div className="tray-well"><Stage model="chair" label="Illustrative dental chair and lamp" /></div>
          <figcaption className="small">An illustration made in Blender, not a photograph of the hospital.</figcaption>
          <h2 className="h-item">Where to visit</h2>
          <p>{practice.name}<br />{practice.street}, {practice.city} {practice.postalCode}</p>
          <p className="inline-links"><Link to="/contact" className="ulink">Contact details</Link><Link to="/patient-care" className="ulink">What a visit is like</Link></p>
        </figure>
      </section>
      <CTA />
    </>
  )
}
