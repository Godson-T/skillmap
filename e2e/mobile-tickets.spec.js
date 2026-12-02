import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const data = JSON.parse(readFileSync(new URL('../tests/fixtures/report.json', import.meta.url), 'utf8'))

for (const width of [320, 390, 412]) {
  test(`reach and punch tickets from the map at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(data => {
      localStorage.setItem('skillmap.plan.v1', JSON.stringify({
        data, submitted: { skills: ['React'], goal: '', location: 'US' }, tab: 0, market: null,
      }))
    }, data)
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Plan your study week' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Resume last plan' }).click()
    const shortcut = page.getByRole('link', { name: /View learning tickets/ })
    await expect(shortcut).toBeInViewport({ ratio: 1 })
    await shortcut.tap()
    const first = page.locator('#tickets .stub').first()
    await expect(first.getByRole('heading')).toBeInViewport()
    await expect(first).toHaveCSS('mask-image', 'none')
    const punch = first.getByRole('button')
    await punch.tap()
    const completed = page.getByRole('list', { name: 'Completed career tickets' })
    await expect(completed.getByRole('button', { name: 'Learned' })).toHaveAttribute('aria-pressed', 'true')
    await completed.getByRole('button', { name: 'Learned' }).tap()
    await expect(punch).toHaveAttribute('aria-pressed', 'false')
    await page.getByText('Why this order?', { exact: true }).tap()
    await expect(page.getByRole('link', { name: 'Original SIGIR paper' })).toBeVisible()
    await expect(page.getByRole('table', { name: 'Inputs to the ticket ranking' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}

test('focus shortcut opens the next ready foundation and advances after completion', async ({ page }) => {
  await page.addInitScript(data => localStorage.setItem('skillmap.plan.v1', JSON.stringify({
    data, submitted: { skills: ['React'], goal: '', location: 'US' }, tab: 0, market: null,
  })), data)
  await page.goto('/')
  await page.getByRole('button', { name: 'Resume last plan' }).click()
  for (const skill of ['Programming Fundamentals', 'CS Fundamentals', 'Data Structures & Algorithms']) {
    await page.getByRole('button', { name: 'Focus first · ' + skill, exact: true }).click()
    await expect(page.locator('.graph-selection h3')).toHaveText(skill)
    await page.locator('.station-actions').getByRole('button', { name: 'Mark as learned' }).click()
  }
  await expect(page.getByRole('button', { name: 'Focus first · Operating Systems' })).toBeVisible()
})
