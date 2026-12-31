import { Link, useRouter } from '../router'
import { practice, tel } from '../content/doctor'
import { published } from '../content/treatments'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-lead">
        <p>Call to arrange a visit</p>
        <a href={tel(practice.phone)}>{practice.phone}</a>
        <address>{practice.name}<br />{practice.street}, {practice.city} {practice.postalCode}</address>
        <a className="ulink" href={practice.maps} target="_blank" rel="noreferrer">Get directions</a>
      </div>
      <nav aria-label="Treatments" className="footer-col">
        <h2>Treatments</h2>
        {published.map((t) => <Link key={t.slug} to={`/treatments/${t.slug}`}>{t.title}</Link>)}
      </nav>
      <nav aria-label="Explore" className="footer-col">
        <h2>Explore</h2>
        {[['About', '/about'], ['Dental concerns', '/dental-concerns'], ['Patient care', '/patient-care'], ['Journal', '/resources'], ['Gallery', '/gallery'], ['Questions', '/faqs'], ['Contact', '/contact'], ['Book a visit', '/book-appointment']].map(([l, to]) => <Link key={to} to={to}>{l}</Link>)}
      </nav>
      <div className="footer-legal">
        <p>Dr. Sona Bhatia, Dental Surgeon, BDS (Mumbai). Information on this site is educational and is not a diagnosis. 3D models are illustrations.</p>
        <nav aria-label="Legal">
          {[['Privacy', '/privacy-policy'], ['Terms', '/terms-of-use'], ['Medical disclaimer', '/medical-disclaimer'], ['Accessibility', '/accessibility']].map(([l, to]) => <Link key={to} to={to}>{l}</Link>)}
        </nav>
      </div>
    </footer>
  )
}

/** Thumb-reach call and booking on phones. */
export function Dock() {
  const { path } = useRouter()
  if (path === '/book-appointment') return null
  return (
    <nav className="dock" aria-label="Call or book">
      <a className="btn btn-line" href={tel(practice.phone)}>Call</a>
      <Link className="btn btn-go" to="/book-appointment">Book a visit</Link>
    </nav>
  )
}
