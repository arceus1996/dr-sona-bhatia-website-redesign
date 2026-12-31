import { Btn, PageHead } from '../components/ui'
import { practice, tel } from '../content/doctor'

export default function Contact() {
  return (
    <>
      <PageHead crumbs={[['Contact']]} title="Visit and contact." lead="Please ask for Dr. Sona Bhatia and confirm her current consulting days." stage={{ model: 'instruments', label: 'A matched set of dental instruments' }}>
        <div className="actions">
          <Btn href={tel(practice.phone)}>Call {practice.phone}</Btn>
          <Btn href={practice.maps} kind="line">Get directions</Btn>
        </div>
      </PageHead>
      <section className="section wrap split">
        <div>
          <h2 className="h-sec">{practice.name}</h2>
          <dl className="facts">
            <div><dt>Address</dt><dd>{practice.street}, {practice.city} {practice.postalCode}</dd></div>
            <div><dt>Appointments</dt><dd><a className="ulink" href={tel(practice.phone)}>{practice.phone}</a><br /><a className="ulink" href={tel(practice.phoneAlt)}>{practice.phoneAlt}</a></dd></div>
            <div><dt>Hospital email</dt><dd><a className="ulink" href={`mailto:${practice.email}`}>{practice.email}</a></dd></div>
            <div><dt>Consulting hours</dt><dd>By appointment. Confirm with the hospital.</dd></div>
          </dl>
          <p className="small">Source: <a className="ulink" href={practice.source} target="_blank" rel="noreferrer">P. D. Hinduja Hospital Khar helpline page</a>. Please do not email sensitive health information.</p>
          <p className="notice"><strong>Emergencies:</strong> for heavy bleeding, facial swelling or difficulty breathing, go to the nearest hospital emergency department.</p>
          <Btn to="/book-appointment" kind="ink">Appointment information</Btn>
        </div>
        <a className="map" href={practice.maps} target="_blank" rel="noreferrer">
          <svg viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-20 460 C160 340 250 440 400 250 S540 130 620 90M90 -10 L180 620M330 -10 L280 620M500 -10 L560 620M-20 190 L620 240" /><circle cx="330" cy="330" r="14" /></svg>
          <span><strong>11th Road, Khar West</strong>Open in Google Maps<small>Schematic drawing, not to scale</small></span>
        </a>
      </section>
    </>
  )
}
