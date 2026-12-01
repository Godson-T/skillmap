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
    await page.getByRole('button', { name: 'Resume last plan' }).click()
    const shortcut = page.getByRole('link', { name: /View learning tickets/ })
    await expect(shortcut).toBeInViewport({ ratio: 1 })
    await shortcut.tap()
    const first = page.locator('#tickets .stub').first()
    await expect(first.getByRole('heading')).toBeInViewport()
    await expect(first).toHaveCSS('mask-image', 'none')
    const punch = first.getByRole('button')
    await punch.tap()
    await expect(punch).toHaveAttribute('aria-pressed', 'true')
    await punch.tap()
    await expect(punch).toHaveAttribute('aria-pressed', 'false')
    await page.getByText('Why this order?', { exact: true }).tap()
    await expect(page.getByRole('link', { name: 'Original SIGIR paper' })).toBeVisible()
    await expect(page.getByRole('table', { name: 'Inputs to the ticket ranking' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}

test('first-year plan works without an AI report and saves practice and evidence', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Plan your first study week' }).click()
  const planner = page.getByRole('region', { name: 'Plan your study week' })
  await planner.getByLabel('Available hours per week').fill('0.5')
  await planner.getByRole('button', { name: 'Plan checkpoints' }).click()
  const task = planner.getByRole('listitem').first()
  await expect(planner.getByRole('heading', { name: 'Start today · Programming Fundamentals' })).toBeVisible()
  await task.getByLabel('Minutes remaining').fill('45')
  await task.getByRole('button', { name: 'Update estimate' }).click()
  await task.getByLabel('Minutes practiced').fill('15')
  await task.getByRole('button', { name: 'Log practice' }).click()
  await expect(task).toContainText('15 min this week · 15 min carried forward')
  await task.getByText('Checkpoint evidence').click()
  await task.getByLabel('Repository or project URL').fill('https://example.org/project')
  await task.getByLabel('Reproduction steps and result').fill('Run the quiz tests. Three passed.')
  await task.getByRole('button', { name: 'Save evidence' }).click()
  await expect(task.getByRole('status')).toContainText('saved')
  await page.reload()
  await expect(planner).toContainText('15 of 30 min logged')
  await task.getByText('Checkpoint evidence').click()
  await expect(task.getByLabel('Reproduction steps and result')).toHaveValue('Run the quiz tests. Three passed.')
  await task.getByRole('button', { name: 'Mark checkpoint learned' }).click()
  await expect(planner).toContainText('Start today · Debugging and Testing')
  await planner.getByText('Programming Fundamentals · learned').click()
  await planner.getByRole('button', { name: 'Reopen checkpoint' }).click()
  await expect(task).toContainText('Programming Fundamentals')
})
