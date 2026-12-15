import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, devices, webkit } from 'playwright'

const projectDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
)
const distDirectory = path.join(projectDirectory, 'dist')
const requestedBase = process.env.APP_BASE || '/herramientas/incomeweave/'
const base = normalizeBase(requestedBase)
const cachePrefix = `incomeweave-${createHash('sha256').update(base).digest('hex').slice(0, 12)}-`
const locales = [
  ['en-CA', 'Income streams map'],
  ['es-MX', 'Mapa de fuentes de ingresos'],
  ['fr-CA', 'Carte des sources de revenus'],
]
const iconSizes = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['maskable-512.png', 512],
  ['apple-touch-icon.png', 180],
]

function normalizeBase(value) {
  const segments = value.replaceAll('\\', '/').split('/').filter(Boolean)
  assert.equal(
    segments.some((segment) => segment === '.' || segment === '..'),
    false,
    'APP_BASE no admite rutas relativas',
  )
  return segments.length === 0 ? '/' : `/${segments.join('/')}/`
}

function isAllowedAppAsset(pathname) {
  if (pathname === base) return true
  if (pathname.startsWith(`${base}assets/`)) return true
  return [
    'en-CA.webmanifest',
    'es-MX.webmanifest',
    'fr-CA.webmanifest',
    'mark.svg',
    'icon-192.png',
    'icon-512.png',
    'maskable-512.png',
    'apple-touch-icon.png',
  ].some((file) => pathname === `${base}${file}`)
}

async function verifyBuildOutput() {
  const indexPath = path.join(distDirectory, 'index.html')
  const indexHtml = await readFile(indexPath, 'utf8')
  assert.ok(
    indexHtml.trim().length > 0,
    'dist/index.html debe existir y tener contenido',
  )

  const iconSvg = await readFile(path.join(distDirectory, 'mark.svg'), 'utf8')
  assert.match(
    iconSvg,
    /<svg[^>]+fill="none"/i,
    'mark.svg debe conservar transparencia',
  )
  for (const [filename, expectedSize] of iconSizes) {
    const png = await readFile(path.join(distDirectory, filename))
    assert.equal(
      png.toString('hex', 0, 8),
      '89504e470d0a1a0a',
      `${filename} debe ser PNG`,
    )
    assert.equal(
      png.readUInt32BE(16),
      expectedSize,
      `${filename} debe tener ancho ${expectedSize}`,
    )
    assert.equal(
      png.readUInt32BE(20),
      expectedSize,
      `${filename} debe tener alto ${expectedSize}`,
    )
  }

  for (const [locale, description] of locales) {
    const manifest = JSON.parse(
      await readFile(path.join(distDirectory, `${locale}.webmanifest`), 'utf8'),
    )
    assert.equal(manifest.id, base, `${locale} debe compartir el id estable`)
    assert.equal(manifest.name, 'IncomeWeave')
    assert.equal(manifest.start_url, base)
    assert.equal(manifest.scope, base)
    assert.equal(manifest.display, 'standalone')
    assert.equal(manifest.lang, locale)
    assert.equal(manifest.description, description)
    assert.ok(
      manifest.icons.some(
        (icon) =>
          icon.src === `${base}maskable-512.png` && icon.purpose === 'maskable',
      ),
    )
  }

  const worker = await readFile(path.join(distDirectory, 'sw.js'), 'utf8')
  assert.doesNotMatch(
    worker,
    /https?:\/\//i,
    'el service worker no debe incluir URLs externas',
  )
  assert.match(
    worker,
    new RegExp(`const CACHE_NAME = "${cachePrefix}[a-f0-9]{64}";`),
  )
  const precacheMatch = worker.match(
    /const PRECACHE_URLS = (\[[\s\S]*?\]);\nconst PRECACHE_SET/,
  )
  assert.ok(
    precacheMatch,
    'el service worker debe declarar su lista de precarga',
  )
  const precacheUrls = JSON.parse(precacheMatch[1])
  assert.ok(
    precacheUrls.includes(base),
    'la ruta de la app debe estar precargada',
  )

  const digest = createHash('sha256')
  for (const publicPath of precacheUrls) {
    assert.ok(
      publicPath.startsWith(base),
      `ruta precargada fuera del alcance: ${publicPath}`,
    )
    assert.equal(
      new URL(publicPath, 'https://incomeweave.invalid').search,
      '',
      'la precarga no debe incluir query de datos',
    )
    const relativePath = publicPath.slice(base.length)
    const diskPath = relativePath
      ? path.join(distDirectory, ...relativePath.split('/'))
      : indexPath
    const contents = await readFile(diskPath)
    digest.update(publicPath)
    digest.update(Buffer.from([0]))
    digest.update(contents)
    digest.update(Buffer.from([0]))
  }
  assert.ok(
    worker.includes(
      `const CACHE_NAME = "${cachePrefix}${digest.digest('hex')}";`,
    ),
    'la caché debe versionarse con el SHA-256 de los recursos precargados',
  )
  assert.equal(
    (worker.match(/self\.skipWaiting\(\)/g) ?? []).length,
    1,
    'skipWaiting solo debe existir para la orden explícita',
  )
  assert.match(worker, /event\.data\?\.type !== UPDATE_MESSAGE/)
  assert.match(worker, /await self\.clients\.claim\(\)/)
  assert.match(worker, /new Request\(url, \{ cache: 'reload' \}\)/)
  assert.match(worker, /ignoreVary: true/)

  const pwaClient = await readFile(
    path.join(projectDirectory, 'src', 'pwa.ts'),
    'utf8',
  )
  assert.match(pwaClient, /updatePollIntervalMs = 60 \* 60 \* 1000/)
  assert.match(pwaClient, /addEventListener\('visibilitychange'/)
  assert.match(pwaClient, /addEventListener\('pageshow'/)
  assert.match(pwaClient, /addEventListener\('online'/)
  assert.match(pwaClient, /dispatchEvent\(new CustomEvent\('iw-update'\)\)/)
  assert.match(
    pwaClient,
    /export async function applyUpdate\(\): Promise<void>/,
  )

  console.log(
    `PASS build: manifests, PNG sizes, precache app-only and hash ${digestValue(worker)}.`,
  )
  return { precacheUrls, worker }
}

function digestValue(worker) {
  return (
    worker.match(
      /const CACHE_NAME = "incomeweave-[a-f0-9]{12}-([a-f0-9]{64})";/,
    )?.[1] ?? 'missing'
  )
}

async function readCacheReport(page) {
  return page.evaluate(async (prefix) => {
    const names = await caches.keys()
    const ownCaches = []
    for (const name of names.filter((cacheName) =>
      cacheName.startsWith(prefix),
    )) {
      const cache = await caches.open(name)
      const requests = await cache.keys()
      ownCaches.push({ name, urls: requests.map((request) => request.url) })
    }
    return {
      unrelatedNames: names.filter((name) => !name.startsWith(prefix)).sort(),
      ownCaches,
    }
  }, cachePrefix)
}

async function verifyBrowser(
  browserType,
  device,
  label,
  previewUrl,
  { iphone = false } = {},
) {
  assert.ok(
    device,
    `Playwright no contiene el descriptor de dispositivo para ${label}`,
  )
  const browser = await browserType.launch({ headless: true })
  try {
    const context = await browser.newContext({
      ...device,
      serviceWorkers: 'allow',
    })
    try {
      const page = await context.newPage()
      const response = await page.goto(previewUrl, { waitUntil: 'networkidle' })
      assert.ok(response?.ok(), `${label}: la vista previa debe responder 2xx`)
      await page.locator('#language').waitFor()

      const selectValues = await page
        .locator('#language option')
        .evaluateAll((options) => options.map((option) => option.value).sort())
      assert.deepEqual(
        selectValues,
        locales.map(([locale]) => locale).sort(),
        `${label}: #language debe ofrecer los tres locales exactos`,
      )

      await page.waitForFunction(async () => {
        if (!('serviceWorker' in navigator)) return false
        const registration = await navigator.serviceWorker.getRegistration()
        return Boolean(registration?.active)
      })
      await page.reload({ waitUntil: 'networkidle' })
      await page.waitForFunction(() =>
        Boolean(navigator.serviceWorker.controller),
      )

      const preview = new URL(previewUrl)
      const expectedInitial = preview.pathname
      assert.equal(
        expectedInitial,
        base,
        `${label}: PREVIEW_URL debe apuntar a APP_BASE`,
      )

      for (const [locale, description] of locales) {
        await page.locator('#language').selectOption(locale)
        await page.waitForFunction((filename) => {
          const link = document.querySelector('link[rel="manifest"]')
          return Boolean(link?.href.endsWith(filename))
        }, `${locale}.webmanifest`)
        const result = await page.evaluate(async () => {
          const href = document.querySelector('link[rel="manifest"]')?.href
          if (!href) throw new Error('Falta el enlace rel=manifest')
          const response = await fetch(href)
          return { status: response.status, manifest: await response.json() }
        })
        assert.equal(
          result.status,
          200,
          `${label}: manifiesto ${locale} debe cargarse`,
        )
        assert.equal(result.manifest.description, description)
        assert.equal(result.manifest.id, base)
      }

      const cacheBeforeOffline = await readCacheReport(page)
      assert.ok(
        cacheBeforeOffline.ownCaches.length > 0,
        `${label}: el service worker debe crear su caché`,
      )
      for (const cache of cacheBeforeOffline.ownCaches) {
        assert.ok(
          cache.name.startsWith(cachePrefix),
          `${label}: caché no vinculada a APP_BASE`,
        )
        assert.match(cache.name.slice(cachePrefix.length), /^[a-f0-9]{64}$/)
        for (const requestUrl of cache.urls) {
          const url = new URL(requestUrl)
          assert.equal(
            url.origin,
            preview.origin,
            `${label}: caché con origen externo`,
          )
          assert.ok(
            isAllowedAppAsset(url.pathname),
            `${label}: caché con ruta ajena o dinámica ${url.pathname}`,
          )
          assert.equal(
            url.search,
            '',
            `${label}: caché con query que podría contener datos`,
          )
          assert.equal(url.hash, '')
        }
      }

      await context.setOffline(true)
      const offlineResponse = await page.reload({
        waitUntil: 'domcontentloaded',
      })
      assert.ok(
        offlineResponse?.ok(),
        `${label}: recargar sin red debe servir el shell`,
      )
      await page.waitForFunction(
        () => document.body.innerText.trim().length > 0,
      )
      assert.ok(
        (await page.locator('body').innerText()).trim().length > 0,
        `${label}: shell offline debe mostrar contenido`,
      )
      for (const [locale, description] of locales) {
        await page.locator('#language').selectOption(locale)
        await page.waitForFunction((filename) => {
          const link = document.querySelector('link[rel="manifest"]')
          return Boolean(link?.href.endsWith(filename))
        }, `${locale}.webmanifest`)
        const result = await page.evaluate(async () => {
          const href = document.querySelector('link[rel="manifest"]')?.href
          if (!href) throw new Error('Falta el enlace rel=manifest')
          const response = await fetch(href)
          return { status: response.status, manifest: await response.json() }
        })
        assert.equal(
          result.status,
          200,
          `${label}: manifiesto ${locale} debe funcionar sin red`,
        )
        assert.equal(result.manifest.description, description)
      }

      await page.locator('#language').selectOption('en-CA')
      const installButton = page.locator('[aria-label="Install IncomeWeave"]')
      await installButton.waitFor()
      const cacheAfterOffline = await readCacheReport(page)
      assert.deepEqual(
        cacheAfterOffline.unrelatedNames,
        cacheBeforeOffline.unrelatedNames,
        `${label}: IncomeWeave no debe borrar cachés de otras apps`,
      )
      for (const cache of cacheAfterOffline.ownCaches) {
        for (const requestUrl of cache.urls) {
          const url = new URL(requestUrl)
          assert.ok(
            isAllowedAppAsset(url.pathname),
            `${label}: se guardó contenido dinámico en caché`,
          )
          assert.equal(url.search, '')
        }
      }

      if (iphone) {
        await installButton.click()
        await page.getByText('Add to Home Screen', { exact: false }).waitFor()
      }

      console.log(
        `PASS ${label} (emulado): manifiestos, SW, cambio de idioma offline, caché y recarga sin red.`,
      )
      if (iphone)
        console.log(
          'PASS iPhone: la guía de instalación contiene “Add to Home Screen”.',
        )
      else
        console.log(
          'INFO Pixel: instalación de sistema no se considera real en esta emulación de Playwright.',
        )
    } finally {
      await context.close()
    }
  } finally {
    await browser.close()
  }
}

const { precacheUrls } = await verifyBuildOutput()
const previewUrl = process.env.PREVIEW_URL || `http://localhost:4187${base}`
const parsedPreview = new URL(previewUrl)
assert.equal(
  parsedPreview.pathname,
  base,
  'PREVIEW_URL debe apuntar exactamente a APP_BASE',
)
assert.ok(
  precacheUrls.every((url) => url.startsWith(base)),
  'la precarga debe permanecer dentro de APP_BASE',
)

await verifyBrowser(
  chromium,
  devices['Pixel 5'],
  'Chromium Pixel 5',
  previewUrl,
)
await verifyBrowser(
  webkit,
  devices['iPhone 13'],
  'WebKit iPhone 13',
  previewUrl,
  { iphone: true },
)
