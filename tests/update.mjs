import { createServer as secureServer } from 'node:https'
import { createServer as localServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { createHash, X509Certificate } from 'node:crypto'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { chromium, webkit, devices } from 'playwright'

const base = process.env.APP_BASE || '/herramientas/incomeweave/'
const sw = await readFile('dist/sw.js', 'utf8')
const files = JSON.parse(sw.match(/const PRECACHE_URLS = (\[[\s\S]*?\]);/)[1])
const assets = new Map()
for (const file of files)
  assets.set(
    file,
    await readFile('dist/' + (file.slice(base.length) || 'index.html')),
  )
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
}
const secure = !!(process.env.TEST_CERT && process.env.TEST_KEY)
const server = secure
  ? secureServer({
      key: await readFile(process.env.TEST_KEY),
      cert: await readFile(process.env.TEST_CERT),
    })
  : localServer()
const originalHtml = assets.get(base).toString()
let revision = 0
function release() {
  const index = originalHtml.replace(
    '<head>',
    '<head><meta name="build" content="' + ++revision + '">',
  )
  const hash = createHash('sha256').update(index).digest('hex')
  assets.set(base, Buffer.from(index))
  assets.set(base + 'sw.js', Buffer.from(sw.replace(/[0-9a-f]{64}/, hash)))
}
server.on('request', (req, res) => {
  const file = assets.get(req.url)
  if (!file) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, {
    'Content-Type': types[extname(req.url)] || 'text/html; charset=UTF-8',
    'Cache-Control': 'no-cache',
  })
  res.end(file)
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const url =
  (secure ? 'https' : 'http') + '://127.0.0.1:' + server.address().port + base
async function check(engine, profile, label) {
  const args = []
  if (secure && engine === chromium) {
    const pub = new X509Certificate(await readFile(process.env.TEST_CERT))
      .publicKey
    const spki = createHash('sha256')
      .update(pub.export({ type: 'spki', format: 'der' }))
      .digest('base64')
    args.push('--ignore-certificate-errors-spki-list=' + spki)
  }
  const browser = await engine.launch({ args })
  try {
    const context = await browser.newContext({
      ...profile,
      locale: 'en-CA',
      ignoreHTTPSErrors: secure,
    })
    const page = await context.newPage()
    const errors = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.warn(msg.text())
    })
    page.on('requestfailed', (req) => console.warn(req.url(), req.failure()))
    console.log(label, url)
    page.on('pageerror', (e) => errors.push(e.message))
    release()
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.locator('h1').waitFor()
    await page.waitForFunction(() =>
      Boolean(navigator.serviceWorker?.controller),
    )
    const active = await page.evaluate(
      async () => (await navigator.serviceWorker.ready).scope,
    )
    assert.equal(active, url)
    assert.equal(await page.locator('.update').count(), 0)
    await page.locator('[role=switch]:visible').first().click()
    const original = revision
    const another = await context.newPage()
    await another.goto(url, { waitUntil: 'networkidle' })
    await another.locator('nav button').nth(1).click()
    await page.bringToFront()
    await context.setOffline(true)
    release()
    await context.setOffline(false)
    await page.locator('.update').waitFor()
    assert.equal(
      await page.locator('meta[name=build]').getAttribute('content'),
      String(original),
    )
    assert.equal(
      await page
        .locator('[role=switch]:visible')
        .first()
        .getAttribute('aria-checked'),
      'false',
    )
    for (const [locale, button] of [
      ['en-CA', 'Reload'],
      ['es-MX', 'Recargar'],
      ['fr-CA', 'Recharger'],
    ]) {
      await page.locator('#language').selectOption(locale)
      await page.getByRole('button', { name: button, exact: true }).waitFor()
    }
    await page.screenshot({
      path: 'output/playwright/update-' + label + '.png',
    })
    await Promise.all([
      page.waitForEvent('load'),
      page.getByRole('button', { name: 'Recharger', exact: true }).click(),
    ])
    await page.locator('html[lang=fr-CA] .mv-root').waitFor()
    assert.equal(
      await page.locator('meta[name=build]').getAttribute('content'),
      String(revision),
    )
    assert.equal(await page.locator('.update').count(), 0)
    assert.equal(
      await another.locator('meta[name=build]').getAttribute('content'),
      String(original),
    )
    assert.equal(await another.locator('.idea').count(), 7)
    await context.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.locator('.mv-root').waitFor()
    assert.equal(
      await page.locator('meta[name=build]').getAttribute('content'),
      String(revision),
    )
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      label,
      secure ? 'HTTPS' : 'localhost',
      'v' +
        original +
        ' to v' +
        revision +
        ', trilingual automatic notification, reload, offline startup, other tab unchanged',
    )
  } finally {
    await browser.close()
  }
}
try {
  await check(chromium, {}, 'desktop')
  await check(chromium, devices['Pixel 5'], 'pixel')
  await check(webkit, devices['iPhone 13'], 'iphone')
} finally {
  server.close()
}
