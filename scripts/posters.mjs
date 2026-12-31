// Re-renders public/posters from the live three.js scene so poster -> canvas has no jump.
//   node scripts/posters.mjs            (all 14)
//   node scripts/posters.mjs molar,tray (some)
import { chromium } from 'playwright'
import sharp from 'sharp'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
writeFileSync('capture.html', '<!doctype html><style>html,body{margin:0;background:transparent}#c{position:relative;width:100vw;height:100vh}#c>div{position:absolute!important;inset:0}</style><div id="c"></div><script type="module" src="/capture.tsx"></script>')
writeFileSync('capture.tsx', `import { createRoot } from 'react-dom/client'
import { Suspense } from 'react'
import Live from './src/three/Live'
import { FILL, LIGHT } from './src/three/meta'
import type { Model } from './src/content/treatments'
const m = new URLSearchParams(location.search).get('m') as Model
createRoot(document.getElementById('c')!).render(<Suspense fallback={null}><Live model={m} visible light={LIGHT[m]} fill={FILL[m]} state={{ current: { step: 0, entry: 1, morph: 1 } }} controls={{ current: { yaw: 0, pitch: 0, dragging: false } }} onReady={() => setTimeout(() => (document.title = 'ready'), 1500)} onLost={() => {}} /></Suspense>)
`)
const vite = await createServer({ configFile: false, plugins: [react()], server: { port: 5199, host: '127.0.0.1' } })
await vite.listen()
mkdirSync('public/posters/sm', { recursive: true })
const names = process.argv[2]?.split(',') ?? 'molar implant anatomy arch crown bridge restorative pediatric mirror instruments shade tray chair monogram'.split(' ')
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
for (const m of names) {
  const page = await browser.newPage({ viewport: { width: m === 'chair' ? 1400 : 1200, height: 1200 }, reducedMotion: 'reduce' })
  page.on('pageerror', (e) => console.log(m, e.message))
  await page.goto(`http://127.0.0.1:5199/capture.html?m=${m}&quality=desktop`)
  await page.waitForFunction(() => document.title === 'ready', null, { timeout: 90000 })
  const png = await page.screenshot({ omitBackground: true })
  await sharp(png).webp({ quality: 84, alphaQuality: 90 }).toFile(`public/posters/${m}.webp`)
  await sharp(png).resize({ width: 600 }).webp({ quality: 80, alphaQuality: 88 }).toFile(`public/posters/sm/${m}.webp`)
  console.log('poster', m)
  await page.close()
}
await browser.close()
await vite.close()
rmSync('capture.html'); rmSync('capture.tsx')
