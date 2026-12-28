import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { rewrites, headers } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url)))
const routes = rewrites.filter(r => r.source === '/api/:path*')
const matches = (rule, host) => !rule.has || rule.has.every(condition =>
  condition.type === 'host' && new RegExp(condition.value).test(host))

for (const [host, env] of Object.entries({
  'semicollon.com': 'production',
  'www.semicollon.com': 'production',
  'dev.semicollon.com': 'dev',
  'homepage-git-feature-123.vercel.app': 'dev',
  'unknown.semicollon.com': null,
  'semicollon.com.example.org': null,
  'notsemicollon.com': null,
  'dev.semicollon.com.example.org': null,
  'localhost': null,
})) {
  test(`API route and indexing for ${host}`, () => {
    const targets = routes.filter(rule => matches(rule, host)).map(rule => rule.destination)
    const port = env === 'dev' ? ':8443' : ''
    assert.deepEqual(targets, env ? [`https://gpu-server.tail17099d.ts.net${port}/:path*`] : [])
    const noindex = headers.some(rule => matches(rule, host) &&
      rule.headers.some(h => h.key === 'X-Robots-Tag' && h.value === 'noindex'))
    assert.equal(noindex, env === 'dev')
  })
}

test('SPA fallback never handles API requests', () => {
  const fallback = rewrites.filter(r => !routes.includes(r))
  assert.equal(fallback.length, 1)
  const path = new RegExp('^' + fallback[0].source + '$')
  for (const url of ['/api', '/api/health', '/api/auth/me']) assert.equal(path.test(url), false)
  for (const url of ['/', '/activities/asahi', '/login', '/ops']) assert.equal(path.test(url), true)
})
