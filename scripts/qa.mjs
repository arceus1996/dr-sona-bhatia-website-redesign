// Browser QA against `npm run preview`.  node scripts/qa.mjs [crawl|shots|gl|a11yflow]
import { chromium } from 'playwright'
import { mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
const BASE = 'http://127.0.0.1:4191'
const only = process.argv[2]
const run = (n) => !only || only === n
const paths = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const fails = []
const check = (ok, msg) => ok || fails.push(msg)
const open = async (opts, path, errors) => {
  const ctx = await browser.newContext(opts)
  const page = await ctx.newPage()
  if (errors) {
    page.on('pageerror', (e) => errors.push(`${path}: ${e.message}`))
    page.on('console', (m) => m.type() === 'error' && !(path === '/nope' && m.text().includes('404')) && errors.push(`${path}: ${m.text().slice(0, 200)}`))
  }
  await page.goto(BASE + path, { waitUntil: 'load' })
  return { ctx, page }
}

if (run('crawl')) {
  const ctx = await browser.newContext({ javaScriptEnabled: false })
  const page = await ctx.newPage()
  const titles = new Set(), descs = new Set(), links = new Set()
  for (const p of paths) {
    const res = await page.goto(BASE + p, { waitUntil: 'domcontentloaded' })
    const d = await page.evaluate(() => ({
      title: document.title, desc: document.querySelector('meta[name=description]')?.content, h1: document.querySelectorAll('h1').length,
      canon: document.querySelector('link[rel=canonical]')?.href, ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent),
      og: ['og:title', 'og:description', 'og:image', 'og:url', 'og:locale'].every((k) => document.querySelector(`meta[property="${k}"]`)),
      tw: document.querySelector('meta[name="twitter:card"]')?.content, main: !!document.querySelector('main'), words: document.querySelector('main')?.textContent.split(/\s+/).length,
      noalt: document.querySelectorAll('img:not([alt])').length, hrefs: [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')),
      levels: [...document.querySelectorAll('main h1,main h2,main h3,main h4')].map((h) => +h.tagName[1]),
    }))
    check(res.status() === 200, `${p} status ${res.status()}`)
    check(d.title && !titles.has(d.title), `${p} title not unique`); titles.add(d.title)
    check(d.desc && !descs.has(d.desc), `${p} description not unique`); descs.add(d.desc)
    check(d.h1 === 1, `${p} h1=${d.h1}`)
    check(d.canon?.endsWith(p), `${p} canonical ${d.canon}`)
    check(d.ld.length === 1 && JSON.parse(d.ld[0])['@graph'].length > 2, `${p} JSON-LD`)
    check(d.og && d.tw === 'summary_large_image', `${p} og/twitter`)
    check(d.main && d.words > 30 && !d.noalt, `${p} content words=${d.words} noalt=${d.noalt}`)
    check(!d.levels.some((l, i) => i && l - d.levels[i - 1] > 1), `${p} heading order ${d.levels.join('')}`)
    d.hrefs.forEach((h) => links.add(h.split('#')[0]))
  }
  for (const h of links) check((await page.request.get(BASE + h)).status() === 200, `broken link ${h}`)
  for (const h of ['/nope', '/treatments/nope', '/models/desktop/nope.glb', '/assets/nope.js']) check((await page.request.get(BASE + h)).status() === 404, `${h} should 404`)
  console.log('crawl:', paths.length, 'routes,', links.size, 'internal links')
  await ctx.close()
}

if (run('shots')) {
  mkdirSync('qa/shots', { recursive: true })
  const routes = ['/', '/about', '/treatments', '/treatments/dental-implants', '/patient-care', '/resources', '/faqs', '/contact', '/book-appointment', '/nope']
  for (const w of [360, 390, 430, 768, 1024, 1440]) {
    for (const p of routes) {
      const errors = [], small = w < 768
      const { ctx, page } = await open({ viewport: { width: w, height: w < 500 ? 800 : w === 768 ? 1024 : 860 }, reducedMotion: 'reduce', isMobile: small, hasTouch: w < 1024 }, p, errors)
      await page.waitForTimeout(150)
      // walk the page so lazy images load
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)) } scrollTo(0, 0) })
      await page.waitForTimeout(250)
      const m = await page.evaluate(() => ({
        over: document.documentElement.scrollWidth - innerWidth,
        wide: [...document.querySelectorAll('main *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 && r.width && !e.closest('.rail,.shelf-rail,.hp,.sr-only,svg') }).slice(0, 3).map((e) => e.className || e.tagName),
        tiny: [...document.querySelectorAll('button,a.btn,nav a,.chip,input:not([type=radio]):not([type=checkbox]),select')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.height < 43.5 || r.width < 43.5) && !e.closest('.hp,.skip') }).slice(0, 4).map((e) => `${e.textContent.trim().slice(0, 20)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`),
        canvases: document.querySelectorAll('canvas').length,
      }))
      check(m.over <= 0 && !m.wide.length, `${w} ${p} overflow ${m.over} ${m.wide}`)
      if (w < 1024) check(!m.tiny.length, `${w} ${p} small targets ${m.tiny.join('; ')}`)
      if (w < 1024) check(m.canvases <= 1, `${w} ${p} canvases ${m.canvases}`)
      errors.forEach((e) => fails.push(`${w} ${e}`))
      await page.screenshot({ path: `qa/shots/${w}${p.replace(/\//g, '_')}.jpg`, type: 'jpeg', quality: 70, fullPage: true })
      await ctx.close()
    }
    console.log('shots', w)
  }
}

if (run('gl')) {
  mkdirSync('qa/gl', { recursive: true })
  for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 860 } }], ['mobile', { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
    const errors = []
    const { ctx, page } = await open(opts, '/', errors)
    // report a capable device so tier routing (not this sandbox's memory) is what gets tested
    await page.addInitScript(() => { Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }) })
    const glbs = []
    page.on('request', (r) => r.url().endsWith('.glb') && glbs.push(r.url().split('/models/')[1]))
    await page.reload()
    await page.mouse.move(10, 10); await page.mouse.wheel(0, 1)
    const live = async (sel) => {
      await page.waitForSelector(`${sel}[data-ready="true"]`, { timeout: 60000 })
      await page.waitForTimeout(1200)
      const buf = await page.locator(`${sel} canvas`).screenshot()
      const s = await sharp(buf).stats()
      check(s.channels.slice(0, 3).some((c) => c.stdev > 12), `${name} ${sel} canvas looks blank`)
    }
    const ids = ['molar', 'implant', 'anatomy', 'arch', 'crown', 'chair', 'mirror', 'morph']
    let max = 0
    for (const m of ids) {
      const sel = `.stage[data-model="${m}"]`
      await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await page.evaluate(() => dispatchEvent(new Event('scroll')))
      try { await live(sel) } catch (e) { fails.push(`${name} ${m} never went live: ${e.message.split('\n')[0]}`) }
      max = Math.max(max, await page.locator('canvas').count())
      await page.screenshot({ path: `qa/gl/${name}-${m}.jpg`, type: 'jpeg', quality: 70 })
    }
    // reverse scroll returns to the first exhibit
    await page.evaluate(() => scrollTo(0, 0))
    try { await live('.stage[data-model="molar"]') } catch { fails.push(`${name} molar not live after reverse scroll`) }
    check(name !== 'mobile' || max <= 1, `mobile had ${max} live canvases`)
    check(name !== 'mobile' || !glbs.some((g) => g.startsWith('desktop/')), 'mobile requested desktop GLB')
    check(name !== 'desktop' || glbs.some((g) => g.startsWith('desktop/')), 'desktop did not request desktop GLB')
    console.log(name, 'max canvases', max, 'glb tiers', [...new Set(glbs.map((g) => g.split('/')[0]))].join())
    errors.forEach((e) => fails.push(`${name} ${e}`))
    await ctx.close()
  }
  {
    const errors = []
    const { ctx, page } = await open({ viewport: { width: 1440, height: 860 } }, '/?quality=none', errors)
    await page.waitForTimeout(1500)
    check(await page.evaluate(() => document.documentElement.dataset.quality === 'none' && !document.querySelector('canvas') && getComputedStyle(document.querySelector('.stage-poster')).opacity === '1'), 'quality=none fallback')
    await page.screenshot({ path: 'qa/gl/none.jpg', type: 'jpeg', quality: 70 })
    errors.forEach((e) => fails.push(e)); await ctx.close()
  }
  {
    const { ctx, page } = await open({ viewport: { width: 1440, height: 860 }, reducedMotion: 'reduce' }, '/')
    await page.waitForTimeout(1500)
    await page.evaluate(() => scrollTo(0, 600)); await page.waitForTimeout(400)
    check(await page.evaluate(() => !document.querySelector('.is-pinned') && !document.documentElement.classList.contains('lenis') && !document.querySelector('.hero-wall').style.clipPath), 'reduced motion still pins, smooths or scrubs')
    await ctx.close()
  }
}

if (run('a11yflow')) {
  const { ctx, page } = await open({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true }, '/')
  await page.keyboard.press('Tab')
  check(await page.evaluate(() => document.activeElement.classList.contains('skip')), 'first tab is not skip link')
  await page.getByRole('button', { name: 'Open menu' }).click()
  check(await page.evaluate(() => document.getElementById('main').inert), 'main not inert with menu open')
  await page.screenshot({ path: 'qa/shots/menu.jpg', type: 'jpeg', quality: 70 })
  await page.keyboard.press('Escape')
  check(await page.evaluate(() => document.activeElement.classList.contains('burger') && !document.getElementById('main').inert), 'menu escape/focus')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.locator('#mobile-menu').getByRole('link', { name: 'Gallery' }).click()
  await page.waitForURL('**/gallery'); await page.waitForTimeout(700)
  check((await page.title()).startsWith('Gallery'), 'client navigation title')
  await page.locator('.gallery button').first().click()
  check(await page.locator('dialog[open]').count() === 1, 'dialog did not open')
  await page.keyboard.press('Escape'); await page.waitForTimeout(200)
  check(await page.locator('dialog[open]').count() === 0, 'dialog did not close')
  await page.goBack(); await page.waitForTimeout(600)
  check(new URL(page.url()).pathname === '/', 'back button')
  await ctx.close()
}

await browser.close()
console.log(fails.length ? `${fails.length} FAILURES\n` + fails.join('\n') : 'all checks passed')
