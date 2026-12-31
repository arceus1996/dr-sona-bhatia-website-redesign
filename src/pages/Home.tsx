import { useRef } from 'react'
import Stage from '../three/Stage'
import type { Controls } from '../three/meta'
import { useMedia, useScrub } from '../lib/motion'
import { Accordion, ArticleCard, Btn } from '../components/ui'
import Portrait from '../components/Portrait'
import { publicFacts } from '../content/doctor'
import { articles, faqs } from '../content/library'
import { published } from '../content/treatments'
import { asset, Link } from '../router'
import ImplantStory from '../scenes/Implant'
import Cutaway from '../scenes/Cutaway'
import ConcernArch from '../scenes/Concerns'
import Restore from '../scenes/Restore'
import Visit from '../scenes/Visit'
import Tray from '../scenes/Tray'
import Closing from '../scenes/Closing'
import { useRail } from '../scenes/rail'

const FAQ = [faqs[0].items[0], faqs[2].items[0], faqs[3].items[0], faqs[8].items[0]]

function Hero() {
  const root = useRef<HTMLElement>(null)
  const wall = useRef<HTMLDivElement>(null)
  const art = useRef<HTMLDivElement>(null)
  const controls = useRef<Controls>({ yaw: 0, pitch: 0, dragging: false })
  const motion = useMedia('(prefers-reduced-motion: no-preference)')
  // The wall recedes and the molar turns as the page leaves the opening.
  useScrub(root, (p) => {
    controls.current.yaw = p * 2.6
    controls.current.pitch = p * 0.35
    if (wall.current) wall.current.style.clipPath = `inset(${p * 7}% ${p * 9}% ${p * 12}% ${p * 9}% round ${28 + p * 120}px)`
    if (art.current) art.current.style.transform = `translate3d(0, ${p * 9}%, 0) scale(${1 - p * 0.12})`
  }, motion, 'top 64px', 'bottom 20%')
  return (
    <section ref={root} className="hero">
      <div ref={wall} className="hero-wall" />
      <div ref={art} className="hero-art">
        <Stage model="molar" controlsRef={controls} priority drag className="hero-stage" label="A ceramic-white lower molar with two roots, 3D illustration" />
      </div>
      <div className="hero-copy">
        <h1>Gentle, precise dentistry <span>in Khar, Mumbai</span></h1>
        <p>Dr. Sona Bhatia, dental surgeon, BDS (Mumbai). Your options are explained before anything begins.</p>
        <div className="actions">
          <Btn to="/book-appointment">Book a visit</Btn>
          <Btn to="/treatments" kind="line">See treatments</Btn>
        </div>
      </div>
    </section>
  )
}

function Rail() {
  const rail = useRail(() => {})
  const move = (d: number) => rail.ref.current?.scrollBy({ left: d * rail.ref.current.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  return (
    <section className="section shelf" aria-labelledby="shelf-h">
      <div className="wrap shelf-head">
        <h2 id="shelf-h" className="h-sec">Care for every stage.</h2>
        <div className="shelf-ctl">
          <Link to="/treatments" className="ulink">All {published.length} treatments</Link>
          <button type="button" className="chip" onClick={() => move(-1)} aria-label="Previous treatments">←</button>
          <button type="button" className="chip" onClick={() => move(1)} aria-label="More treatments">→</button>
        </div>
      </div>
      <ul ref={rail.ref} className="shelf-rail">
        {published.map((t) => (
          <li key={t.slug}>
            <Link to={`/treatments/${t.slug}`}>
              <span className="shelf-art"><img src={asset(`posters/sm/${t.model}.webp`)} alt="" loading="lazy" width="400" height="400" /></span>
              <h3>{t.title}</h3>
              <p>{t.short}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />

      <section className="section wrap meet" aria-labelledby="meet-h">
        <div data-reveal>
          <h2 id="meet-h" className="h-giant">Listen first. Then treat.</h2>
          <p className="lead">From a child’s first check-up to replacing a missing tooth, it starts with what you have noticed and what fits your life.</p>
          <dl className="facts">
            {publicFacts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
          </dl>
          <Link to="/about" className="ulink">About Dr. Bhatia</Link>
        </div>
        <Portrait />
      </section>

      <ImplantStory link />
      <Cutaway link />
      <ConcernArch />
      <Restore link />
      <Rail />
      <Visit link />
      <Tray />

      <section className="section wrap read" aria-labelledby="read-h">
        <div>
          <h2 id="read-h" className="h-sec">Know before you go.</h2>
          <Accordion items={FAQ} />
          <Link to="/faqs" className="ulink">All questions</Link>
        </div>
        <div className="read-stories">
          {[articles[1], articles[5], articles[0]].map((a) => <ArticleCard key={a.slug} a={a} />)}
          <Link to="/resources" className="ulink">The whole journal</Link>
        </div>
      </section>

      <Closing />
    </>
  )
}
