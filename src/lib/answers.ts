import type { Activity } from '../data/activities.ts'
import { answers } from '../data/answers.ts'
import { firstParagraph } from './notes.ts'
import { filterWork, normalize, workPath } from './work.ts'

function matches(question: string, keyword: string) {
  if (/[가-힣]/.test(keyword)) return normalize(question).includes(normalize(keyword))
  const words = question.toLowerCase().split(/[^a-z0-9]+/).join(' ')
  return (' ' + words + ' ').includes(' ' + keyword.toLowerCase() + ' ')
}

export function findAnswers(items: Activity[], input: string) {
  const query = input.trim()
  if (!query) return []
  const facts = answers.map(answer => ({
    answer,
    score: Math.max(0, ...answer.keywords.filter(key => matches(query, key)).map(key => answer.fallback ? 1 : key.length)),
  })).filter(match => match.score > 0).sort((a, b) => b.score - a.score)
  const named = items.filter(item => matches(query, item.title))
  const projects = items.filter(item =>
    [...item.aliases, ...item.tags].some(key => key.length > 1 && matches(query, key)),
  )
  const hits = named.length ? named : projects.length ? projects : filterWork(items, query)
  const records = hits.map(item => ({ source: item.title, text: item.summary + ' ' + firstParagraph(item.notes), path: workPath(item) }))
  return [...facts.slice(0, 1).map(hit => hit.answer), ...records].slice(0, 3)
}
