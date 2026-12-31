// Serverless handler (Web Request/Response: Vercel, Netlify, Cloudflare).
// Forwards a validated request to APPOINTMENT_WEBHOOK_URL. Nothing is logged or stored here.
import { validate, type Request as Appointment } from '../src/lib/appointment'

declare const process: { env: Record<string, string | undefined> }

// Best-effort, per-instance limits. Use a shared store (e.g. Redis) in production.
const hits = new Map<string, number[]>()
const seen = new Map<string, number>()
const reply = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return reply(405, { accepted: false })
  const origin = req.headers.get('origin')
  if (process.env.SITE_ORIGIN && origin !== process.env.SITE_ORIGIN) return reply(403, { accepted: false })
  if (!req.headers.get('content-type')?.includes('application/json')) return reply(415, { accepted: false })

  const now = Date.now()
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown'
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 600_000)
  if (recent.length >= 5) return reply(429, { accepted: false })
  hits.set(ip, [...recent, now])

  const raw = await req.text()
  if (raw.length > 2000) return reply(413, { accepted: false })
  let data: Appointment
  try { data = JSON.parse(raw) } catch { return reply(400, { accepted: false }) }
  if (data.website) return reply(400, { accepted: false }) // honeypot
  const errors = validate(data)
  if (Object.keys(errors).length) return reply(422, { accepted: false, errors })

  const key = req.headers.get('idempotency-key')?.slice(0, 64)
  if (key && seen.has(key)) return reply(200, { accepted: true, duplicate: true })

  const hook = process.env.APPOINTMENT_WEBHOOK_URL
  if (!hook) return reply(503, { accepted: false })
  const { reason, date, time, name, phone, email, method } = data
  const res = await fetch(hook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.APPOINTMENT_WEBHOOK_TOKEN ?? ''}` },
    body: JSON.stringify({ reason, date, time, name, phone, email, method, consentAt: new Date().toISOString() }),
  }).catch(() => null)
  if (!res?.ok) return reply(502, { accepted: false })
  if (key) seen.set(key, now)
  return reply(200, { accepted: true })
}
