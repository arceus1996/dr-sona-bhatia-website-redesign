// Shared by the browser form and the server handler in api/appointment.ts
export type Request = { reason: string; date: string; time: string; name: string; phone: string; email: string; method: string; consent: boolean; website: string }

export function validate(d: Partial<Request>) {
  const e: Record<string, string> = {}
  const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  if (!s(d.reason) || s(d.reason).length > 60) e.reason = 'Choose what you would like help with.'
  const date = s(d.date)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || date <= new Date().toISOString().slice(0, 10)) e.date = 'Choose a date after today.'
  if (!['Morning', 'Afternoon', 'Evening'].includes(s(d.time))) e.time = 'Choose a time range.'
  if (s(d.name).length < 2 || s(d.name).length > 80) e.name = 'Enter your full name.'
  if (!/^\+?[\d\s-]{8,18}$/.test(s(d.phone))) e.phone = 'Enter a valid telephone number.'
  if ((d.method === 'Email' || s(d.email)) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s(d.email))) e.email = 'Enter a valid email address.'
  if (!['Phone', 'Email'].includes(s(d.method))) e.method = 'Choose a contact method.'
  if (d.consent !== true) e.consent = 'Please give consent so the practice can contact you.'
  return e
}
