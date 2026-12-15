import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile, copyFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const projectDirectory = path.resolve(scriptDirectory, '..')
const publicDirectory = path.join(projectDirectory, 'public')
const distDirectory = path.join(projectDirectory, 'dist')
const requestedBase = process.env.APP_BASE || '/herramientas/incomeweave/'

function normalizeBase(value) {
  if (typeof value !== 'string' || value.includes('?') || value.includes('#')) {
    throw new Error('APP_BASE debe ser una ruta sin query ni fragmento.')
  }

  const segments = value.replaceAll('\\', '/').split('/').filter(Boolean)
  if (segments.some((segment) => segment === '.' || segment === '..')) {
    throw new Error('APP_BASE no puede contener segmentos relativos.')
  }

  if (segments.length === 0) return '/'
  return `/${segments.join('/')}/`
}

const base = normalizeBase(requestedBase)
const iconBackground = '#09070f'
const cachePrefix = `incomeweave-${createHash('sha256').update(base).digest('hex').slice(0, 12)}-`
const iconFiles = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, false],
]
const manifests = [
  ['en-CA', 'Income streams map'],
  ['es-MX', 'Mapa de fuentes de ingresos'],
  ['fr-CA', 'Carte des sources de revenus'],
]

const markSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none" role="img" aria-label="IncomeWeave">
  <path d="M8 54C16 52 18 43 22 35C25 28 28 22 31 14" stroke="#F43F9B" stroke-width="7" stroke-linecap="round"/>
  <path d="M32 56C28 48 29 40 30 33C31 26 32 20 32 11" stroke="#C084FC" stroke-width="7" stroke-linecap="round"/>
  <path d="M56 54C48 52 46 43 42 35C39 28 36 22 33 14" stroke="#793CFF" stroke-width="7" stroke-linecap="round"/>
</svg>`

const appIconSvg = (maskable) => {
  const mark = maskable
    ? '<svg x="64" y="64" width="384" height="384" viewBox="0 0 64 64" fill="none">' +
      '<path d="M8 54C16 52 18 43 22 35C25 28 28 22 31 14" stroke="#F43F9B" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M32 56C28 48 29 40 30 33C31 26 32 20 32 11" stroke="#C084FC" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M56 54C48 52 46 43 42 35C39 28 36 22 33 14" stroke="#793CFF" stroke-width="7" stroke-linecap="round"/>' +
      '</svg>'
    : '<svg width="512" height="512" viewBox="0 0 64 64" fill="none">' +
      '<path d="M8 54C16 52 18 43 22 35C25 28 28 22 31 14" stroke="#F43F9B" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M32 56C28 48 29 40 30 33C31 26 32 20 32 11" stroke="#C084FC" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M56 54C48 52 46 43 42 35C39 28 36 22 33 14" stroke="#793CFF" stroke-width="7" stroke-linecap="round"/>' +
      '</svg>'

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${iconBackground}"/>
  ${mark}
</svg>`
}

await mkdir(publicDirectory, { recursive: true })
await mkdir(distDirectory, { recursive: true })

const markPath = path.join(publicDirectory, 'mark.svg')
await writeFile(markPath, markSvg, 'utf8')
await copyFile(markPath, path.join(distDirectory, 'mark.svg'))

for (const [filename, size, maskable] of iconFiles) {
  const pngPath = path.join(publicDirectory, filename)
  await sharp(Buffer.from(appIconSvg(maskable)))
    .resize(size, size, { fit: 'fill' })
    .png()
    .toFile(pngPath)
  await copyFile(pngPath, path.join(distDirectory, filename))
}

for (const [locale, description] of manifests) {
  const manifest = {
    id: base,
    name: 'IncomeWeave',
    short_name: 'IncomeWeave',
    description,
    lang: locale,
    start_url: base,
    scope: base,
    display: 'standalone',
    background_color: iconBackground,
    theme_color: iconBackground,
    icons: [
      { src: `${base}icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png' },
      {
        src: `${base}maskable-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }

  await writeFile(
    path.join(distDirectory, `${locale}.webmanifest`),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  )
}

async function listFiles(directory, prefix = '') {
  let entries
  try {
    entries = await readdir(directory, { withFileTypes: true })
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }

  const files = []
  for (const entry of entries) {
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      files.push(
        ...(await listFiles(path.join(directory, entry.name), relativePath)),
      )
    } else if (entry.isFile()) {
      files.push(relativePath)
    }
  }
  return files
}

const indexPath = path.join(distDirectory, 'index.html')
try {
  await readFile(indexPath, 'utf8')
} catch {
  throw new Error(
    'Falta dist/index.html. Ejecuta el build de Vite antes de scripts/pwa.mjs.',
  )
}

const assetFiles = (
  await listFiles(path.join(distDirectory, 'assets'), 'assets')
)
  .filter((file) => !file.endsWith('.map'))
  .sort()
const staticFiles = ['mark.svg', ...iconFiles.map(([filename]) => filename)]
const precachePaths = [
  base,
  ...assetFiles.map((file) => `${base}${file}`),
  ...staticFiles.map((file) => `${base}${file}`),
  ...manifests.map(([locale]) => `${base}${locale}.webmanifest`),
].sort()

if (!precachePaths.includes(base)) {
  throw new Error('El índice de la app no quedó incluido en la precarga.')
}

const sha256 = createHash('sha256')
for (const publicPath of precachePaths) {
  if (!publicPath.startsWith(base) || /^https?:\/\//i.test(publicPath)) {
    throw new Error(
      `Ruta de precarga fuera del alcance de IncomeWeave: ${publicPath}`,
    )
  }

  const relativePath = publicPath.slice(base.length)
  const diskPath = relativePath
    ? path.join(distDirectory, ...relativePath.split('/'))
    : indexPath
  const contents = await readFile(diskPath)
  sha256.update(publicPath)
  sha256.update(Buffer.from([0]))
  sha256.update(contents)
  sha256.update(Buffer.from([0]))
}

const cacheName = `${cachePrefix}${sha256.digest('hex')}`
const workerSource = `/* IncomeWeave offline worker. Generated by scripts/pwa.mjs. */
'use strict';

const APP_BASE = ${JSON.stringify(base)};
const CACHE_NAME = ${JSON.stringify(cacheName)};
const CACHE_PREFIX = ${JSON.stringify(cachePrefix)};
const PRECACHE_URLS = ${JSON.stringify(precachePaths, null, 2)};
const PRECACHE_SET = new Set(PRECACHE_URLS);
const UPDATE_MESSAGE = 'IW_APPLY_UPDATE';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' })));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // The app has no lazy chunks. Open tabs keep their state and code in memory.
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type !== UPDATE_MESSAGE) return;
  const source = event.source;
  if (!source || typeof source.url !== 'string') return;

  const sourceUrl = new URL(source.url);
  const scopeUrl = new URL(self.registration.scope);
  if (sourceUrl.origin !== scopeUrl.origin || !sourceUrl.pathname.startsWith(APP_BASE)) return;

  event.waitUntil(self.skipWaiting());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  const scopeUrl = new URL(self.registration.scope);
  if (requestUrl.origin !== scopeUrl.origin || !requestUrl.pathname.startsWith(APP_BASE)) return;

  const navigation = request.mode === 'navigate';
  if (!navigation && !PRECACHE_SET.has(requestUrl.pathname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    // The shell never includes URL parameters or personal data.
    const key = navigation ? new URL(APP_BASE, self.location.origin).href : request;
    const cached = await cache.match(key, { ignoreSearch: false, ignoreVary: true });
    if (cached) return cached;
    try {
      return await fetch(request);
    } catch {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
`

await writeFile(path.join(distDirectory, 'sw.js'), workerSource, 'utf8')
console.log(
  `IncomeWeave PWA generado en ${distDirectory} con base ${base} y caché ${cacheName}.`,
)
