// Walks the multi-step request form (needs `VITE_APPOINTMENT_ENDPOINT=/api/appointment vite --port 5198`).
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })).newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
let status = 500
await page.route('**/api/appointment', (r) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ accepted: status === 200 }) }))
await page.goto('http://127.0.0.1:5198/?quality=none')
await page.locator('.dock a[href="/book-appointment"]').click()
await page.locator('form').waitFor()
const axe = async (label) => { const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze(); if (r.violations.length) errors.push(label + ': ' + r.violations.map((v) => v.id).join()) }
const next = () => page.locator('form button[type=submit]').click()
await next(); if (!(await page.locator('.err').count())) errors.push('no validation on empty step')
await axe('step1'); await page.locator('.choice', { hasText: 'Dental concern' }).locator('input').check(); await next()
await page.locator('input[type=date]').fill(new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10))
await page.locator('select[name=time]').selectOption('Morning'); await axe('step2'); await next()
await page.locator('input[name=name]').fill('Test Person'); await page.locator('input[name=phone]').fill('9820012345'); await axe('step3')
await page.screenshot({ path: 'public/_form.jpg', type: 'jpeg', quality: 75, fullPage: true }); await next()
await page.locator('input[name=consent]').check(); await axe('step4'); await next()
await page.getByRole('alert').waitFor(); status = 200; await next()
await page.getByText('Request received.').waitFor()
console.log(errors.length ? errors.join('\n') : 'form: validation, failure, acceptance and axe all passed')
await browser.close()
