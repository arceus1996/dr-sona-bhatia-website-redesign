// Automatic post-build step. Set the deployment origin before building.
//   VITE_SITE_URL=https://domain npm run build
// Server-renders every route into dist/<route>/index.html with its own metadata,
// and writes sitemap.xml + robots.txt.
import { createServer } from 'vite'
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs'

const site = (process.env.SITE_URL || process.env.VITE_SITE_URL || 'http://127.0.0.1:4191').replace(/\/$/, '')
if ((process.env.VERCEL || process.env.NETLIFY || process.env.PRODUCTION_SITE) && !site.startsWith('https://')) throw Error('Set VITE_SITE_URL to the canonical HTTPS origin')
if (new URL(site).origin !== site || new URL(site).hostname.endsWith('example.com')) throw Error('Invalid canonical origin')
const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, esbuild: { jsx: 'automatic' } })
const { routes } = await vite.ssrLoadModule('/src/routes.ts')
const paths = Object.keys(routes)
const { articles } = await vite.ssrLoadModule('/src/content/library.ts')
const built = new Date().toISOString().slice(0, 10)
// an article's own date, unless it lies in the future relative to this build
const lastmod = (p) => { const d = articles.find((a) => p === `/resources/${a.slug}`)?.date; return d && d < built ? d : built }
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${site}${p}</loc><lastmod>${lastmod(p)}</lastmod></url>`).join('\n')}\n</urlset>\n`)
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`)

if (existsSync('dist/index.html')) {
  // inline the one stylesheet so first paint needs no extra request (style-src allows inline)
  const template = readFileSync('dist/index.html', 'utf8').replace(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/, (_, f) => `<style>${readFileSync('dist' + f, 'utf8')}</style>`)
  const basis = ['desktop', 'mobile', 'low'].flatMap(tier =>
    readdirSync('dist/models/' + tier).filter(file => file.endsWith('.glb'))
      .map(file => 'models/' + tier + '/' + file)
      .filter(path => readFileSync('dist/' + path).includes('KHR_texture_basisu'))
  )
  const files = readdirSync('dist/assets')
  const fonts = files.filter((f) => /^(bricolage-grotesque|figtree)-latin-wght-normal.*woff2$/.test(f))
  const fontLinks = fonts.map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${f}">`).join('\n')
  const chunkOf = { home: 'Home', about: 'About', treatments: 'Treatments', treatment: 'Treatment', 'patient-care': 'PatientCare', gallery: 'Gallery', resources: 'Journal', faqs: 'Faqs', contact: 'Contact', 'book-appointment': 'Book', 'dental-concerns': 'Concerns', legal: 'Legal', 'not-found': 'NotFound' }
  const preload = (page) => files.filter((f) => new RegExp(`^${chunkOf[page]}-[\\w-]{8}\\.js$`).test(f)).map((f) => `<link rel="modulepreload" href="/assets/${f}">`).join('')
  const { render } = await vite.ssrLoadModule('/src/entry-server.tsx')
  const { structuredData } = await vite.ssrLoadModule('/src/lib/seo.ts')
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  const head = (p, m, page) => {
    const image = `${site}/images/social.jpg`
    const tags = [
      ['property', 'og:type', p.startsWith('/resources/') ? 'article' : 'website'], ['property', 'og:site_name', 'Dr. Sona Bhatia'], ['property', 'og:locale', 'en_IN'],
      ['property', 'og:title', m.title], ['property', 'og:description', m.description], ['property', 'og:url', site + p], ['property', 'og:image', image],
      ['property', 'og:image:width', '1200'], ['property', 'og:image:height', '630'], ['property', 'og:image:alt', 'Dr. Sona Bhatia, dental surgeon in Mumbai'],
      ['name', 'twitter:card', 'summary_large_image'], ['name', 'twitter:title', m.title], ['name', 'twitter:description', m.description], ['name', 'twitter:image', image],
    ].map(([k, n, v]) => `<meta ${k}="${n}" content="${esc(v)}">`).join('\n')
    const ld = JSON.stringify(structuredData(p, m, site)).replace(/</g, '\\u003c')
    return (basis.length ? `<meta name="basis-models" content="${esc(basis.join(' '))}">` : '') + `<title>${esc(m.title)}</title>\n<meta name="description" content="${esc(m.description)}">\n${tags}\n<script type="application/ld+json" id="ld">${ld}</script>\n${fontLinks}\n${preload(page)}\n`
  }
  const document = (html, headTags) => template
    .replace(/<title>[^<]*<\/title>/, () => headTags)
    .replace(/<meta name="description"[^>]*>(?=\s*<meta name="theme-color")/, '')
    .replace(/<meta property="og:type"[^>]*>\s*/, '')
    .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`)
  for (const p of paths) {
    const { html, page } = await render(p)
    const dir = `dist${p === '/' ? '' : p}`
    mkdirSync(dir, { recursive: true })
    writeFileSync(`${dir}/index.html`, document(html, head(p, routes[p], page).replace('<title>', `<link rel="canonical" href="${site}${p}">\n<title>`)))
  }
  const missing = await render('/404')
  writeFileSync('dist/404.html', document(missing.html, `<meta name="robots" content="noindex">\n<title>Page not found | Dr. Sona Bhatia</title>\n<meta name="description" content="This page could not be found.">\n${fontLinks}\n${preload('not-found')}`))
  console.log(`prerendered ${paths.length} routes`)
}
await vite.close()
process.exit(0)
