import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { chromium, webkit, devices } from 'playwright'

const preview =
  process.env.PREVIEW_URL || 'http://localhost:4187/herramientas/incomeweave/'
const key = 'incomeweave.snapshots.v1'
const titles = {
  'es-MX': 'Revisión mensual',
  'en-CA': 'Monthly review',
  'fr-CA': 'Bilan mensuel',
}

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
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('request', (request) => {
    if (
      /^https?:/.test(request.url()) &&
      new URL(request.url()).origin !== new URL(preview).origin
    )
      errors.push(request.url())
  })
  await page.addInitScript(() => {
    if (window.Notification)
      Notification.requestPermission = () => {
        throw new Error('Unexpected notification prompt')
      }
  })
  const $ = (s) => page.locator(s)
  const click = (s) => $(s).first().click()
  const field = (name, value) => $('dialog [name=' + name + ']').fill(value)
  async function submit() {
    await click('dialog .form-buttons .bright')
    await $('dialog').waitFor({ state: 'detached' })
  }
  const lang = async (l) => {
    await $('#language').selectOption(l)
    await $('html[lang="' + l + '"]').waitFor()
  }
  async function add(name, amount) {
    await click('.actions .bright')
    await field('name', name)
    await field('payer', 'Cliente Delta')
    await field('amount', amount)
    await submit()
  }
  const stored = () =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '[]'), key)
  const shot = (name, target = '.monthly') =>
    $(target).screenshot({ path: 'output/playwright/' + name + '.png' })
  async function layout() {
    assert.deepEqual(
      await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            '.monthly, .mw-table td, .mw-picker, dialog, .rv-form, .mw-form, .rv-buttons button, .mw-form button',
          ),
        ]
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className || e.tagName),
      ),
      [],
    )
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    )
  }
  async function axe() {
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
  async function save(month, keep = false, kind = 'observed') {
    await click('.mw-save')
    await $('dialog [name=month]').selectOption(month)
    await field('year', '2025')
    assert.equal(await $('dialog [name=kind]').inputValue(), kind)
    assert.equal(await $('dialog [name=device]').isChecked(), false)
    if (keep) await $('dialog [name=device]').check()
    if (month === '01') {
      await layout()
      await axe()
      if (label === 'desktop') await shot('guardar-corte', 'dialog')
    }
    await submit()
    await $('.mw-table').waitFor()
  }
  async function file(selector, extension) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      click(selector),
    ])
    assert.ok(download.suggestedFilename().endsWith(extension))
    return readFile(await download.path(), 'utf8')
  }
  async function plan() {
    await click('.mw-foot .text-btn')
    await click('.resources button')
    await $('dialog input[type=checkbox]').first().check()
    await field('hours', '5')
    await field('capital', '25')
    await submit()
    await click('.idea .btn')
    await field('schedule', 'Horario privado')
    await submit()
    assert.equal(await $('.timeline li').count(), 12)
    await click('.actions .mw-schedule')
    assert.equal(await $('dialog [name=action] option').count(), 13)
    await click('.dialog-head .icon-btn')
    await click('nav button:first-child')
  }
  async function calendar(l, withPlan, alarm) {
    await click('.mw-schedule')
    await $('.rv-form').waitFor()
    assert.match(await $('.rv-timezone').innerText(), /America\/Mexico_City/)
    assert.equal(await $('[name=alarm]').isChecked(), false)
    assert.equal(await $('dialog [name=action]').count(), withPlan ? 1 : 0)
    assert.equal(await $('.rv-eventPreview strong').innerText(), titles[l])
    const button = '.rv-form [type=submit]'
    await field('minutes', '0')
    await click(button)
    assert.match(
      await $('.rv-errorSummary').innerText(),
      { 'es-MX': /duración/, 'en-CA': /duration/, 'fr-CA': /durée/ }[l],
    )
    await field('date', '2032-01-15')
    await field('time', '15:45')
    await field('minutes', '45')
    if (alarm) {
      await $('[name=alarm]').check()
      await field('lead', '25')
    }
    let action
    if (withPlan) {
      assert.equal(await $('dialog [name=action] option').count(), 13)
      await $('dialog [name=action]').selectOption('3')
      action = await $('.rv-actionPreview').innerText()
    }
    await layout()
    await axe()
    const ics = (await file(button, '.ics')).replaceAll('\r\n ', '')
    assert.ok(ics.includes('SUMMARY:' + titles[l] + '\r\n'))
    assert.ok(ics.includes('URL:' + preview + '\r\n'))
    assert.match(ics, /DTSTART:20320115T214500Z\r\nDTEND:20320115T223000Z/)
    assert.equal(ics.includes('BEGIN:VALARM'), alarm)
    if (alarm) assert.match(ics, /TRIGGER:-PT25M/)
    if (withPlan)
      assert.ok(
        ics
          .replaceAll('\\,', ',')
          .replaceAll('\\;', ';')
          .includes('DESCRIPTION:' + action + '\r\n'),
      )
    assert.doesNotMatch(
      ics,
      /Cliente Delta|Horario privado|MXN|privado=|#secreto|Contrato/,
    )
    if (withPlan && l === 'es-MX' && label === 'desktop') {
      await $('dialog').evaluate((el) => {
        el.scrollTop = 0
      })
      await shot('revision-calendario', 'dialog')
    }
    if (withPlan && l === 'fr-CA' && label === 'WebKit iPhone 13') {
      await shot('revision-mobile-fr', 'dialog')
    }
    await click('.dialog-head .icon-btn')
  }
  try {
    await page.goto(preview)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await ctx.setOffline(true)
    await page.reload()
    await $('.mw-jump').waitFor()
    await page.evaluate(() => {
      history.replaceState(null, '', '?privado=123#secreto')
      localStorage.setItem('another-app.setting', 'untouched')
    })
    await $('.mw-jump').focus()
    await page.keyboard.press('Enter')
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      'monthly',
    )
    assert.equal(await $('.mw-table').count(), 0)
    assert.equal(await $('.mw-erase').count(), 0)
    if (label === 'desktop') await shot('cortes-vacio')
    await calendar('es-MX', false, false)
    await click('.utilities button')
    await submit()
    await save('12')
    assert.deepEqual(await stored(), [])
    assert.equal(await $('.mw-table tbody tr:first-child td').innerText(), '—')
    await click('.mw-erase')
    await submit()
    await add('Contrato', '30000')
    await add('Taller', '10000')
    await click('.mv-textButton')
    await field('expense', '20000')
    await submit()
    await save('01', true)
    await click('.mv-desktopEdit:visible, .mv-mobileEdit:visible')
    await field('amount', '15000')
    await submit()
    await save('02', true)
    assert.match(
      await $('.mw-reading').innerText(),
      /aportó menos.*total también bajó/s,
    )
    const row = (i) =>
      $('.mw-table tbody tr').nth(i).locator('td').allInnerTexts()
    assert.deepEqual(await row(0), ['75%', '60%', '-15 pts'])
    assert.deepEqual(await row(1), ['100%', '100%', '0 pts'])
    assert.deepEqual(await row(2), ['200%', '125%', '-75 pts'])
    assert.match((await row(3))[2], /-.*15,000\.00/)
    await plan()
    await layout()
    await axe()
    if (label === 'desktop') {
      await shot('cortes-escritorio')
      await page.setViewportSize({ width: 390, height: 844 })
      await layout()
      await shot('cortes-movil')
      await page.setViewportSize(profile.viewport)
    }
    const records = await stored()
    assert.equal(records.length, 2)
    await click('.mw-save')
    await field('year', '')
    await click('dialog [type=submit]')
    assert.match(await $('dialog [role=alert]').innerText(), /cuatro dígitos/)
    await field('year', '2025')
    await $('dialog [name=month]').selectOption('02')
    assert.match(await $('dialog .mw-warning').innerText(), /borrará la copia/)
    await click('dialog .ghost')
    assert.deepEqual(await stored(), records)
    assert.doesNotMatch(
      JSON.stringify(records),
      /Contrato|Taller|Cliente Delta|Horario privado/,
    )
    for (const l of Object.keys(titles)) {
      await lang(l)
      await layout()
      assert.deepEqual(await stored(), records)
      const report = JSON.parse(await file('.mw-export', '.json'))
      assert.equal(report.lang, l)
      assert.equal(report.sections[0].rows.length, 2)
      assert.match(JSON.stringify(report), /-15000\.00/)
      assert.doesNotMatch(
        JSON.stringify(report),
        /Cliente Delta|expenseKey|scenarioKey|[a-f0-9]{64}/,
      )
      await calendar(l, true, l !== 'en-CA')
    }
    await lang('es-MX')
    await $('.mv-desktopEdit:visible, .mv-mobileEdit:visible').nth(1).click()
    await field('amount', '12000')
    await submit()
    await click('.mv-textButton')
    await field('expense', '18000')
    await submit()
    await save('03')
    assert.match(
      await $('.mw-reading').innerText(),
      /gastos esenciales cambiaron.*Creció el ingreso/s,
    )
    await click('.mv-root [role=switch]:visible')
    await save('04', false, 'scenario')
    assert.match(
      await $('.mw-reading').innerText(),
      /No comparable.*simulación/,
    )
    assert.equal((await row(0)).length, 2)
    await $('.mv-root [role=switch]:visible').nth(1).click()
    await save('05', false, 'scenario')
    assert.match(await $('.mw-reading').innerText(), /supuestos/)
    assert.equal((await row(0))[1], '—')
    await click('.code-select')
    await $('dialog input[type=search]').fill('USD')
    await click('dialog .currency-option')
    await click('dialog .stack button:first-child')
    await save('06')
    assert.match(await $('.mw-reading').innerText(), /No comparable.*monedas/)
    assert.equal((await row(3)).length, 2)
    await add('Venta', '1200')
    await save('07')
    assert.match(await $('.mw-reading').innerText(), /sin ingreso recurrente/)
    await $('[name=first]').selectOption(records[1].id)
    assert.match(await $('.mw-reading').innerText(), /No comparable.*monedas/)
    assert.equal((await row(0)).length, 2)
    if (label === 'desktop') await shot('cortes-monedas')
    await $('[name=first]').selectOption(records[0].id)
    await $('[name=second]').selectOption(records[1].id)
    assert.match(await $('.mw-reading').innerText(), /aportó menos/)
    assert.deepEqual(await stored(), records)
    await page.evaluate(() => history.replaceState(null, '', location.pathname))
    await page.reload()
    await $('.mw-table').waitFor()
    assert.equal(await $('[name=first] option').count(), 2)
    assert.match(await $('.mw-reading').innerText(), /aportó menos/)
    await click('.mw-erase')
    await click('dialog .ghost')
    assert.deepEqual(await stored(), records)
    await click('.mw-erase')
    await submit()
    assert.equal(await $('.mw-table').count(), 0)
    assert.equal(await $('.demo-label').count(), 1)
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), {
      'another-app.setting': 'untouched',
      'incomeweave.language': 'es-MX',
    })
    assert.equal(await page.evaluate(() => sessionStorage.length), 0)
    assert.deepEqual(errors, [])
    console.log(
      'PASS ' +
        label +
        ' offline monthly snapshots, comparison, consent, localized JSON, 12-month plan, .ics and deletion (ES/EN/FR)',
    )
  } finally {
    await browser.close()
  }
}
await run(chromium, { viewport: { width: 1440, height: 1050 } }, 'desktop')
await run(webkit, devices['iPhone 13'], 'WebKit iPhone 13')
await run(chromium, devices['Pixel 5'], 'Chromium Pixel 5')
