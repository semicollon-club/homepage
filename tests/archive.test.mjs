import test from 'node:test'
import assert from 'node:assert/strict'
import { savedActivities as activities } from '../src/data/activities.ts'
import { suggestions } from '../src/data/answers.ts'
import { isLink } from '../src/lib/notes.ts'
import * as work from '../src/lib/work.ts'
import * as asahi from '../src/lib/answers.ts'

const { workPath } = work
const bySlug = slug => work.bySlug(activities, slug)
const filterWork = (...query) => work.filterWork(activities, ...query)
const findAnswers = question => asahi.findAnswers(activities, question)

test('stable, unique archive paths and valid related links', () => {
  for (const item of activities) {
    assert.match(item.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.equal(bySlug(item.slug), item)
    for (const slug of item.related ?? []) assert.ok(bySlug(slug))
    for (const link of [item.destination, ...item.resources ?? []].filter(Boolean)) {
      assert.ok(isLink(link.url), link.url)
    }
  }
  assert.equal(workPath(bySlug('gpu-inference')), '/activities/gpu-inference')
  const archived = { ...bySlug('gpu-inference'), destination: undefined }
  assert.equal(workPath(archived), '/activities/gpu-inference')
})

test('the home page shows picked work, or the first three when nothing is picked', () => {
  const slugs = items => work.featured(items).map(item => item.slug)
  assert.deepEqual(slugs(activities), ['gpu-inference', 'asahi', 'algorithms'])
  assert.deepEqual(slugs(activities.slice(2)), ['algorithms'])
  assert.deepEqual(slugs(activities.map(item => ({ ...item, featured: false }))), ['gpu-inference', 'asahi', 'algorithms'])
  assert.deepEqual(slugs([]), [])
})

test('titles outrank tags and descriptions', () => {
  assert.equal(filterWork('Geul')[0].slug, 'geul')
  assert.equal(filterWork('  geUL pu  ')[0].slug, 'gpu-inference')
  assert.equal(filterWork('GeulPUv2')[0].slug, 'gpu-inference')
  assert.equal(filterWork('GPU CUDA')[0].slug, 'gpu-inference')
})

test('Korean aliases, types and tags narrow the same index', () => {
  assert.equal(filterWork('추론 엔진', 'project', 'GPU')[0].slug, 'gpu-inference')
  assert.equal(filterWork('아사히')[0].slug, 'asahi')
  assert.equal(filterWork('알고리즘', 'study')[0].slug, 'algorithms')
  assert.equal(filterWork('wwoosshh', 'research')[0].slug, 'entail')
  assert.deepEqual(filterWork('아사히', 'research'), [])
  assert.deepEqual(filterWork('not-an-activity'), [])
  assert.equal(filterWork(' ').length, activities.length)
})

test('public answers link to the relevant page and decline unknown topics', () => {
  for (const suggestion of suggestions) assert.ok(findAnswers(suggestion)[0].path.startsWith('/'))
  assert.equal(findAnswers('언제 모여요?')[0].path, '/schedule')
  assert.equal(findAnswers('비전공자도 지원할 수 있나요?')[0].path, '/recruit')
  assert.equal(findAnswers('초보도 지원할 수 있어요?')[0].path, '/recruit#faq')
  assert.equal(findAnswers('When can I apply?')[0].path, '/recruit#apply')
  assert.equal(findAnswers('What is Geul?')[0].path, '/activities/geul')
  assert.equal(findAnswers('추론 엔진 알려줘')[0].path, '/activities/gpu-inference')
  assert.equal(findAnswers('아사히는 뭐야?')[0].path, '/activities/asahi')
  assert.deepEqual(findAnswers(''), [])
  assert.deepEqual(findAnswers('What is for lunch?'), [])
})

test('answers follow the current posts and quote only their first paragraph', () => {
  const post = { ...activities[0], slug: 'music-bot', title: 'Music Bot', aliases: ['음악 봇'],
    summary: 'Plays music.', notes: '## Why\n\nWe wanted **shared** [queues](/asahi).\n\n- one\n\nMore.' }
  const [answer] = asahi.findAnswers([post], '음악 봇 알려줘')
  assert.deepEqual(answer, { source: 'Music Bot', path: '/activities/music-bot', text: 'Plays music. We wanted shared queues.' })
  assert.deepEqual(asahi.findAnswers([], '음악 봇 알려줘'), [])
})
