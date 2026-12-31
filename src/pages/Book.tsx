import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Btn, Crumbs, PageHead } from '../components/ui'
import Stage from '../three/Stage'
import { Link } from '../router'
import { practice, tel } from '../content/doctor'
import { validate, type Request } from '../lib/appointment'

const ENDPOINT = import.meta.env.VITE_APPOINTMENT_ENDPOINT as string | undefined
const REASONS = ['General consultation', 'Dental concern', 'Cosmetic consultation', 'Dental implant consultation', 'Children’s dental care', 'Other']
const STEPS = ['Reason', 'Date & time', 'Your details', 'Review']
const empty: Request = { reason: '', date: '', time: '', name: '', phone: '', email: '', method: 'Phone', consent: false, website: '' }

export default function Book() {
  if (ENDPOINT) return <RequestForm />
  return (
    <PageHead crumbs={[['Appointments']]} title="Arrange a visit." lead="Call the outpatient desk at P. D. Hinduja Hospital, Khar. Ask whether Dr. Sona Bhatia is currently consulting there and confirm a time before travelling."
      stage={{ model: 'chair', label: 'Dental chair illustration', drag: false }}>
      <div className="actions">
        <Btn href={tel(practice.phone)}>Call {practice.phone}</Btn>
        <Btn href={tel(practice.phoneAlt)} kind="line">{practice.phoneAlt}</Btn>
      </div>
      <p><Link to="/contact" className="ulink">Hospital details and directions</Link></p>
    </PageHead>
  )
}
function RequestForm() {
  const [step, setStep] = useState(0)
  const [d, setD] = useState<Request>(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'accepted' | 'demo' | 'error'>('idle')
  const lock = useRef(false)
  const head = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const idem = useRef(crypto.randomUUID?.() ?? String(Date.now()))
  const min = new Date(Date.now() + 864e5).toISOString().slice(0, 10)

  useEffect(() => { if (moved.current) head.current?.focus(); moved.current = true }, [step, status])

  const set = <K extends keyof Request>(k: K, v: Request[K]) => setD((x) => ({ ...x, [k]: v }))
  const fields = [['reason'], ['date', 'time'], ['name', 'phone', 'email', 'method'], ['consent']]
  const check = () => {
    const all = validate(d)
    const here = Object.fromEntries(Object.entries(all).filter(([k]) => fields[step].includes(k)))
    setErrors(here)
    const first = Object.keys(here)[0]
    if (first) setTimeout(() => document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(), 0)
    return !first
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!check()) return
    if (step < 3) return setStep(step + 1)
    if (lock.current) return
    lock.current = true
    setStatus('sending')
    if (!ENDPOINT) { setStatus('demo'); lock.current = false; return }
    try {
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idem.current }, body: JSON.stringify(d), signal: AbortSignal.timeout(15000) })
      const body = await r.json().catch(() => ({}))
      // success only when the backend explicitly accepted the request
      if (!r.ok || body.accepted !== true) throw new Error('rejected')
      setStatus('accepted')
    } catch {
      setStatus('error')
    }
    lock.current = false
  }
  const Err = ({ k }: { k: string }) => (errors[k] ? <p id={`e-${k}`} className="err">{errors[k]}</p> : null)
  const a = (k: string) => ({ name: k, 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `e-${k}` : undefined })
  const done = status === 'accepted' || status === 'demo'

  return (
    <>
      <section className="section wrap split book">
        <div>
          <Crumbs items={[['Request an appointment']]} />
          <h1 className="h-long">Request an appointment.</h1>
          <p className="mt-5 max-w-md">This sends a <strong>request</strong>. Your appointment is confirmed only when the practice contacts you.</p>
          <p className="mt-3">Prefer to call? <a className="ulink" href={tel(practice.phone)}>{practice.phone}</a></p>
          <div className="tray-well"><Stage model="pediatric" label="A ceramic primary molar" /></div>
        </div>
        <div className="form-card">
          {!ENDPOINT && <p className="notice mb-6" role="note"><strong>Development mode.</strong> No appointment service is configured, so nothing you enter is sent or stored. To book now, call the hospital.</p>}
          {done ? (
            <div role="status">
              <h2 ref={head} tabIndex={-1} className="h-sec">{status === 'accepted' ? 'Request received.' : 'Not sent.'}</h2>
              <p className="mt-4">{status === 'accepted' ? 'This is not yet a confirmed appointment. The practice will contact you to confirm.' : 'Your details passed validation, but this is development mode and nothing was transmitted. Please call the hospital to arrange your visit.'}</p>
              <p className="mt-4"><a className="btn btn-go" href={tel(practice.phone)}>Call {practice.phone}</a></p>
              <button type="button" className="ulink" onClick={() => { setD(empty); setStep(0); setStatus('idle') }}>Start over</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <ol className="stepper" aria-label="Progress">{STEPS.map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} data-done={i < step}>{s}</li>)}</ol>
              <h2 ref={head} tabIndex={-1} className="h-item">{['What would you like help with?', 'When suits you?', 'How can we reach you?', 'Review your request'][step]}</h2>
              {step === 0 && <fieldset aria-describedby={errors.reason ? 'e-reason' : undefined}><legend className="sr-only">Reason</legend><div className="grid sm:grid-cols-2 gap-3">{REASONS.map((r) => <label key={r} className="choice"><input type="radio" name="reason" checked={d.reason === r} onChange={() => set('reason', r)} /><span>{r}</span></label>)}</div><Err k="reason" /></fieldset>}
              {step === 1 && <div className="space-y-5">
                <label className="field">Preferred date<input type="date" min={min} value={d.date} onChange={(e) => set('date', e.target.value)} {...a('date')} /></label><Err k="date" />
                <label className="field">Preferred time range<select value={d.time} onChange={(e) => set('time', e.target.value)} {...a('time')}><option value="">Select…</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></label><Err k="time" />
              </div>}
              {step === 2 && <div className="space-y-5">
                <label className="field">Full name<input autoComplete="name" value={d.name} maxLength={80} onChange={(e) => set('name', e.target.value)} {...a('name')} /></label><Err k="name" />
                <label className="field">Telephone number<input type="tel" autoComplete="tel" inputMode="tel" value={d.phone} maxLength={20} onChange={(e) => set('phone', e.target.value)} {...a('phone')} /></label><Err k="phone" />
                <label className="field">Email {d.method === 'Email' ? '' : '(optional)'}<input type="email" autoComplete="email" value={d.email} maxLength={120} onChange={(e) => set('email', e.target.value)} {...a('email')} /></label><Err k="email" />
                <label className="field">Preferred contact method<select value={d.method} onChange={(e) => set('method', e.target.value)} name="method"><option>Phone</option><option>Email</option></select></label>
                <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={d.website} onChange={(e) => set('website', e.target.value)} /></label>
              </div>}
              {step === 3 && <>
                <dl className="facts">{([['Help with', d.reason], ['Date', d.date], ['Time', d.time], ['Name', d.name], ['Phone', d.phone], ['Email', d.email || '—'], ['Contact by', d.method]] as const).map(([k, v]) => <div key={k} ><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                <label className="consent mt-6"><input type="checkbox" checked={d.consent} onChange={(e) => set('consent', e.target.checked)} {...a('consent')} /><span>I agree that these details may be used to contact me about this request, as described in the <Link to="/privacy-policy" className="ulink">privacy policy</Link>.</span></label><Err k="consent" />
              </>}
              {status === 'error' && <p className="err mt-4" role="alert">The request could not be delivered. Nothing has been booked. Please try again or call {practice.phone}.</p>}
              <div className="mt-8 flex justify-between gap-3">
                {step > 0 ? <button type="button" className="btn btn-line" onClick={() => { setStep(step - 1); setStatus('idle') }}>Back</button> : <span />}
                <button type="submit" className="btn btn-go" disabled={status === 'sending'}>{step < 3 ? 'Continue' : status === 'sending' ? 'Sending…' : 'Send request'}</button>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  )
}
