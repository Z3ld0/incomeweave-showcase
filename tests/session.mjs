import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'

const url =
  process.env.PREVIEW_URL || 'http://localhost:4187/herramientas/incomeweave/'
const browser = await chromium.launch()
const page = await browser.newPage({
  locale: 'es-MX',
  viewport: { width: 1440, height: 900 },
})
const errors = []
const external = []
page.on('pageerror', (error) => errors.push(error.message))
page.on('request', (req) => {
  if (
    /^https?:/.test(req.url()) &&
    new URL(req.url()).origin !== new URL(url).origin
  )
    external.push(req.url())
})
const select = (selector) => page.locator(selector)
const click = (selector) => select(selector).first().click()
const field = (name, value) => select('dialog [name=' + name + ']').fill(value)
const submit = () => click('dialog .form-buttons .bright')
const lang = async (l) => {
  await select('#language').selectOption(l)
  await page.locator('html[lang="' + l + '"]').waitFor()
}
async function currency(c) {
  await click('.code-select')
  await select('dialog input[type=search]').fill(c)
  await click('dialog .currency-option')
}
async function add(
  name,
  amount,
  payer = 'Cliente Delta',
  frequency = 'monthly',
) {
  await click('.actions .bright')
  await field('name', name)
  await field('payer', payer)
  await field('amount', amount)
  await select('dialog [name=frequency]').selectOption(frequency)
  await submit()
  await select('dialog').waitFor({ state: 'detached' })
}
async function exportReport() {
  await click('.actions button')
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    click('dialog .stack button:last-child'),
  ])
  return JSON.parse(await readFile(await file.path(), 'utf8'))
}
try {
  await page.goto(url)
  await select('.mv-root').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'output/playwright/mapa.png', fullPage: true })
  await click('.utilities button')
  await submit()
  await add('Contrato', '30,000.00')
  await add('Taller', '10,000')
  await add('Prima', '1,000', 'Cliente Delta', 'bonus')
  assert.equal(await select('.mv-sourceShare').first().innerText(), '75%')
  assert.equal(
    await select(
      '.mv-concentrationColumns>div:last-child .mv-shareItem',
    ).count(),
    1,
  )
  assert.equal(await select('.mv-extraRow').count(), 1)
  await click('.mv-textButton')
  await field('expense', '20,000')
  await submit()
  await click('.mv-desktopMap [role=switch]')
  assert.match(await select('.mv-netNode strong').innerText(), /10,000\.00/)
  assert.match(await select('.mv-coverage').innerText(), /50%/)
  assert.match(await select('.mv-gapValue').innerText(), /10,000/)
  await page.screenshot({
    path: 'output/playwright/simulacion.png',
    fullPage: true,
  })
  await select('.mv-desktopMap [role=switch]').nth(1).click()
  assert.match(await select('.mv-netNode strong').innerText(), /0\.00/)
  assert.equal(await select('.mv-flowDesktop g[opacity]').count(), 2)
  await click('.mv-resetButton')
  await click('.mv-viewSwitch button:last-child')
  assert.equal(await select('.mv-table tbody tr').count(), 2)
  await click('.mv-viewSwitch button:first-child')
  const amounts = {
    MXN: '40000.00',
    CAD: '1234.56',
    USD: '2345.67',
    EUR: '3456.78',
    JPY: '4500',
    KWD: '0.123',
  }
  for (const [c, l, raw] of [
    ['CAD', 'fr-CA', '1 234,56'],
    ['USD', 'en-CA', '2,345.67'],
    ['EUR', 'es-MX', '3,456.78'],
    ['JPY', 'en-CA', '4,500'],
    ['KWD', 'fr-CA', '0,123'],
  ]) {
    await lang(l)
    await currency(c)
    await click('dialog .stack button:first-child')
    await add('Test ' + c, raw)
  }
  for (const l of ['es-MX', 'fr-CA', 'en-CA']) {
    await lang(l)
    assert.equal(await select('.maps button').count(), 6)
    const r = await exportReport()
    assert.equal(r.lang, l)
    for (const [code, amount] of Object.entries(amounts)) {
      const summary = r.sections.find((section) =>
        section.title.endsWith(' · ' + code),
      ).rows[0]
      assert.deepEqual(Object.values(summary).slice(0, 2), [code, amount])
    }
  }
  await currency('CLP')
  await click('dialog .stack button:last-child')
  await field('rate', '1000')
  await field('origin', 'Test rate')
  await field('date', '2026-12-15')
  await submit()
  assert.match(await select('.mv-netNode strong').innerText(), /123/)
  assert.equal(await select('.maps button').count(), 6)
  await click('nav button:nth-child(2)')
  await click('.resources button')
  await select('dialog input[type=checkbox]').first().check()
  await field('hours', '5')
  await field('capital', '25')
  await submit()
  assert.match(await select('.idea').nth(2).innerText(), /Exceeds/)
  await click('.idea .btn')
  await field('schedule', 'Saturday 10–13')
  await submit()
  assert.equal(await select('.timeline li').count(), 12)
  await lang('fr-CA')
  assert.match(await select('.timeline li').first().innerText(), /Mois 1/)
  const beforeGuide = await exportReport()
  assert.equal(beforeGuide.sections.at(-1).rows.length, 12)
  await click('.help')
  await click('.guide-replay')
  await click('.guide-next')
  await click('.guide [role=switch]:visible')
  for (const l of ['en-CA', 'es-MX', 'fr-CA']) {
    await lang(l)
    assert.equal(await select('.guide').getAttribute('data-step'), '2')
    assert.equal(await select('.guide').getAttribute('data-cut'), 'true')
    assert.match(await select('.guide .mv-netNode strong').innerText(), /CLP/)
    assert.match(
      await select('.guide-coverage strong>span').innerText(),
      /50\s*%/,
    )
  }
  await click('.guide-next')
  await click('.guide-use')
  assert.equal(await select('.timeline li').count(), 12)
  assert.deepEqual(
    await exportReport(),
    beforeGuide,
    'The guide must preserve all maps, conversion history and the existing plan',
  )
  await page.screenshot({
    path: 'output/playwright/plan-fr.png',
    fullPage: true,
  })
  assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), {
    'incomeweave.language': 'fr-CA',
  })
  assert.equal(await page.evaluate(() => sessionStorage.length), 0)
  assert.equal(
    await page.evaluate(async () => (await indexedDB.databases()).length),
    0,
  )
  assert.deepEqual(external, [])
  await page.reload()
  await select('.demo-label').waitFor()
  const year = await page.evaluate(() => new Date().getFullYear())
  const signature = select('footer .signature')
  assert.equal(
    await signature.locator('a').getAttribute('href'),
    'https://www.ycojuc.dev/',
  )
  assert.equal(await signature.locator('a').textContent(), 'Yediel Cojuc')
  assert.doesNotMatch(
    await select('body').innerText(),
    /Cliente Delta|Saturday 10/,
  )
  for (const w of [320, 390, 768, 860, 1024, 1440]) {
    await page.setViewportSize({ width: w, height: 844 })
    for (const l of ['en-CA', 'fr-CA', 'es-MX']) {
      await lang(l)
      assert.equal(
        await signature.innerText(),
        'Made by Yediel Cojuc · Z3ld0 · ' + year,
      )
      assert.ok(
        await signature.evaluate((el) => el.scrollWidth <= el.clientWidth),
      )
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        true,
        w + ' ' + l,
      )
    }
    if (w === 390 || w === 1440)
      await select('footer').screenshot({
        path: 'output/playwright/footer-' + w + '.png',
      })
    if (w === 390) {
      await click('.mv-mobileMap [role=switch]')
      await page.screenshot({
        path: 'output/playwright/movil.png',
        fullPage: true,
      })
      await click('.mv-mobileEdit')
      await page.keyboard.press('Escape')
      await select('dialog').waitFor({ state: 'detached' })
    }
  }
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.context().setOffline(true)
  await page.clock.setFixedTime(new Date(year + 1, 0, 1, 12))
  await page.reload()
  assert.equal(
    await signature.innerText(),
    'Made by Yediel Cojuc · Z3ld0 · ' + (year + 1),
  )
  console.log(
    'PASS footer, author link, 3 languages, offline January ' + (year + 1),
  )
  assert.deepEqual(errors, [])
  console.log(
    'PASS session: 3 locales × 6 currencies, conversion, group, bonus, loss, gap, reset, route, export, memory, responsive layouts.',
  )
} finally {
  await browser.close()
}
