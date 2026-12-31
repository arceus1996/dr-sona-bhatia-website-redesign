import type { Meta } from '../routes'
import { doctor, practice } from '../content/doctor'
import { articles, concerns, faqs } from '../content/library'
import { published, treatment } from '../content/treatments'

const SITE = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '') ?? ''
const NAMES: Record<string, string> = { about: 'About', treatments: 'Treatments', 'patient-care': 'Patient care', gallery: 'Gallery', resources: 'Journal', faqs: 'Questions', contact: 'Contact', 'book-appointment': 'Book a visit', 'dental-concerns': 'Dental concerns', 'privacy-policy': 'Privacy policy', 'terms-of-use': 'Terms of use', 'medical-disclaimer': 'Medical disclaimer', accessibility: 'Accessibility' }

/** Verified facts only: no ratings, prices or opening hours. */
export function structuredData(path: string, meta: Meta, origin: string) {
  const url = origin + path
  const id = (s: string) => `${origin}/#${s}`
  const graph: object[] = [
    { '@type': 'WebSite', '@id': id('website'), name: doctor.name, url: origin + '/', inLanguage: 'en-IN' },
    { '@type': 'Person', '@id': id('doctor'), name: doctor.name, jobTitle: doctor.role, url: origin + '/about', knowsLanguage: ['en', 'hi'],
      hasCredential: { '@type': 'EducationalOccupationalCredential', name: 'Bachelor of Dental Surgery (BDS), Mumbai' } },
    { '@type': ['Dentist', 'MedicalClinic'], '@id': id('practice'), name: `${doctor.name}, ${doctor.role}`, url: origin + '/', image: origin + '/images/social.jpg',
      telephone: '+91-22-4510-8989', employee: { '@id': id('doctor') }, hasMap: practice.maps,
      address: { '@type': 'PostalAddress', streetAddress: `${practice.name}, ${practice.street}`, addressLocality: practice.city, addressRegion: 'Maharashtra', postalCode: practice.postalCode, addressCountry: 'IN' } },
  ]
  const parts = path.split('/').filter(Boolean)
  const [section, slug] = parts
  if (parts.length) {
    const crumbs: [string, string][] = [['Home', '/']]
    crumbs.push([NAMES[section] ?? section, '/' + section])
    if (slug) crumbs.push([treatment(slug)?.title ?? concerns.find((c) => c.slug === slug)?.title ?? articles.find((a) => a.slug === slug)?.title ?? slug, path])
    graph.push({ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: origin + u })) })
  }
  const t = section === 'treatments' && slug ? published.find((x) => x.slug === slug) : undefined
  if (t) graph.push({ '@type': 'MedicalProcedure', name: t.title, description: t.overview, url, howPerformed: t.steps.map(([h, d]) => `${h}: ${d}`).join(' '), followup: t.aftercare.join('. ') })
  const qa = path === '/faqs' ? faqs.flatMap((g) => g.items) : t?.faqs
  if (qa) graph.push({ '@type': 'FAQPage', url, mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
  const a = articles.find((x) => path === `/resources/${x.slug}`)
  // Authored by the website: the articles have not been reviewed by Dr. Bhatia, so she is not named as author.
  if (a) graph.push({ '@type': 'Article', headline: a.title, description: meta.description, datePublished: a.date, dateModified: a.date, url, image: origin + '/images/social.jpg',
    author: { '@type': 'Organization', name: `${doctor.name} website`, url: origin + '/' }, citation: a.sources.map(([name, u]) => ({ '@type': 'CreativeWork', name, url: u })) })
  return { '@context': 'https://schema.org', '@graph': graph }
}

/** Keeps the head correct after client-side navigation. */
export function setMeta(path: string, meta?: Meta) {
  const m = meta ?? { title: 'Page not found | Dr. Sona Bhatia', description: 'This page could not be found.' }
  const origin = SITE || location.origin
  document.title = m.title
  const set = (sel: string, tag: 'meta' | 'link', attrs: Record<string, string>) => {
    let el = document.head.querySelector(sel)
    if (!el) { el = document.createElement(tag); document.head.appendChild(el) }
    Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v))
  }
  set('meta[name="description"]', 'meta', { name: 'description', content: m.description })
  for (const [k, v] of [['og:title', m.title], ['og:description', m.description], ['og:url', origin + path]]) set(`meta[property="${k}"]`, 'meta', { property: k, content: v })
  for (const [k, v] of [['twitter:title', m.title], ['twitter:description', m.description]]) set(`meta[name="${k}"]`, 'meta', { name: k, content: v })
  if (meta) document.head.querySelector('meta[name="robots"]')?.remove()
  else set('meta[name="robots"]', 'meta', { name: 'robots', content: 'noindex' })
  set('link[rel="canonical"]', 'link', { rel: 'canonical', href: origin + path })
  let ld = document.getElementById('ld')
  if (!ld) { ld = document.createElement('script'); ld.id = 'ld'; ld.setAttribute('type', 'application/ld+json'); document.head.appendChild(ld) }
  ld.textContent = JSON.stringify(structuredData(path, m, origin))
}
