import { PageHead } from '../components/ui'
import { Link } from '../router'
import type { PageProps } from './registry'

const LEGAL: Record<string, { title: string; body: [string, string][] }> = {
  'privacy-policy': { title: 'Privacy policy', body: [
    ['Draft status', 'This notice is awaiting review by the practice.'],
    ['When online appointment requests are enabled', 'A reason category, a preferred date and time range, your name, telephone number, optional email and preferred contact method. Please do not add medical history.'],
    ['Why', 'Only to respond to your appointment request.'],
    ['Where it goes', 'Only to the appointment service the practice configures. When only telephone booking is available, the website collects no appointment details.'],
    ['Analytics and cookies', 'This website sets no analytics or advertising cookies. The 3D illustrations load directly from this site.'],
    ['Retention and your rights', 'To be confirmed by the practice: retention period, grievance contact, and how to request access, correction or erasure.'],
  ] },
  'terms-of-use': { title: 'Terms of use', body: [['Information only', 'Content is general education. Using the site does not create a dentist–patient relationship.'], ['Appointment requests', 'A request is not a confirmed appointment. It is confirmed only when the practice contacts you.'], ['Content', 'Text, 3D models and renders are provided for this website and may not be reused without permission.'], ['External links', 'Linked health resources are maintained by others.']] },
  'medical-disclaimer': { title: 'Medical disclaimer', body: [['Not a diagnosis', 'Nothing here diagnoses a condition or recommends a treatment for you. Consult a qualified dentist.'], ['Illustrations', '3D models are simplified educational illustrations and have not yet been clinically reviewed for anatomical accuracy.'], ['Outcomes', 'Results vary. No outcome is guaranteed.'], ['Emergencies', 'For heavy bleeding, spreading swelling, fever, trauma or breathing difficulty, go to an emergency department.']] },
  accessibility: { title: 'Access for everyone', body: [['Our aim', 'We are working towards WCAG 2.2 AA. This has not been certified by an independent audit.'], ['Motion', 'If your device requests reduced motion, smooth scrolling, pinned sequences, idle rotation and page transitions are switched off.'], ['3D content', 'Every concept shown in 3D is also described in text. If WebGL is unavailable, still images are shown.'], ['Keyboard', 'Menus, accordions, viewers, the gallery and forms work with a keyboard. 3D viewers have rotate and reset buttons.'], ['Tell us', 'If something is hard to use, please call the hospital appointment line on 022-45108989.']] },
}

export default function Legal({ slug }: PageProps) {
  const l = LEGAL[slug]
  return (
    <>
      <PageHead crumbs={[[l.title]]} title={l.title} />
      <div className="section wrap prose legal">
        {l.body.map(([h, p]) => <section key={h}><h2>{h}</h2><p>{p}</p></section>)}
        <p><Link className="ulink" to="/contact">Contact the practice</Link></p>
      </div>
    </>
  )
}
