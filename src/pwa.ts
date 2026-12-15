const locales = new Set(['en-CA', 'es-MX', 'fr-CA'])
const manifestNames: Record<string, string> = {
  'en-CA': 'en-CA.webmanifest',
  'es-MX': 'es-MX.webmanifest',
  'fr-CA': 'fr-CA.webmanifest',
}
const appBase = normalizeBase(
  import.meta.env.BASE_URL || '/herramientas/incomeweave/',
)
const updateMessage = 'IW_APPLY_UPDATE'
const updatePollIntervalMs = 60 * 60 * 1000

let currentRegistration: ServiceWorkerRegistration | undefined
let scheduledChecks = false
let updateCheck: Promise<void> | undefined
let reloadOnControllerChange = false
let controllerChangeHandler: (() => void) | undefined
let announcedUpdateWorker: ServiceWorker | null = null
const announcedWorkers = new WeakSet<ServiceWorker>()

function normalizeBase(value: string): string {
  const segments = value.replaceAll('\\', '/').split('/').filter(Boolean)
  if (segments.some((segment) => segment === '.' || segment === '..')) {
    return '/herramientas/incomeweave/'
  }

  if (segments.length === 0) return '/'
  return `/${segments.join('/')}/`
}

function getAppScope(): string {
  return new URL(appBase, window.location.origin).href
}

function announceUpdate(worker: ServiceWorker | null): void {
  if (!worker || worker.state !== 'installed' || announcedWorkers.has(worker))
    return

  announcedWorkers.add(worker)
  announcedUpdateWorker = worker
  window.dispatchEvent(new CustomEvent('iw-update'))
}

function watchRegistration(registration: ServiceWorkerRegistration): void {
  currentRegistration = registration
  announceUpdate(registration.waiting)

  const observeInstallation = () => {
    const installingWorker = registration.installing
    if (!installingWorker || !registration.active) return

    installingWorker.addEventListener('statechange', () => {
      if (
        installingWorker.state === 'installed' &&
        registration.waiting === installingWorker
      ) {
        announceUpdate(installingWorker)
      }
    })
  }
  registration.addEventListener('updatefound', observeInstallation)
  observeInstallation()
}

function checkForUpdate(): Promise<void> {
  if (!currentRegistration || !navigator.onLine) return Promise.resolve()
  if (updateCheck) return updateCheck

  updateCheck = currentRegistration
    .update()
    .then(() => {
      announceUpdate(currentRegistration?.waiting ?? null)
    })
    .catch(() => undefined)
    .finally(() => {
      updateCheck = undefined
    })

  return updateCheck
}

function scheduleUpdateChecks(): void {
  if (scheduledChecks) return
  scheduledChecks = true

  // web.dev recommends an hourly registration.update() check for apps expected to stay open.
  // https://web.dev/articles/service-worker-lifecycle#updating-a-service-worker
  window.setInterval(() => {
    void checkForUpdate()
  }, updatePollIntervalMs)

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void checkForUpdate()
  })
  window.addEventListener('pageshow', () => {
    if (document.visibilityState === 'visible') void checkForUpdate()
  })
  window.addEventListener('online', () => {
    void checkForUpdate()
  })
}

export function setManifest(locale: string): void {
  if (typeof document === 'undefined') return

  const selectedLocale = locales.has(locale) ? locale : 'en-CA'
  let manifestLink = document.querySelector<HTMLLinkElement>(
    'link[rel="manifest"]',
  )
  if (!manifestLink) {
    manifestLink = document.createElement('link')
    manifestLink.rel = 'manifest'
    document.head.append(manifestLink)
  }

  manifestLink.href = new URL(manifestNames[selectedLocale], getAppScope()).href
}

export async function registerPwa(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

  const language = document.querySelector<HTMLSelectElement>('#language')?.value
  const documentLanguage = document.documentElement.lang
  setManifest(language || documentLanguage || 'en-CA')

  const appScope = getAppScope()
  const registration = await navigator.serviceWorker.register(
    new URL('sw.js', appScope).href,
    {
      scope: appScope,
      updateViaCache: 'none',
    },
  )
  watchRegistration(registration)
  scheduleUpdateChecks()
  await checkForUpdate()
}

export async function applyUpdate(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator))
    return

  const appScope = getAppScope()
  const registration =
    currentRegistration ??
    (await navigator.serviceWorker.getRegistration(appScope))
  const waitingWorker = registration?.waiting
  const updateWorker = waitingWorker ?? announcedUpdateWorker
  if (!registration || !updateWorker) return

  currentRegistration = registration
  reloadOnControllerChange = true

  if (controllerChangeHandler) {
    navigator.serviceWorker.removeEventListener(
      'controllerchange',
      controllerChangeHandler,
    )
  }

  const onControllerChange = () => {
    if (!reloadOnControllerChange) return
    reloadOnControllerChange = false
    controllerChangeHandler = undefined
    window.location.reload()
  }
  controllerChangeHandler = onControllerChange

  navigator.serviceWorker.addEventListener(
    'controllerchange',
    onControllerChange,
    { once: true },
  )
  if (waitingWorker) {
    waitingWorker.postMessage({ type: updateMessage })
  } else if (
    registration.active === updateWorker &&
    navigator.serviceWorker.controller === updateWorker
  ) {
    reloadOnControllerChange = false
    controllerChangeHandler = undefined
    navigator.serviceWorker.removeEventListener(
      'controllerchange',
      onControllerChange,
    )
    window.location.reload()
  }
}
