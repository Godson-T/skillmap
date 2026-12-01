import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const report = JSON.parse(readFileSync(new URL('../tests/fixtures/report.json', import.meta.url), 'utf8'))

test('form → results smoke', async ({ page }) => {
  let apiRequests = 0
  page.on('request', req => { if (new URL(req.url()).pathname.startsWith('/api/')) apiRequests++ })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: async ({ text }) => { window.sharedRoute = text } })
  })
  let sent
  await page.route('**/api/analyze', async (route) => {
    sent = route.request().postDataJSON()
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ requestId: 'e2e', report, meta: { estimate: true, disclaimer: 'E2E disclaimer.' } }),
    })
  })

  await page.route('**/api/market', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ requestId: 'm', market: {
      source: 'Public Greenhouse and Lever job boards', fetchedAt: '2026-10-11T12:00:00.000Z', role: 'Full Stack Developer',
      location: 'India', scope: 'global', localMatches: 3, sampleSize: 25, lowSample: true, companies: ['Acme'],
      boards: { queried: 20, ok: 19 }, skills: [{ skill: 'Docker', count: 20, share: 80, employerCount: 1, example: { company: 'Acme', url: 'https://example.com/docker' } }], postings: [],
    } }),
  }))

  await page.goto('/')
  await expect(page).toHaveTitle(/^SkillMap/)

  const skills = page.getByRole('combobox', { name: /your skills/i })
  await skills.fill('Java')
  await page.getByRole('option', { name: 'JavaScript', exact: true }).dispatchEvent('mousedown')
  await skills.fill('Operating Systems')
  await skills.press('Enter')
  await skills.fill('React')
  await skills.press('Enter')
  await page.getByRole('combobox', { name: /target role/i }).fill('Full Stack Developer')
  await page.getByLabel('Region').selectOption('India')
  await page.getByRole('button', { name: /Plan my route/ }).click()
  const expectMapAtTop = async () => {
    await expect(page.locator('main section[id]').first()).toHaveAttribute('id', 'map')
    await expect.poll(() => page.locator('#map').evaluate(el =>
      Math.abs(el.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop))
    )).toBeLessThan(3)
  }
  await expectMapAtTop()

  await expect(page.getByRole('heading', { name: 'Your next three tickets' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your timetable' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Full Stack Track' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('heading', { name: 'What real job postings ask for' })).toBeVisible()
  await expect(page.getByText('Only 3 matching postings in India')).toBeVisible()
  await expect(page.getByText(/You hold \d+ of \d+ tickets/)).toBeVisible()
  const map = page.getByRole('group', { name: 'Skill connections' })
  await expect(map).toBeVisible()
  const station = map.getByRole('button', { name: 'TypeScript, Bridge skill' })
  await station.click()
  const links = page.getByRole('list', { name: 'Connections for TypeScript' })
  for (const label of ['CS Fundamentals', 'Operating Systems', 'Data Structures & Algorithms']) {
    await expect(map.getByRole('button', { name: new RegExp('^' + label + ',') })).toBeVisible()
  }
  await expect(map.getByRole('button', { name: /Teamwork|Communication|Problem Solving/ })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Soft skills' })).toContainText('Teamwork')
  await links.getByRole('button', { name: /To Full Stack Developer/ }).click()
  await expect(map.getByRole('button', { name: 'Full Stack Developer, Target role' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByText('Select a skill to trace its connections.')).toBeVisible()
  await expect(page.getByRole('button', { name: /print|save as pdf/i })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Share route' })).toBeVisible()
  const docker = map.getByRole('button', { name: 'Docker, Bridge skill' })
  await docker.click()
  const detail = page.locator('.station-actions')
  await expect(detail).toContainText('20 of 25 postings worldwide')
  await expect(detail).toContainText('Containerize a small API')
  await expect(detail).toContainText('Full Stack Track')
  await detail.getByRole('button', { name: 'Mark as learned' }).click()
  await expect(docker).toHaveCount(0)
  await expect(page.locator('.wallet')).toContainText('Docker (learned)')
  await expect(page.getByRole('list', { name: 'Next skills to learn' }).locator('.ticket-checkpoint')).toHaveCount(3)
  await expect(page.getByRole('button', { name: /^Learned$/ })).toBeVisible()

  const completed = page.getByRole('list', { name: 'Completed career tickets' })
  await expect(completed).toContainText('Docker')
  await completed.getByRole('button', { name: 'Learned' }).click()
  const tickets = page.getByRole('list', { name: 'Next skills to learn' })
  const dockerTicket = tickets.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Docker', exact: true }) })
  await dockerTicket.getByText('Checkpoint evidence').click()
  await dockerTicket.getByLabel('Repository or project URL').fill('https://example.org/docker-api')
  await dockerTicket.getByLabel('Reproduction steps and result').fill('Run docker compose up, then check the API health response.')
  await dockerTicket.getByRole('button', { name: 'Save evidence' }).click()
  await expect(dockerTicket.getByRole('status')).toContainText('saved')
  await dockerTicket.getByText('Checkpoint evidence').click()
  const ranking = page.locator('.ticket-ranking summary')
  await ranking.focus()
  await page.keyboard.press('Enter')
  const rankTable = page.getByRole('table', { name: 'Inputs to the ticket ranking' })
  await expect(rankTable.getByRole('row', { name: /Docker/ })).toContainText('1')
  await expect(page.getByRole('progressbar', { name: 'Skills held on this path' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(rankTable).toBeHidden()
  await expect(tickets).toContainText('worldwide')
  await page.getByLabel('Career path', { exact: true }).selectOption('1')
  await expect(page.getByRole('tab', { name: 'Platform Track' })).toHaveAttribute('aria-selected', 'true')
  await expect(docker).toHaveClass(/on-path/)
  await expect(station).toHaveCount(0)
  await docker.click()
  await expect(detail).toContainText('DevOps Engineer')
  await expect(tickets).not.toContainText('Kubernetes')
  await page.getByRole('button', { name: 'Share route' }).click()
  const summary = await page.evaluate(() => window.sharedRoute)
  expect(summary).toContain('20 of 25 real postings worldwide')
  expect(summary).toContain('Platform Track')
  expect(summary).toContain('Docker')
  expect(summary).not.toContain('TypeScript')
  expect(apiRequests).toBe(2)
  await page.reload()
  await page.getByRole('button', { name: 'Resume last plan' }).click()
  await expectMapAtTop()
  await expect(page.getByRole('tab', { name: 'Platform Track' })).toHaveAttribute('aria-selected', 'true')
  await expect(tickets).toContainText('20 of 25')
  await expect(tickets).toContainText('worldwide')
  await expect(tickets.getByRole('button', { name: 'Punch when learned' }).first()).toBeVisible()
  await expect(page.getByLabel('Region')).toHaveValue('India')
  await expect(page.getByRole('combobox', { name: /target role/i })).toHaveValue('Full Stack Developer')
  await expect(page.locator('#postings .source')).toContainText('2026')
  await dockerTicket.getByText('Checkpoint evidence').click()
  await expect(dockerTicket.getByLabel('Repository or project URL')).toHaveValue('https://example.org/docker-api')
  await expect(dockerTicket.getByLabel('Reproduction steps and result')).toContainText('docker compose up')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('skillmap.plan.v1')))
  expect(saved.market.fetchedAt).toBe('2026-10-11T12:00:00.000Z')
  await expect(tickets.getByRole('link', { name: 'See Acme posting' })).toHaveAttribute('href', 'https://example.com/docker')
  await expect(tickets).toContainText('Across 1 employer.')
  expect(apiRequests).toBe(2)
  let refreshes = 0
  await page.route('**/api/market', async route => {
    refreshes++
    expect(route.request().postDataJSON()).toEqual({ goal: sent.goal, location: sent.location })
    if (refreshes === 1) {
      await route.fulfill({ status: 503, json: { error: { message: 'Temporarily unavailable' } } })
    } else {
      await route.fulfill({ json: { market: { ...saved.market, fetchedAt: '2026-11-12T12:00:00.000Z',
        skills: [{ skill: 'Docker', count: 22, share: 88 }] } } })
    }
  })
  const refresh = page.getByRole('button', { name: 'Refresh postings' })
  await refresh.click()
  await expect(page.getByText(/Showing the previous sample/)).toBeVisible()
  await expect(tickets).toContainText('20 of 25')
  await refresh.click()
  await expect(tickets).toContainText('22 of 25')
  await expect(page.getByRole('tab', { name: 'Platform Track' })).toHaveAttribute('aria-selected', 'true')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('skillmap.plan.v1')).market.fetchedAt)).toBe('2026-11-12T12:00:00.000Z')
  expect(apiRequests).toBe(4)
  expect(refreshes).toBe(2)
  expect(sent.goal).toBe('Full Stack Developer')
  expect(sent.location).toBe('India')
  expect(sent.skills).toEqual(['JavaScript', 'Operating Systems', 'React'])
})
