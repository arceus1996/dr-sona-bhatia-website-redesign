import { Accordion, CTA, PageHead, Tabs } from '../components/ui'
import { faqs } from '../content/library'
import { Link } from '../router'
import Visit from '../scenes/Visit'

const list = (l: string[]) => <ul className="ticks">{l.map((x) => <li key={x}>{x}</li>)}</ul>

export default function PatientCare() {
  return (
    <>
      <PageHead crumbs={[['Patient care']]} title="Your visit, unhurried." lead="Feeling uneasy about the dentist is common. Knowing what happens next usually makes it easier." />
      <Visit />
      <section className="section wrap split">
        <h2 className="h-sec">Before and during</h2>
        <Tabs label="Preparing for a visit" tabs={[
          ['Preparing', list(['Write down what you have noticed and when it began', 'Eat beforehand unless told otherwise', 'Continue prescribed medicines unless your doctor advises differently', 'Arrange time so you are not rushed'])],
          ['What to bring', list(['A list of medicines, supplements and allergies', 'Relevant medical reports', 'Previous dental radiographs or treatment notes', 'A parent or guardian for children'])],
          ['Consultation', list(['Your history and priorities', 'Examination of teeth, gums, bite and soft tissues', 'Radiographs only where they add information', 'Findings explained in plain language'])],
          ['Your options', list(['Ask about alternatives, including waiting', 'Ask what each option removes or preserves', 'Ask about visits, costs and aftercare', 'Take time to decide when it is not urgent'])],
        ]} />
      </section>
      <section className="window deep steps-band">
        <h2 className="h-sec">Nervous? Say it out loud.</h2>
        <ul className="path">
          {[['Agree a stop signal', 'A raised hand means pause.'], ['Tell, show, do', 'Ask for each step to be described before it happens.'], ['Take smaller steps', 'A first visit can be just a conversation and a look.']].map(([h, d]) => <li key={h} data-reveal><h3 className="h-item">{h}</h3><p>{d}</p></li>)}
        </ul>
      </section>
      <section className="section wrap split">
        <div data-reveal><h2 className="h-sec">Follow-up visits</h2><p className="lead">Reviews check healing, comfort and bite, and set your preventive interval. If something feels wrong before then, call; do not wait.</p></div>
        <div data-reveal><h2 className="h-sec">Children’s visits</h2><p className="lead">Keep preparation calm and brief. Bring a comfort item and choose a time when your child is rested.</p><Link to="/treatments/pediatric-dentistry" className="ulink">Paediatric dentistry</Link></div>
      </section>
      <section className="section wrap split">
        <h2 className="h-sec">Patient questions</h2>
        <Accordion items={[...faqs[0].items, ...faqs[8].items]} />
      </section>
      <CTA title="Ready when you are." />
    </>
  )
}
