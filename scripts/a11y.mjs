// axe-core (WCAG 2.0-2.2 A/AA) over every route at desktop and mobile sizes.
import AxeBuilder from '@axe-core/playwright'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
const BASE = process.env.BASE || 'http://127.0.0.1:4191'
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
const paths = Object.keys((await vite.ssrLoadModule('/src/routes.ts')).routes)
await vite.close()
const b = await chromium.launch()
const found = {}
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  for (const p of paths) {
    await page.goto(`${BASE}${p}?quality=none`)
    await page.waitForTimeout(250)
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
    for (const v of r.violations) {
      const k = (found[v.id] ??= { impact: v.impact, help: v.help, routes: new Set(), sample: v.nodes[0].target.join(' '), why: v.nodes[0].failureSummary?.slice(0, 260) })
      k.routes.add(`${p} @${w}`)
    }
  }
  await ctx.close()
}
await b.close()
const out = Object.entries(found).map(([id, v]) => ({ id, ...v, routes: [...v.routes] }))
writeFileSync('docs/axe-results.json', JSON.stringify({ routes: paths.length, violations: out }, null, 1))
console.log(paths.length, 'routes;', out.length, 'rule violations')
for (const v of out) console.log(v.id, v.impact, v.routes.length, v.routes[0], '|', v.sample, '|', v.why?.replace(/\n/g, ' '))
