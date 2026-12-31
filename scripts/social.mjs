// Renders public/images/social.jpg (1200x630) from the current identity: node scripts/social.mjs
import { chromium } from 'playwright'
import { readFileSync, readdirSync } from 'node:fs'
const b64 = (p, t) => `data:${t};base64,${readFileSync(p).toString('base64')}`
const font = (pkg, name) => { const d = `node_modules/@fontsource-variable/${pkg}/files/`; return b64(d + readdirSync(d).find((f) => f === `${name}-latin-wght-normal.woff2`), 'font/woff2') }
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(`<style>
@font-face{font-family:D;src:url(${font('bricolage-grotesque', 'bricolage-grotesque')});font-weight:200 800}
@font-face{font-family:B;src:url(${font('figtree', 'figtree')});font-weight:300 900}
body{margin:0;width:1200px;height:630px;background:#f1f7f3;display:grid;place-items:center}
main{position:relative;width:1172px;height:602px;border-radius:32px;background:#0a6b4e;overflow:hidden;color:#fff}
h1{position:absolute;left:56px;top:120px;width:660px;margin:0;font:760 88px/0.98 D;letter-spacing:-.025em}
p{position:absolute;left:58px;bottom:54px;margin:0;font:600 30px B}
p b{display:block;color:#c8f3d8;font-weight:500;margin-top:6px}
img{position:absolute;right:-20px;top:12px;height:578px}
</style><main><h1>Gentle, precise dentistry in Khar.</h1><p>Dr. Sona Bhatia<b>Dental Surgeon, BDS (Mumbai)</b></p><img src="${b64('public/posters/molar.webp', 'image/webp')}"></main>`)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: 'public/images/social.jpg', type: 'jpeg', quality: 88 })
await browser.close()
