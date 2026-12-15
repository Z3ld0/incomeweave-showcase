import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const url = process.env.PREVIEW_URL || 'http://localhost:4187/herramientas/incomeweave/';
const outputDirectory = path.resolve('output/playwright');
const ownSource = 'Guide QA source';
const ownAmount = '40,000.00';
const errors = [];

await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  locale: 'en-CA',
  viewport: { width: 1440, height: 900 },
  serviceWorkers: 'allow',
});
const page = await context.newPage();
page.on('pageerror', (error) => errors.push(error.message));

const click = async (selector) => page.locator(selector).first().click();

async function setLanguage(locale) {
  await page.locator('#language').selectOption(locale);
  await page.locator(`html[lang="${locale}"]`).waitFor();
}

async function closeGuide() {
  await page.locator('.guide').waitFor({ state: 'hidden' });
}

async function openGuide() {
  await page.locator('.guide-open').waitFor({ state: 'visible' });
  await click('.guide-open');
  await page.locator('.guide[data-step="1"]').waitFor();
}

async function startGuideFromHelp() {
  await click('.help');
  await page.locator('dialog').waitFor({ state: 'visible' });
  await click('dialog .guide-replay');
  await page.locator('.guide[data-step="1"]').waitFor();
}

async function addRealWork() {
  await setLanguage('en-CA');

  // The initial workspace contains sample data. Confirm its removal before adding a user's own source.
  await click('.utilities button');
  await page.locator('dialog').waitFor({ state: 'visible' });
  await click('dialog .form-buttons .bright');
  await page.locator('dialog').waitFor({ state: 'detached' });

  await click('.code-select');
  await page.locator('dialog input[type="search"]').fill('USD');
  await click('dialog .currency-option');
  if (await page.locator('dialog .stack button:first-child').count()) {
    await click('dialog .stack button:first-child');
    await page.locator('dialog').waitFor({ state: 'detached' });
  }

  await click('.actions .bright');
  await page.locator('dialog [name="name"]').fill(ownSource);
  await page.locator('dialog [name="payer"]').fill('Client QA');
  await page.locator('dialog [name="amount"]').fill(ownAmount);
  await page.locator('dialog [name="frequency"]').selectOption('monthly');
  await click('dialog .form-buttons .bright');
  await page.locator('dialog').waitFor({ state: 'detached' });
  await page.locator('.mv-root:visible .mv-sourceShare').waitFor();
}

async function readRealWork() {
  const root = page.locator('.mv-root:visible').first();
  const mapText = await root.innerText();
  const net = await root.locator('.mv-netNode strong:visible').innerText();
  const view = await root.locator('.mv-viewSwitch button[aria-pressed="true"]').innerText();
  return {
    currency: await page.locator('.code-select').innerText(),
    sourceShares: await root.locator('.mv-sourceShare:visible').allInnerTexts(),
    mapText,
    net,
    view,
  };
}

async function assertRealWork(expectedView = 'Map') {
  const work = await readRealWork();
  assert.match(work.currency, /USD/, 'la moneda propia debe seguir en USD');
  assert.match(work.mapText, new RegExp(ownSource));
  assert.match(work.mapText, /40,000\.00/);
  assert.match(work.net, /40,000\.00/);
  assert.deepEqual(work.sourceShares, ['100%']);
  assert.match(work.view, new RegExp(expectedView, 'i'));
  return work;
}

async function waitForStep(step) {
  await page.locator(`.guide[data-step="${step}"]`).waitFor();
}

async function turnOffGuideSalary() {
  const preview = page.locator('.guide .mv-root');
  const share = await preview.locator('.mv-sourceShare:visible, .mv-mobileSourceEnd > span:visible').first().innerText();
  assert.match(share, /75%/, 'el primer control debe corresponder al ingreso del 75%');

  const salarySwitch = preview.locator('[role="switch"]:visible').first();
  await salarySwitch.waitFor();
  assert.equal(await salarySwitch.getAttribute('aria-checked'), 'true');
  await salarySwitch.click();
  await page.locator('.guide[data-cut="true"]').waitFor();
  assert.equal(await salarySwitch.getAttribute('aria-checked'), 'false');

  const net = await preview.locator('.mv-netNode:visible strong, .mv-mobileNetNode:visible strong').first().innerText();
  const metrics = await page.locator('.guide .guide-metrics > div').allInnerTexts();
  assert.match(net, /10,000\.00/);
  assert.match(metrics[0], /20,000\.00/);
  assert.match(metrics[1], /50%/);
  assert.match(metrics[2], /10,000\.00/);
}

async function assertNoHorizontalOverflow(width) {
  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
  }));
  assert.equal(dimensions.viewport, width);
  assert.ok(dimensions.document <= dimensions.viewport, `${width}px debe caber sin desbordamiento horizontal`);
}

try {
  const response = await page.goto(url, { waitUntil: 'networkidle' });
  assert.ok(response?.ok(), 'la vista previa debe responder 2xx');
  await page.locator('.mv-root:visible').first().waitFor();
  await page.evaluate(() => document.fonts.ready);

  await page.waitForFunction(async () => {
    if (!('serviceWorker' in navigator)) return false;
    return Boolean((await navigator.serviceWorker.getRegistration())?.active);
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  await addRealWork();
  const baseline = await assertRealWork('Map');
  assert.equal(await page.locator('.guide-open').isVisible(), true, 'la guía debe abrirse desde el mapa con datos propios');

  await openGuide();
  assert.equal(await page.locator('.guide').getAttribute('data-step'), '1');
  await assertNoHorizontalOverflow(1440);
  await page.screenshot({
    path: path.join(outputDirectory, 'guia-escritorio.png'),
    animations: 'disabled',
  });

  await click('.guide-next');
  await waitForStep(2);
  await setLanguage('es-MX');
  assert.equal(await page.locator('.guide').getAttribute('data-step'), '2', 'el idioma no debe reiniciar el paso');
  await setLanguage('fr-CA');
  assert.equal(await page.locator('.guide').getAttribute('data-step'), '2', 'el idioma no debe reiniciar el paso');
  await setLanguage('en-CA');
  assert.equal(await page.locator('.guide').getAttribute('data-step'), '2');
  await click('.guide-back');
  await waitForStep(1);
  await click('.guide-next');
  await waitForStep(2);
  await turnOffGuideSalary();
  await page.screenshot({
    path: path.join(outputDirectory, 'guia-paso-2.png'),
    animations: 'disabled',
  });

  await click('.guide-next');
  await waitForStep(3);
  await page.locator('.guide-use').waitFor({ state: 'visible' });
  assert.match((await page.locator('.guide').innerText()).toLowerCase(), /coverage|covered/);
  await page.screenshot({
    path: path.join(outputDirectory, 'guia-paso-3.png'),
    animations: 'disabled',
  });
  await click('.guide-back');
  await waitForStep(2);
  assert.equal(await page.locator('.guide').getAttribute('data-cut'), 'true', 'regresar del tercer paso debe conservar la simulación');
  await click('.guide-next');
  await waitForStep(3);
  await click('.guide-use');
  await closeGuide();
  assert.deepEqual(await assertRealWork('Map'), baseline, 'usar la guía debe conservar datos, moneda y vista del mapa');

  // Restart and keyboard activation must return to the first step and support Escape.
  await page.locator('.guide-open').focus();
  await page.keyboard.press('Enter');
  await waitForStep(1);
  await page.locator('.guide-next').focus();
  await page.keyboard.press('Enter');
  await waitForStep(2);
  await click('.guide-restart');
  await waitForStep(1);
  await page.locator('.guide-next').focus();
  await page.keyboard.press('Enter');
  await waitForStep(2);
  await page.keyboard.press('Escape');
  await closeGuide();
  assert.deepEqual(await assertRealWork('Map'), baseline);

  // Skipping and the global exit control close only the guide.
  await openGuide();
  await click('.guide-next');
  await waitForStep(2);
  await click('.guide-skip');
  await closeGuide();
  assert.deepEqual(await assertRealWork('Map'), baseline);

  await openGuide();
  await click('.guide-exit');
  await closeGuide();
  assert.deepEqual(await assertRealWork('Map'), baseline);

  // The previous list view stays selected after the guide closes.
  const map = page.locator('.mv-root:visible').first();
  await click('.mv-viewSwitch button:last-child');
  await page.locator('.mv-table:visible').waitFor();
  assert.equal(await map.locator('.mv-viewSwitch button:last-child').getAttribute('aria-pressed'), 'true');
  assert.equal(await map.locator('.mv-table tbody tr:visible').count(), 1);
  await openGuide();
  await click('.guide-exit');
  await closeGuide();
  const listRestored = page.locator('.mv-root:visible').first();
  assert.equal(await listRestored.locator('.mv-viewSwitch button:last-child').getAttribute('aria-pressed'), 'true');
  assert.equal(await listRestored.locator('.mv-table tbody tr:visible').count(), 1);
  assert.match(await page.locator('.code-select').innerText(), /USD/);
  assert.match(await listRestored.innerText(), new RegExp(ownSource));

  // Help can reopen the guide while a different application section is active.
  await click('nav button:nth-child(2)');
  await page.locator('.idea:visible').first().waitFor();
  await startGuideFromHelp();
  await click('.guide-exit');
  await closeGuide();
  await page.locator('.idea:visible').first().waitFor();

  // Mobile guide layout and its interactive switch at 390 CSS pixels.
  await click('nav button:first-child');
  await page.locator('.guide-open').waitFor({ state: 'visible' });
  await page.setViewportSize({ width: 390, height: 844 });
  await openGuide();
  await assertNoHorizontalOverflow(390);
  await click('.guide-next');
  await waitForStep(2);
  await turnOffGuideSalary();
  await page.screenshot({
    path: path.join(outputDirectory, 'guia-movil.png'),
    animations: 'disabled',
    fullPage: true,
  });
  await click('.guide-exit');
  await closeGuide();
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.deepEqual(await assertRealWork('Map'), baseline);

  // Reduced motion must be honored while next/back controls remain usable.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
  await openGuide();
  const reducedMotion = await page.locator('.guide').evaluate((guide) => {
    const coverage = guide.querySelector('.guide-coverage strong > span');
    const flow = guide.querySelector('.mv-flowSvg > g');
    return {
      animation: coverage ? getComputedStyle(coverage).animationDuration : '0s',
      transition: flow ? getComputedStyle(flow).transitionDuration : '0s',
    };
  });
  const durationMilliseconds = (value) => {
    if (value.endsWith('ms')) return Number.parseFloat(value);
    if (value.endsWith('s')) return Number.parseFloat(value) * 1000;
    return 0;
  };
  assert.ok(durationMilliseconds(reducedMotion.animation) <= 1, 'reduced motion elimina animaciones de cobertura');
  assert.ok(durationMilliseconds(reducedMotion.transition) <= 1, 'reduced motion elimina transiciones del mapa');
  await click('.guide-next');
  await waitForStep(2);
  await click('.guide-back');
  await waitForStep(1);
  await page.keyboard.press('Escape');
  await closeGuide();
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // Reload from the production service worker while offline, then use the guide again.
  await context.setOffline(true);
  const offlineResponse = await page.reload({ waitUntil: 'domcontentloaded' });
  assert.ok(offlineResponse?.ok(), 'la app debe recargar desde el service worker sin red');
  await page.locator('.guide-open').waitFor({ state: 'visible' });
  await openGuide();
  await click('.guide-next');
  await waitForStep(2);
  await turnOffGuideSalary();
  await click('.guide-next');
  await waitForStep(3);
  await click('.guide-exit');
  await closeGuide();

  assert.deepEqual(errors, [], 'la guía no debe producir errores de JavaScript');
  console.log('PASS guía: pasos, navegación, idioma, persistencia del trabajo, vista lista, ayuda, teclado, 390px, reduced motion y recarga offline.');
  console.log('Capturas guardadas en output/playwright/guia-escritorio.png, guia-movil.png, guia-paso-2.png y guia-paso-3.png.');
} finally {
  await context.close();
  await browser.close();
}
