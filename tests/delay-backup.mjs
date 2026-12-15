import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium, webkit, devices } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const preview =
  process.env.PREVIEW_URL || 'http://localhost:4187/herramientas/incomeweave/'
const password = 'Prueba ficticia de ida y vuelta · é🚲'
const backupName = 'IncomeWeave.incomeweave'
const key = 'incomeweave.snapshots.v1'

async function run(engine, profile, label) {
  const browser = await engine.launch()
  const ctx = await browser.newContext({
    ...profile,
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
    reducedMotion: 'reduce',
  })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('request', (r) => {
    if (
      /^https?:/.test(r.url()) &&
      new URL(r.url()).origin !== new URL(preview).origin
    )
      errors.push(r.url())
  })
  const $ = (s) => page.locator(s)
  const click = (s) => $(s).first().click()
  const cash = $('.iw-delay:visible')
  const field = (name) => cash.locator('[name="' + name + '"]')
  const input = (name, value) => $('dialog [name="' + name + '"]').fill(value)
  const simulate = () => cash.getByTestId('delay-simulate').click()
  const result = (type) => cash.getByTestId('delay-result-' + type)
  const snap = () => page.evaluate((k) => localStorage.getItem(k), key)
  const done = async () => {
    await click('dialog .form-buttons .bright')
    await $('dialog').waitFor({ state: 'detached' })
  }
  const cancel = async () => {
    await click('dialog .ghost')
    await $('dialog').waitFor({ state: 'detached' })
  }
  const lang = async (l) => {
    await $('#language').selectOption(l)
    await $('html[lang="' + l + '"]').waitFor()
  }
  async function shot(selector, name) {
    if (label === 'pixel') return
    await $(selector).screenshot({
      path: 'output/playwright/' + name + '-' + label + '.png',
      scale: 'css',
    })
  }
  async function layout() {
    assert.deepEqual(
      await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            '.iw-delay, .iw-delay-body, .iw-delay-body input, .bk-form, .bk-choices, .bk-form .btn, dialog, .bk-row, .bk-cuts',
          ),
        ]
          .filter((e) => e.offsetWidth && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.name || e.className || e.tagName),
      ),
      [],
    )
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  }
  async function scan() {
    if (label !== 'desktop') return
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    assert.deepEqual(
      violations.map((v) => [
        v.id,
        v.nodes[0].target,
        v.nodes[0].failureSummary,
      ]),
      [],
    )
  }
  async function add(name, amount, frequency = 'monthly') {
    await click('.actions .bright')
    await input('name', name)
    await input('amount', amount)
    await input('payer', 'Pagador privado')
    await $('dialog [name=frequency]').selectOption(frequency)
    await done()
  }
  async function save(month, local) {
    await click('.mw-save')
    await $('dialog [name=month]').selectOption(month)
    await input('year', '2025')
    if (local) await $('dialog [name=device]').check()
    await done()
  }
  async function plan() {
    await click('nav button:nth-child(2)')
    await click('.resources button')
    await $('dialog input[type=checkbox]').first().check()
    await input('hours', '5')
    await input('capital', '25')
    await done()
    await click('.idea .btn')
    await input('schedule', 'Agenda privada del martes')
    await done()
    assert.equal(await $('.timeline li').count(), 12)
    await click('nav button:first-child')
  }
  async function file(button) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      click(button),
    ])
    return {
      name: download.suggestedFilename(),
      buffer: await readFile(await download.path()),
    }
  }
  async function report() {
    await click('.actions button')
    const doc = await file('dialog .stack button:last-child')
    return JSON.parse(doc.buffer.toString())
  }
  async function currency(c) {
    await click('.code-select')
    await $('dialog input[type=search]').fill(c)
    await click('dialog .currency-option')
    if (await $('dialog .stack').count())
      await click('dialog .stack button:first-child')
  }
  async function enterBackup(action) {
    await click('.actions button')
    await click('.bk-' + action)
    await $('.bk-form').waitFor()
  }
  async function inspect(file, pw = password) {
    await enterBackup('restore')
    await $('input[name=backupFile]').setInputFiles({
      name: backupName,
      mimeType: 'application/octet-stream',
      buffer: file,
    })
    await input('password', pw)
    await click('.bk-form [type=submit]')
    await $('.bk-form .bk-selection, .bk-form [role=alert]').waitFor()
  }
  async function selectSource(name, text) {
    const number = await field(name)
      .locator('option')
      .evaluateAll(
        (options, fragment) =>
          options.findIndex((option) => option.textContent.includes(fragment)),
        text,
      )
    assert.ok(number >= 0, text)
    await field(name).selectOption({ index: number })
  }
  async function signature() {
    return {
      report: await report(),
      cuts: await $('.mw-results').innerText(),
      saved: await snap(),
      schedule: await field('due').inputValue(),
      delay: await field('delay').inputValue(),
    }
  }
  try {
    await page.goto(preview)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await ctx.setOffline(true)
    await page.reload()
    await $('.mv-root').waitFor()
    await page.evaluate(() => localStorage.setItem('another-app', 'untouched'))
    await click('.utilities button')
    await done()
    await $('.iw-delay-jump').focus()
    await page.keyboard.press('Enter')
    await cash.locator('.iw-delay-body').waitFor()
    assert.equal(await cash.getByTestId('delay-results').count(), 0)
    await add('Contrato confidencial', '3000.25', 'weekly')
    await add('Taller privado', '600')
    await click('.mv-textButton')
    await input('expense', '9000')
    await done()
    await save('01', false)
    await save('02', true)
    await plan()
    const original = await report()
    const oldSaved = await snap()
    await click('.iw-delay-jump')
    assert.equal(await field('due').inputValue(), '')
    assert.equal(await field('expense-date-0').inputValue(), '')
    assert.equal(await field('opening').inputValue(), '')
    await simulate()
    assert.equal(await cash.getByTestId('delay-results').count(), 0)
    await selectSource('receiptId', 'Contrato confidencial')
    assert.equal(
      (await field('paymentAmount').inputValue()).replaceAll(',', ''),
      '3000.25',
    )
    await field('due').fill('2025-01-30')
    await field('opening').fill('200.25')
    await field('delay').selectOption('15')
    await field('expense-amount-0').fill('1500.75')
    await simulate()
    assert.equal(await cash.getByTestId('delay-results').count(), 0)
    await field('expense-date-0').fill('2025-02-01')
    await field('expense-status-0').selectOption('expected')
    await cash.getByTestId('delay-add-receipt').click()
    await selectSource('receipt-source-0', 'Taller privado')
    await field('receipt-date-0').fill('2025-01-31')
    await field('receipt-amount-0').fill('600')
    await field('receipt-status-0').selectOption('recorded')
    await simulate()
    await result('late').waitFor()
    assert.match(await result('expected').innerText(), /Sin déficit/)
    assert.match(await result('late').innerText(), /700\.50/)
    assert.match(await result('late').innerText(), /27/)
    assert.match(await result('recorded').innerText(), /Sin déficit/)
    assert.equal(await cash.getByTestId('delay-day-late-2025-02-14').count(), 1)
    assert.equal(
      await cash.getByTestId('delay-day-expected-2025-01-30').count(),
      1,
    )
    assert.equal(
      await cash.getByTestId('delay-day-recorded-2025-01-30').count(),
      0,
    )
    assert.match(
      await cash.getByTestId('delay-day-recorded-2025-01-31').textContent(),
      /800\.25/,
    )
    assert.match(
      await cash.getByTestId('delay-day-late-2025-02-01').textContent(),
      /-.*700\.50/,
    )
    await layout()
    await scan()
    await shot('.iw-delay:visible', 'atraso')
    await shot('.delay-results', 'flujo')
    await cash.getByTestId('delay-ledger-late').locator('summary').click()
    await cash.getByTestId('delay-day-late-2025-02-01').waitFor()
    await layout()
    for (const l of ['fr-CA', 'en-CA', 'es-MX']) {
      await lang(l)
      assert.equal(await field('due').inputValue(), '2025-01-30')
      const sep = l === 'fr-CA' ? ',' : '.'
      assert.equal(
        (await field('opening').inputValue()).trim(),
        '200' + sep + '25',
      )
      await simulate()
      assert.ok((await result('late').innerText()).includes('700' + sep + '50'))
      await layout()
    }
    for (const days of ['30', '60']) {
      await field('delay').selectOption(days)
      await simulate()
      assert.match(await result('late').innerText(), /700\.50/)
      assert.equal(
        await cash
          .getByTestId(
            'delay-day-late-2025-03-' + (days === '30' ? '01' : '31'),
          )
          .count(),
        1,
      )
    }
    await field('delay').selectOption('custom')
    await field('delayDate').fill('2025-01-30')
    await simulate()
    assert.equal(await cash.getByTestId('delay-results').count(), 0)
    await field('delayDate').fill('2025-02-01')
    await simulate()
    assert.match(await result('late').innerText(), /Sin déficit/)
    assert.deepEqual(await report(), original)
    assert.equal(await snap(), oldSaved)
    await currency('KWD')
    await add('Kuwait', '0.123')
    await click('.iw-delay-jump')
    assert.equal(await field('due').inputValue(), '')
    assert.doesNotMatch(await field('receiptId').innerText(), /Contrato/)
    await click('.maps button:first-child')
    assert.equal(await field('due').inputValue(), '2025-01-30')
    assert.equal(await field('delayDate').inputValue(), '2025-02-01')
    const baseline = await report()
    await enterBackup('create')
    await $('dialog [name=maps][value=KWD]').uncheck()
    assert.equal(await $('dialog [name=plan]').isChecked(), true)
    assert.equal(await $('dialog [name=snapshots]:checked').count(), 0)
    await $('dialog [name=snapshots]').first().check()
    await input('password', password)
    await input('verify', 'other')
    await click('.bk-form [type=submit]')
    assert.match(
      await $('.bk-form [role=alert]').innerText(),
      /contraseñas no coinciden/,
    )
    await input('verify', password)
    await layout()
    await scan()
    await shot('dialog', 'respaldo')
    const archive = await file('.bk-form [type=submit]')
    assert.equal(archive.name, backupName)
    assert.doesNotMatch(
      archive.buffer.toString(),
      /confidencial|Agenda privada|Pagador privado|Prueba ficticia|Taller privado|2025-01-30|3000\.25/,
    )
    await click('.bk-done button')
    assert.equal(await snap(), oldSaved)
    await click('.mv-desktopEdit:visible, .mv-mobileEdit:visible')
    await input('amount', '1000')
    await done()
    await save('01', true)
    const changed = await signature()
    assert.notDeepEqual(changed.report, baseline)
    const encrypted = archive.buffer
    const header = JSON.parse(encrypted.toString())
    assert.equal(header.app, 'IncomeWeave')
    assert.equal(header.version, 1)
    assert.equal(header.cipher, 'AES-GCM')
    assert.match(header.ciphertext, /^[a-zA-Z0-9_-]+$/)
    if (label === 'desktop') {
      for (const [altered, message] of [
        [{ app: 'Other' }, /no es un respaldo/],
        [{ version: header.version + 1 }, /versión/],
        [
          {
            ciphertext:
              (header.ciphertext[0] === 'A' ? 'B' : 'A') +
              header.ciphertext.slice(1),
          },
          /dañado/,
        ],
      ]) {
        await inspect(Buffer.from(JSON.stringify({ ...header, ...altered })))
        assert.match(await $('.bk-form [role=alert]').innerText(), message)
        await cancel()
        assert.deepEqual(await signature(), changed)
      }
    }
    await inspect(encrypted, 'incorrecta')
    assert.match(
      await $('.bk-form [role=alert]').innerText(),
      /contraseña.*dañado/i,
    )
    await cancel()
    assert.deepEqual(await signature(), changed)
    await inspect(encrypted.subarray(0, Math.floor(encrypted.length / 2)))
    assert.ok(await $('.bk-form [role=alert]').isVisible())
    await cancel()
    assert.deepEqual(await signature(), changed)
    await inspect(encrypted)
    assert.equal(await $('.bk-form [name=maps]').count(), 1)
    assert.equal(await $('.bk-form [name=snapshots]').count(), 1)
    assert.equal(await $('.bk-form [name=plan]').count(), 1)
    await layout()
    await scan()
    await shot('dialog', 'restauracion')
    await cancel()
    assert.deepEqual(await signature(), changed)
    await inspect(encrypted)
    await done()
    await $('.bk-status').waitFor()
    assert.deepEqual(await report(), baseline)
    assert.equal(await snap(), changed.saved)
    assert.equal(await $('.mw-picker').count(), 2)
    assert.match(
      await $('.mw-picker').first().innerText(),
      /Solo en esta pestaña/,
    )
    assert.match(
      await $('.mw-picker').nth(1).innerText(),
      /En este dispositivo/,
    )
    await click('.iw-delay-jump')
    assert.equal(await field('due').inputValue(), '')
    await page.reload()
    await $('.demo-label').waitFor()
    assert.equal(await snap(), changed.saved)
    await lang('fr-CA')
    await inspect(encrypted)
    assert.match(await $('dialog h2').innerText(), /Vérifiez/)
    await $('dialog [name=snapshots]').uncheck()
    await done()
    assert.equal(await $('.maps button').count(), 0)
    assert.equal(await $('.demo-label').count(), 0)
    const french = await report()
    assert.equal(french.sections.at(-1).rows.length, 12)
    assert.match(JSON.stringify(french), /Agenda privée|Agenda privada/)
    assert.equal(await snap(), changed.saved)
    await lang('en-CA')
    await inspect(encrypted)
    assert.match(await $('dialog h2').innerText(), /Review/)
    await $('dialog [name=maps]').uncheck()
    await $('dialog [name=plan]').uncheck()
    await done()
    await lang('es-MX')
    assert.deepEqual(await report(), original)
    assert.equal(await snap(), changed.saved)
    assert.equal(
      await page.evaluate(() => localStorage.getItem('another-app')),
      'untouched',
    )
    assert.equal(await page.evaluate(() => sessionStorage.length), 0)
    assert.deepEqual(
      await page.evaluate(() => Object.keys(localStorage).sort()),
      ['another-app', 'incomeweave.language', key].sort(),
    )
    assert.deepEqual(errors, [])
    console.log(
      'PASS ' +
        label +
        ' offline delay, explicit cash dates, languages and ISO isolation, selected encrypted backup, unchanged on cancel/error, confirmed restore',
    )
  } finally {
    await browser.close()
  }
}
await run(chromium, { viewport: { width: 1440, height: 1000 } }, 'desktop')
await run(webkit, devices['iPhone 13'], 'movil')
await run(chromium, devices['Pixel 5'], 'pixel')
