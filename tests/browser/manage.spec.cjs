const { test, expect } = require('@playwright/test')

// 관리 API는 합성 계정과 응답을 쓴다. 실제 권한과 저장 규칙은 new_backend의 테스트가 확인한다.
const origin = 'http://127.0.0.1:4173'
const user = { id: 'fixture', username: 'editor', displayName: 'Editor' }
const post = {
  id: '1', slug: 'first', status: 'published', version: 1, updatedAt: '2026-01-02T02:00:00Z', updatedBy: 'Editor',
  type: 'project', title: 'First', topic: 'Web', author: 'Semicolon', artwork: 'mark', summary: 'The first post.', notes: 'Notes.',
  tags: ['Web'], aliases: [], destination: null, resources: [], related: [], featured: true,
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => { throw error })
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user } }))
  await page.route('**/api/ops/access', route => route.fulfill({ status: 403, json: { error: 'Forbidden' } }))
})

/** 글을 기억하는 가짜 서버. 실제 서버처럼 버전이 다르면 거절하고, fail에 응답을 넣으면 다음 저장이 그 응답으로 실패한다 */
async function serve(page, { posts = [post], operator = false } = {}) {
  const server = { posts, editors: [], orders: [], fail: null }
  await page.route('**/api/activities', route => route.fulfill({
    json: { activities: server.posts.filter(item => item.status === 'published') },
  }))
  await page.route('**/api/manage/**', route => {
    const request = route.request()
    const method = request.method()
    const [, resource, id] = new URL(request.url()).pathname.replace('/api/manage', '').split('/')
    const body = request.postDataJSON()
    const reply = (json, status = 200) => route.fulfill({ status, json })
    if (resource === 'access') return reply({ allowed: true })
    if (resource === 'order') {
      server.orders.push(body.ids)
      server.posts = body.ids.map(key => server.posts.find(item => item.id === key))
      return reply({ ok: true })
    }
    if (resource === 'editors') {
      if (method === 'POST' && body.username === 'nobody') return reply({ error: 'No account has that username.' }, 404)
      if (method === 'POST') server.editors.push({ id: body.username, username: body.username, displayName: 'New editor' })
      if (method === 'DELETE') server.editors = server.editors.filter(item => item.id !== id)
      return reply({ editors: server.editors })
    }
    if (method === 'GET') return reply({ activities: server.posts, operator })
    if (server.fail) {
      const { status, ...json } = server.fail
      server.fail = null
      return reply(json, status)
    }
    const old = server.posts.find(item => item.id === id)
    const version = method === 'DELETE' ? Number(new URL(request.url()).searchParams.get('version')) : body.version
    if (old && old.version !== version) return reply({ error: 'Someone else saved this post.' }, 409)
    if (method === 'DELETE') {
      server.posts = server.posts.filter(item => item !== old)
      return reply({ ok: true })
    }
    const saved = { ...post, ...body, id: id ?? String(server.posts.length + 1), version: (old?.version ?? 0) + 1 }
    server.posts = old ? server.posts.map(item => item === old ? saved : item) : [saved, ...server.posts]
    return reply({ activity: saved })
  })
  return server
}

const bar = page => page.locator('.editor-bar')
const fits = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)

test('visitors and members without editor access see no way in', async ({ page }) => {
  await page.route('**/api/activities', route => route.fulfill({ json: { activities: [post] } }))
  await page.route('**/api/manage/**', route => route.request().url().endsWith('/access')
    ? route.fulfill({ json: { allowed: false } })
    : route.fulfill({ status: 403, json: { error: 'Editor access required.' } }))
  await page.goto('/activities')
  await expect(page.getByRole('link', { name: 'First notes' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Manage work' })).toHaveCount(0)
  await page.goto('/manage')
  await expect(page.getByRole('alert')).toContainText('Ask a club operator to add @editor')
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: null } }))
  await page.goto('/manage/new')
  await expect(page.locator('main').getByRole('link', { name: 'Sign in' })).toBeVisible()
})

for (const width of [360, 1366]) {
  test(`${width}px — write, preview, publish and unpublish`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const server = await serve(page)
    await page.goto('/activities')
    await page.getByRole('link', { name: 'Manage work' }).click()
    await fits(page)
    await page.getByRole('link', { name: 'New post' }).click()

    // Enter는 초안으로 저장한다. 실수로 공개되면 안 된다.
    await page.getByLabel('Title').fill('Music Bot')
    await expect(page.getByLabel('Address', { exact: false }).first()).toHaveValue('music-bot')
    await page.getByLabel('Title').press('Enter')
    await expect(page).toHaveURL(/\/manage\/edit\/music-bot$/)
    await expect(bar(page)).toContainText('Saved')
    expect(server.posts[0]).toMatchObject({ slug: 'music-bot', status: 'draft' })

    server.fail = { status: 400, error: 'Add the summary before publishing.', field: 'summary' }
    await page.getByRole('button', { name: 'Publish' }).click()
    await expect(page.getByRole('alert')).toHaveText('Add the summary before publishing.')
    await expect(page.getByLabel('Summary')).toBeFocused()

    await page.getByLabel('Summary').fill('Plays music.')
    await page.getByLabel('Notes').fill('Hello **club**.\n\n## Next\n- <b>one</b>\n\n[Docs](https://example.org)')
    await page.getByLabel('Link address').fill('https://')
    await fits(page)
    await page.getByRole('button', { name: 'Preview' }).click()
    await expect(page.getByRole('heading', { name: 'Next' })).toBeVisible()
    await expect(page.locator('.body-text li')).toHaveText('<b>one</b>')
    await expect(page.locator('.body-text a')).toHaveAttribute('href', 'https://example.org')
    await fits(page)
    await page.getByRole('button', { name: 'Back to editing' }).click()
    await page.getByLabel('Link address').fill('')

    await page.getByRole('button', { name: 'Publish' }).click()
    await page.getByRole('link', { name: 'View page' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Music Bot' })).toBeVisible()
    await page.getByRole('link', { name: 'Edit' }).click()
    await expect(page.getByLabel('Address', { exact: false }).first()).toHaveAttribute('readonly')
    await expect(page.getByRole('button', { name: 'Delete draft' })).toHaveCount(0)

    await page.getByRole('button', { name: 'Unpublish' }).click()
    page.on('dialog', dialog => dialog.accept())
    await page.getByRole('button', { name: 'Delete draft' }).click()
    await expect(page).toHaveURL(/\/manage$/)
    expect(server.posts).toHaveLength(1)

    await page.getByRole('link', { name: 'New post' }).click()
    await expect(page.getByLabel('Title')).toHaveValue('')
  })
}

test('unsaved text survives leaving, a lost session and a conflict', async ({ page }) => {
  const server = await serve(page)
  await page.goto('/manage/edit/first')
  await page.getByLabel('Topic').fill('My topic')
  await page.goto('/activities')
  await expect(page.getByRole('link', { name: 'First notes' })).toBeVisible()
  await page.goto('/manage/edit/first')
  await expect(page.getByLabel('Topic')).toHaveValue('My topic')

  server.fail = { status: 401, error: 'Unauthorized' }
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('alert')).toContainText('Your session ended')
  server.posts = [{ ...post, topic: 'Their topic', version: 2 }]
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('alert')).toHaveText('Someone else saved this post.')
  await expect(page.getByLabel('Topic')).toHaveValue('My topic')
  expect(server.posts[0].topic).toBe('Their topic')

  page.on('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Discard changes' }).click()
  await expect(page.getByLabel('Topic')).toHaveValue('Their topic')
  await page.reload()
  await expect(page.getByLabel('Topic')).toHaveValue('Their topic')
})

test('changing the address of a draft keeps the editor open', async ({ page }) => {
  const server = await serve(page, { posts: [{ ...post, status: 'draft' }] })
  await page.goto('/manage/edit/first')
  const address = page.getByLabel('Address', { exact: false }).first()
  await address.fill('second')
  // 공개 목록이 늦게 와도 편집 화면이 닫히면 안 된다.
  let release
  await page.route('**/api/activities', async route => {
    await new Promise(resolve => { release = resolve })
    await route.fulfill({ json: { activities: [] } })
  })
  await address.press('Enter')
  await expect.poll(() => typeof release).toBe('function')
  expect(server.posts[0].slug).toBe('second')
  await page.getByLabel('Topic').fill('Written while saving', { timeout: 2000 })
  release()
  await expect(page).toHaveURL(/\/manage\/edit\/second$/)
  await expect(page.getByLabel('Topic')).toHaveValue('Written while saving')
  await expect(bar(page)).toContainText('Unsaved changes')

  // 내가 방금 저장한 글을 다른 사람이 고친 것으로 보면 안 된다.
  await page.route('**/api/activities', route => route.fulfill({ json: { activities: [] } }))
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(bar(page)).toContainText('Saved')
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(server.posts[0]).toMatchObject({ topic: 'Written while saving', version: 3 })
})

test('a draft someone else has changed is not deleted', async ({ page }) => {
  const server = await serve(page, { posts: [{ ...post, status: 'draft' }] })
  await page.goto('/manage/edit/first')
  await expect(page.getByLabel('Topic')).toHaveValue('Web')
  server.posts = [{ ...post, status: 'draft', topic: 'Their topic', version: 2 }]
  page.on('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Delete draft' }).click()
  await expect(page.getByRole('alert')).toHaveText('Someone else saved this post.')
  expect(server.posts).toHaveLength(1)
  // 고친 것이 없어도 다른 사람의 글을 불러올 수 있어야 한다.
  await page.getByRole('button', { name: 'Discard changes' }).click()
  await expect(page.getByLabel('Topic')).toHaveValue('Their topic')
})

test('order changes reach the public list, and only operators manage editors', async ({ page }) => {
  const server = await serve(page, { operator: true, posts: ['A', 'B', 'C'].map((title, i) => ({ ...post, id: String(i), slug: title.toLowerCase(), title })) })
  await page.goto('/manage')
  const down = page.getByRole('button', { name: 'Move A down' })
  await down.click()
  await down.press('Enter')
  await expect(page.getByRole('button', { name: 'Move A down' })).toBeDisabled()
  await expect.poll(() => server.orders).toEqual([['1', '0', '2'], ['1', '2', '0']])

  await page.getByLabel('Username').fill('nobody')
  await page.getByRole('button', { name: 'Add editor' }).click()
  await expect(page.getByRole('alert')).toHaveText('No account has that username.')
  await page.getByLabel('Username').fill('writer')
  await page.getByRole('button', { name: 'Add editor' }).click()
  await expect(page.getByText('@writer')).toBeVisible()
  page.on('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Remove writer' }).click()
  await expect(page.getByText('@writer')).toHaveCount(0)

  await page.getByRole('link', { name: 'Work', exact: true }).first().click()
  await expect(page.locator('.work-title')).toHaveText(['B', 'C', 'A'])
})

test('an empty archive says so', async ({ page }) => {
  await page.route('**/api/activities', route => route.fulfill({ json: { activities: [] } }))
  for (const path of ['/', '/activities']) {
    await page.goto(path)
    await expect(page.getByText('Nothing has been published yet.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Clear search and filters' })).toHaveCount(0)
  }
})

test('a blocked sign-in says how long to wait', async ({ page }) => {
  await page.route('**/api/auth/me', route => route.fulfill({ json: { user: null } }))
  await page.route('**/api/auth/login', route => route.fulfill({ status: 429, json: { error: 'Blocked' } }))
  await page.goto('/login')
  await page.getByLabel('Username').fill('editor')
  await page.getByLabel('Password').fill('test-only-123')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toContainText('wait 15 minutes')
})

test('a stopped server shows the saved copy and never claims a page is missing', async ({ page }) => {
  await page.route('**/api/activities', route => route.fulfill({ status: 502, body: 'Bad gateway' }))
  await page.goto('/')
  await expect(page.locator('.work-link').first()).toBeVisible()
  await page.goto('/activities')
  await expect(page.getByText('This is a saved copy')).toBeVisible()
  await page.goto('/activities/written-yesterday')
  await expect(page.getByRole('heading', { name: 'Couldn’t load this page' })).toBeVisible()
  await page.route('**/api/activities', route => route.fulfill({ json: { activities: [post] } }))
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
})
