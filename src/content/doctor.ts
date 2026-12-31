// Every practitioner fact shown on the site comes from this file.
// `confirmed: false` items are NOT rendered until Dr. Bhatia verifies them.
export type Fact = { label: string; value: string; confirmed: boolean; source: string }

export const doctor = {
  name: 'Dr. Sona Bhatia',
  firstName: 'Dr. Sona',
  lastName: 'Bhatia',
  role: 'Dental Surgeon',
  city: 'Mumbai',
  qualification: 'BDS (Mumbai)',
  // Set to an image path (e.g. '/images/dr-bhatia.jpg') once an authorised photograph is supplied.
  portrait: '' as string,
}

export const facts: Fact[] = [
  { label: 'Qualification', value: 'Bachelor of Dental Surgery (BDS), Mumbai', confirmed: true, source: 'Public practitioner directories (Practo, Lybrate, LogintoHealth)' },
  { label: 'Hospital listing', value: 'P. D. Hinduja Hospital, Khar — consultant schedule', confirmed: true, source: 'Hinduja Khar consultant schedule (first party)' },
  { label: 'Languages', value: 'English, Hindi', confirmed: true, source: 'Public practitioner directories' },
  { label: 'Dental college', value: 'Nair Hospital Dental College, Mumbai (1998)', confirmed: false, source: 'Practo / Lybrate' },
  { label: 'Registration', value: 'Maharashtra State Dental Council, A-7017', confirmed: false, source: 'Practo / Justdial' },
  { label: 'Membership', value: 'Indian Dental Association', confirmed: false, source: 'LogintoHealth' },
  { label: 'Earlier association', value: 'Fortis Hospital, Mulund', confirmed: false, source: 'LogintoHealth' },
]

export const publicFacts = facts.filter((f) => f.confirmed)

export const interests = [
  'General dentistry', 'Cosmetic dentistry', 'Smile designing', 'Teeth whitening', 'Dental implants',
  'Prosthetic dental work', 'Rotary endodontics', 'Paediatric dental care', 'Dental surgery',
]

export const practice = {
  name: 'P. D. Hinduja Hospital & Medical Research Centre — Khar Facility',
  street: '724, 11th Road, Khar West',
  city: 'Mumbai',
  postalCode: '400052',
  phone: '022-45108989',
  phoneAlt: '022-61548989',
  email: 'info.khar@hindujahospital.com',
  phoneNote: 'Hospital outpatient appointment line. Please ask for Dr. Sona Bhatia and confirm her current consulting days.',
  maps: 'https://www.google.com/maps/search/?api=1&query=P.D.+Hinduja+Hospital+Khar+724+11th+Road+Khar+West+Mumbai+400052',
  source: 'https://khar.hindujahospital.com/contact-us-helpline/',
}
export const tel = (p: string) => 'tel:+91' + p.replace(/\D/g, '').replace(/^0/, '')
