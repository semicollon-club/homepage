const { test, expect } = require('@playwright/test')

const sha = 'a'.repeat(40)
const user = { id: 'fixture', username: 'operator', displayName: 'Operator' }
const at = Date.parse('2026-01-02T02:00:00Z')
const point = { at, cpu: 42, memory: 61, disk: 25 }
const metrics = {
  env: 'dev', commit: sha, database: { connections: 4, limit: 100, ms: 5 },
  traffic: { requests: 24, errors: 1, errorPercent: 4.2, meanMs: 18 },
  host: {
    ...point, stale: false, uptime: 2045, alerts: ['copy_failed'],
    backup: { scheduled: true, failed: false, verifiedAt: at, copiedAt: at - 86400000, copy: 'failed' },
    series: Array.from({ length: 60 }, (_, i) => ({ ...point, at: at - i * 60000, cpu: i + 15 })),
    services: ['dev', 'production'].map(env => ({ env, alive: true, ready: true, ms: 18, sha, autoDeploy: true, boot: true })),
    events: [{ env: 'dev', sha, at }],
  },
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => { throw error })
  await page.route('**/*', route => new URL(route.request().url()).origin === 'http://127.0.0.1:4173'
    ? route.continue() : route.abort())
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }))
})

test('signed out and non-operator accounts do not load operations data', async ({ page }) => {
  let queries = 0
  await page.route('**/api/ops/**', route => {
    if (!route.request().url().endsWith('/access')) queries++
    return route.fulfill({ status: 403, json: { error: 'Forbidden' } })
  })
  await page.route('**/api/metrics', route => route.fulfill({ status: 403, json: { error: 'Forbidden' } }))
  await page.goto('/login')
  await expect(page.getByText('@operator')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Operations' })).toHaveCount(0)
  await page.goto('/ops')
  await expect(page.getByRole('alert')).toContainText('Operator access required')
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: null } }))
  await page.reload()
  await expect(page.locator('main').getByRole('link', { name: 'Sign in' })).toBeVisible()
  expect(queries).toBe(0)
})

for (const width of [360, 1366]) {
  test(`${width}px — operations, stale samples and revoked access`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.route('**/api/ops/access', route => route.fulfill({ json: { allowed: true } }))
    await page.route('**/api/metrics', route => route.fulfill({ json: metrics }))
    await page.route('**/api/ops/releases', route => route.fulfill({ json: { reports: [
      { repo: 'be', pending: null, history: [{ sha, at: new Date(at).toISOString(), state: 'success', url: 'https://github.com/' }] },
      { repo: 'fe', pending: { count: 1, titles: ['Update navigation'], url: 'https://github.com/' }, history: null },
    ] } }))
    await page.route('**/api/ops/command?*', route => {
      const q = new URL(route.request().url()).searchParams.get('q')
      return route.fulfill({ json: { text: 'Result of ' + q } })
    })
    await page.goto('/login')
    await page.getByRole('link', { name: 'Operations' }).click()
    await expect(page.getByText('Backup copy failed')).toBeVisible()
    await expect(page.getByText('4 / 100')).toBeVisible()
    await page.getByText('Next release · 1 commit').click()
    await expect(page.getByText('Update navigation')).toBeVisible()
    await page.getByRole('textbox', { name: 'Query' }).fill('/deploy production')
    await page.getByRole('button', { name: 'Run', exact: true }).click()
    await expect(page.locator('output')).toContainText('Choose a query')
    await page.getByRole('button', { name: '/deploy status' }).click()
    await page.getByRole('button', { name: 'Run', exact: true }).click()
    await expect(page.locator('output')).toHaveText('Result of /deploy status')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
    await page.route('**/api/metrics', route => route.fulfill({ json: { ...metrics, host: { ...metrics.host, stale: true } } }))
    await page.getByRole('button', { name: 'Refresh' }).click()
    await expect(page.getByText(/Server data is stale/)).toBeVisible()
    await expect(page.getByText('Backup copy failed')).toHaveCount(0)
    await page.route('**/api/metrics', route => route.fulfill({ status: 403, json: { error: 'Forbidden' } }))
    await page.getByRole('button', { name: 'Refresh' }).click()
    await expect(page.getByRole('alert')).toContainText('Operator access required')
    await expect(page.locator('output')).toHaveCount(0)
  })
}
