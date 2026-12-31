const { test, expect } = require('@playwright/test')
const { randomUUID } = require('node:crypto')

test.beforeEach(async ({ page }) => {
  // A URL regression must never submit even synthetic credentials to a live API.
  await page.route('**/*', route => {
    const { origin } = new URL(route.request().url())
    return ['http://127.0.0.1:4173', 'http://127.0.0.1:4174'].includes(origin)
      ? route.continue() : route.abort()
  })
  page.on('pageerror', error => { throw error })
})

for (const [width, height] of [[360, 800], [768, 1024], [1366, 768], [1920, 1080]]) {
  test(`${width}px — responsive pages and visual comparison`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const pages = ['/', '/activities', '/asahi', '/recruit', '/login', '/about', '/schedule']
    const variants = process.env.BASE_DIST ? ['base', 'current'] : ['current']
    for (const variant of variants) {
      const host = variant === 'base' ? 'http://127.0.0.1:4174' : 'http://127.0.0.1:4173'
      for (const path of pages) {
        await page.goto(host + path)
        await expect(page.locator('main h1')).toBeVisible()
        if (path === '/recruit') await expect(page.getByLabel('Full name')).toBeVisible()
        if (path === '/' || path === '/activities') await expect(page.locator('.work-link').first()).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        if (variant === 'current') {
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
          expect(overflow, path).toBeLessThanOrEqual(1)
        }
        const capture = name => page.screenshot({
          path: `ci-results/${variant}/${width}-${name}.png`, fullPage: true, animations: 'disabled',
        })
        await capture(path.slice(1) || 'home')
        if (path === '/') {
          await page.locator('.wordmark .mark').hover()
          await capture('hover')
          await page.mouse.move(0, 0)
        }
      }
    }
  })
}

test('the red dot rises above the SVG without clipping', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const dot = page.locator('.wordmark circle')
  await dot.waitFor()
  const settle = () => dot.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)).then(() => true))
  await settle()
  const before = await dot.boundingBox()
  await page.locator('.wordmark .mark').hover()
  await settle()
  expect((await dot.boundingBox()).y).toBeLessThan(before.y)
  const clipped = await dot.evaluate(el => {
    const box = el.getBoundingClientRect()
    for (let parent = el.parentElement; parent; parent = parent.parentElement) {
      const bounds = parent.getBoundingClientRect()
      if (getComputedStyle(parent).overflowY !== 'visible' && box.top < bounds.top) return parent.tagName
    }
    return null
  })
  expect(clipped).toBeNull()
})

test('mobile keyboard navigation, project search and notes', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  const menu = page.getByRole('button', { name: 'Menu' })
  await menu.click()
  await expect(page.locator('#mobile-menu')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await menu.click()
  await page.locator('#mobile-menu').getByText('Work', { exact: true }).click()
  await expect(page).toHaveURL(/\/activities$/)
  await page.keyboard.press('/')
  const search = page.getByRole('searchbox')
  await expect(search).toBeFocused()
  await search.fill('Asahi')
  await page.getByRole('link', { name: 'Asahi notes' }).click()
  await expect(page).toHaveURL(/\/activities\/asahi$/)
  await page.goBack()
  await expect(search).toHaveValue('Asahi')
})

test('gallery arrows and keyboard stay synchronized', async ({ page }) => {
  await page.goto('/')
  const title = page.locator('.gallery h3')
  await title.waitFor()
  const initial = await title.innerText()
  await page.getByRole('button', { name: 'Next project' }).click()
  await expect(title).not.toHaveText(initial)
  await page.keyboard.press('ArrowLeft')
  await expect(title).toHaveText(initial)
  await page.locator('.gallery-print').click()
  await expect(page.locator('main h1')).toHaveText(initial)
})

test('sign up, restore session, sign out and sign back in', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('link', { name: 'Create account' }).click()
  const username = 'ci_' + randomUUID().slice(0, 8)
  const fillCredentials = async () => {
    await page.getByLabel('Username').fill(username)
    await page.getByLabel('Password').fill('test-only-123')
  }
  await page.getByLabel('Display name').fill('CI Member')
  await fillCredentials()
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByText('@' + username)).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  await page.reload()
  await fillCredentials()
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('@' + username)).toBeVisible()
})

test('guest application requires consent and reaches the test API', async ({ page }) => {
  await page.goto('/recruit')
  await page.getByLabel('Full name').fill('CI Guest')
  await page.getByLabel('Student ID').fill('20260001')
  await page.getByLabel('Major').fill('Computer Science')
  await page.getByLabel('Email or mobile number').fill('ci@example.org')
  await page.getByLabel('Introduction').fill('I would like to study algorithms.')
  const submit = page.getByRole('button', { name: 'Submit application' })
  await submit.click()
  await expect(page.getByRole('checkbox')).toBeFocused()
  await page.getByRole('checkbox').check()
  const receipt = page.waitForResponse(r => r.url().endsWith('/api/applications') && r.status() === 201)
  await submit.click()
  await receipt
  await expect(page.getByText('Application received')).toBeVisible()
})

test('closed recruitment hides the form', async ({ page }) => {
  await page.route('**/api/applications/status', route => route.fulfill({ json: { open: false, cohort: 'CI' } }))
  await page.goto('/recruit')
  await expect(page.getByText('Applications closed')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Submit application' })).toHaveCount(0)
})
