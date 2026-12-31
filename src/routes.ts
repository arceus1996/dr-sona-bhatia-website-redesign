import { published } from './content/treatments'
import { articles, concerns } from './content/library'

export type Meta = { title: string; description: string }
const m = (title: string, description: string): Meta => ({ title: `${title} | Dr. Sona Bhatia`, description })

export const routes: Record<string, Meta> = {
  '/': { title: 'Dr. Sona Bhatia — Dental Surgeon in Mumbai', description: 'Cosmetic, restorative and everyday dental care with Dr. Sona Bhatia, dental surgeon in Mumbai.' },
  '/about': m('About', 'Meet Dr. Sona Bhatia, BDS (Mumbai), dental surgeon with interests in general, restorative and cosmetic dentistry in Mumbai.'),
  '/treatments': m('Treatments', 'Explore cosmetic, restorative, implant, root canal, children’s and general dental treatment.'),
  '/patient-care': m('Patient care', 'Your first dental visit: what to expect, what to bring and how decisions are made.'),
  '/gallery': m('Gallery', 'Educational dental visualisations created for this website.'),
  '/resources': m('Dental journal', 'Plain-language dental education articles.'),
  '/faqs': m('Questions', 'Answers about appointments, implants, root canals, cosmetic and children’s dentistry.'),
  '/contact': m('Contact', 'Hospital address, appointment line and directions for Dr. Sona Bhatia in Khar West, Mumbai.'),
  '/book-appointment': m('Request an appointment', 'Contact the hospital outpatient desk to check Dr. Sona Bhatia’s availability in Khar, Mumbai.'),
  '/dental-concerns': m('Dental concerns', 'Start from what you have noticed: pain, missing, discoloured, chipped or sensitive teeth.'),
  '/privacy-policy': m('Privacy policy', 'How appointment request information is handled.'),
  '/terms-of-use': m('Terms of use', 'Terms for using this website.'),
  '/medical-disclaimer': m('Medical disclaimer', 'Website information is educational and not a diagnosis.'),
  '/accessibility': m('Accessibility', 'Our accessibility approach and how to get help.'),
}
published.forEach((t) => (routes[`/treatments/${t.slug}`] = m(t.title, t.short)))
concerns.forEach((c) => (routes[`/dental-concerns/${c.slug}`] = m(c.title, `${c.line} Guidance on when to see a dentist.`)))
articles.forEach((a) => (routes[`/resources/${a.slug}`] = m(a.title, a.excerpt)))

export const isKnownPath = (p: string) => (p.replace(/\/+$/, '') || '/') in routes
