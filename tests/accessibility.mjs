import AxeBuilder from '@axe-core/playwright'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
const ctx = await browser.newContext({
  reducedMotion: 'reduce',
  locale: 'fr-CA',
})
const page = await ctx.newPage()
let failures = 0
async function scan(label) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  for (const item of violations) {
    console.log(
      label,
      item.id,
      item.nodes.map((n) => n.target[0]).join(' '),
      item.nodes[0].failureSummary,
    )
    failures++
  }
}
try {
  await page.goto(
    process.env.PREVIEW_URL ||
      'http://localhost:4187/herramientas/incomeweave/',
  )
  await page.locator('.mv-root').waitFor()
  await scan('Map')
  await page.locator('.guide-open').click()
  await scan('Guide')
  await page.locator('.guide-next').click()
  await page.keyboard.press('Tab')
  assert.equal(
    await page.evaluate(() => document.activeElement.getAttribute('role')),
    'switch',
  )
  await page.keyboard.press('Space')
  await scan('Guide loss')
  await page.locator('.guide-next').click()
  await scan('Guide summary')
  await page.keyboard.press('Escape')
  await page.locator('.guide-open').waitFor()
  const first = page.getByRole('switch').first()
  await first.focus()
  await page.keyboard.press('Space')
  assert.equal(await first.getAttribute('aria-checked'), 'false')
  await scan('Loss')
  await page.locator('.actions .bright').focus()
  await page.keyboard.press('Enter')
  await page.locator('dialog').waitFor()
  await scan('Editor')
  await page.keyboard.press('Escape')
  await page.locator('dialog').waitFor({ state: 'detached' })
  assert.equal(
    await page
      .locator('.actions .bright')
      .evaluate((node) => node === document.activeElement),
    true,
    'Focus returns to opener',
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await scan('Mobile')
  await page.locator('nav button').nth(1).click()
  await scan('Explore')
  await page.locator('.resources button').click()
  await scan('Resources')
  assert.equal(failures, 0)
  console.log(
    'PASS axe WCAG A/AA checks and keyboard interaction, reduced motion',
  )
} finally {
  await browser.close()
}
