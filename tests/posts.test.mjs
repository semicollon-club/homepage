import test from 'node:test'
import assert from 'node:assert/strict'
import { isLink, parseNotes, parseSpans } from '../src/lib/notes.ts'
import { blankForm, slugify, toForm, toInput, withoutBlankLinks } from '../src/lib/postForm.ts'

test('notes split into paragraphs, headings, lists and code', () => {
  assert.deepEqual(parseNotes('첫 줄\n둘째 줄\r\n\r\n## 만든 이유\n- 하나\n- 둘\n\n끝'), [
    { kind: 'text', text: '첫 줄\n둘째 줄' },
    { kind: 'heading', text: '만든 이유' },
    { kind: 'list', items: ['하나', '둘'] },
    { kind: 'text', text: '끝' },
  ])
  assert.deepEqual(parseNotes('text\n- item\nafter'), [
    { kind: 'text', text: 'text' }, { kind: 'list', items: ['item'] }, { kind: 'text', text: 'after' },
  ])
  assert.deepEqual(parseNotes('```ts\nconst a = 1\n\n- not a list\n```\ndone'), [
    { kind: 'code', text: 'const a = 1\n\n- not a list' }, { kind: 'text', text: 'done' },
  ])
  assert.deepEqual(parseNotes('```\nunclosed'), [{ kind: 'code', text: 'unclosed' }])
  assert.deepEqual(parseNotes('#hashtag and -dash'), [{ kind: 'text', text: '#hashtag and -dash' }])
  assert.deepEqual(parseNotes(' \n\n'), [])
})

test('marks inside a line, with unsafe addresses left as plain text', () => {
  assert.deepEqual(parseSpans('Use **bold**, `a*b` and [site](https://example.org/a?b=1).'), [
    { kind: 'text', text: 'Use ' }, { kind: 'strong', text: 'bold' }, { kind: 'text', text: ', ' },
    { kind: 'code', text: 'a*b' }, { kind: 'text', text: ' and ' },
    { kind: 'link', text: 'site', url: 'https://example.org/a?b=1' }, { kind: 'text', text: '.' },
  ])
  assert.deepEqual(parseSpans('See https://example.org/x, ok'), [
    { kind: 'text', text: 'See ' }, { kind: 'link', text: 'https://example.org/x', url: 'https://example.org/x' }, { kind: 'text', text: ', ok' },
  ])
  for (const text of ['[x](javascript:alert)', '[x](//evil.example)', '[x](/\\evil.example)', '<b>html</b>']) {
    assert.deepEqual(parseSpans(text), [{ kind: 'text', text }])
  }
})

test('links are https addresses or pages on this site', () => {
  for (const url of ['/', '/asahi', '/recruit#faq', 'https://example.org']) assert.equal(isLink(url), true, url)
  for (const url of ['', 'asahi', '//evil.example', '/\\evil.example', '/a b', 'http://example.org', 'https://', 'javascript:alert(1)']) {
    assert.equal(isLink(url), false, url)
  }
})

test('addresses come from English titles', () => {
  assert.equal(slugify('  GeulPU: GPU Inference! '), 'geulpu-gpu-inference')
  assert.equal(slugify('Café №5'), 'cafe-no5')
  assert.equal(slugify('음악 봇'), '')
  assert.match(slugify('a '.repeat(80)), /^[a-z0-9]+(-[a-z0-9]+)*$/)
})

test('a saved post survives the form unchanged, and blank rows are dropped', () => {
  const content = {
    slug: 'a', title: 'A', topic: 'T', type: 'study', author: 'Me', artwork: 'bars', summary: 'S', notes: 'N',
    tags: ['One', 'Two words'], aliases: ['별칭'], destination: null, resources: [{ label: 'L', url: '/asahi' }], related: ['b'], featured: true,
  }
  const post = { ...content, id: '1', status: 'published', version: 3, updatedAt: '2026-01-01T00:00:00Z', updatedBy: null }
  assert.deepEqual(toInput(toForm(post), 'published'), { ...content, status: 'published' })

  const form = { ...blankForm, tags: ' a, ,b,a ', destination: { label: ' ', url: '' }, resources: [{ label: '', url: ' ' }, { label: 'x', url: '' }] }
  const input = toInput(withoutBlankLinks(form), 'draft')
  assert.deepEqual([input.tags, input.destination, input.resources], [['a', 'b'], null, [{ label: 'x', url: '' }]])
})
