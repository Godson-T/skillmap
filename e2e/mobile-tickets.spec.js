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

test('first-year plan works without an AI report and saves practice without evidence fields', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Plan your first study week' }).click()
  const planner = page.getByRole('region', { name: 'Plan your study week' })
  await planner.getByLabel('Available hours per week').fill('0.5')
  await planner.getByRole('button', { name: 'Plan checkpoints' }).click()
  const task = planner.getByRole('listitem').first()
  await expect(planner.getByRole('heading', { name: 'Start today · Programming Fundamentals' })).toBeVisible()
  await task.getByText('Practice and estimate').click()
  await task.getByLabel('Minutes remaining').fill('45')
  await task.getByRole('button', { name: 'Update estimate' }).click()
  await task.getByLabel('Minutes practiced').fill('15')
  await task.getByRole('button', { name: 'Log practice' }).click()
  await expect(task).toContainText('15 min this week · 15 min carried forward')
  await expect(planner.getByText('Checkpoint evidence')).toHaveCount(0)
  await page.reload()
  await expect(planner).toContainText('15 of 30 min logged')
  await task.getByRole('button', { name: 'Mark checkpoint learned' }).click()
  await expect(planner).toContainText('Start today · Debugging and Testing')
  await planner.getByText('Programming Fundamentals · learned').click()
  await planner.getByRole('button', { name: 'Reopen checkpoint' }).click()
  await expect(task).toContainText('Programming Fundamentals')
})

test('career track uses its posting sample, graph and earned progress', async ({ page }) => {
  await page.route('**/api/market', route => route.fulfill({ json: { market: {
    sampleSize: 35, scope: 'global', skills: [{ skill: 'Statistics', count: 22 }, { skill: 'Model Evaluation', count: 10 }],
  } } }))
  await page.goto('/')
  const planner = page.getByRole('region', { name: 'Plan your study week' })
  await planner.getByLabel('Preparation track').selectOption('AI and machine learning')
  await planner.getByLabel('Available hours per week').fill('2')
  await planner.getByRole('button', { name: 'Plan checkpoints' }).click()
  await expect(planner).toContainText('35 postings for Machine Learning Engineer')
  await expect(planner).toContainText('Start today · Statistics')
  await planner.getByText('Explore the study knowledge graph').click()
  const graph = planner.getByRole('group', { name: 'Skill connections' })
  await graph.getByRole('button', { name: 'Machine Learning, Bridge skill', exact: true }).click()
  await expect(planner.getByRole('list', { name: 'Connections for Machine Learning' })).toContainText('Model Evaluation')
  await planner.getByText('Explore the study knowledge graph').click()
  await planner.getByLabel('Preparation track').selectOption('First year')
  await planner.getByRole('button', { name: 'Plan checkpoints' }).click()
  await expect(planner).toContainText('Start today · Programming Fundamentals')
  await expect(planner.getByRole('listitem').filter({ hasText: 'Model Evaluation' })).toHaveCount(0)
  await page.reload()
  await expect(planner.getByLabel('Preparation track')).toHaveValue('First year')
  await expect(planner.getByLabel('Available hours per week')).toHaveValue('2')
})

test('selected career path shares its ready tickets and prerequisite graph with the report', async ({ page }) => {
  await page.addInitScript(data => localStorage.setItem('skillmap.plan.v1', JSON.stringify({
    data, submitted: { skills: ['React'], goal: '', location: 'US' }, tab: 0, market: null,
  })), data)
  await page.goto('/')
  await page.getByRole('button', { name: 'Resume last plan' }).click()
  const planner = page.locator('#study-week')
  await planner.getByLabel('Preparation track').selectOption('Selected career path')
  await planner.getByLabel('Available hours per week').fill('1')
  await planner.getByRole('button', { name: 'Plan checkpoints' }).click()
  await expect(page.locator('#tickets-h')).toHaveText('Your next study tickets')
  const first = page.locator('#tickets .stub').first()
  const name = await first.getByRole('heading').innerText()
  await expect(planner).toContainText('Start today · ' + name)
  await expect(page.locator('#map').getByRole('button', { name: 'Programming Fundamentals, Bridge skill' })).toBeVisible()
  await first.getByRole('button', { name: 'Punch when learned' }).click()
  await expect(planner.getByText(name + ' · learned', { exact: true })).toBeVisible()
  await expect(first.getByRole('heading')).not.toHaveText(name)
})
