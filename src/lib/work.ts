import { activities, types } from '../data/activities.ts'
import type { Activity } from '../data/activities.ts'

export const featured = activities.filter(item => item.featured)
export const workPath = (item: Activity) => '/activities/' + item.slug
export const bySlug = (slug: string) => activities.find(item => item.slug === slug)
export const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/\s+/g, '')

export function filterWork(query: string, type = '', tag = '') {
  const q = normalize(query)
  const terms = query.trim().split(/\s+/).map(normalize)
  const matches = activities.filter(item =>
    (!type || item.type === type) && (!tag || item.tags.includes(tag)),
  )
  if (!q) return matches
  function rank(item: Activity) {
    const title = normalize(item.title)
    if (title === q) return 0
    if (title.includes(q)) return 1
    const termsOnly = [item.topic, ...item.tags, ...item.aliases].map(normalize)
    if (termsOnly.some(word => word.includes(q))) return 2
    const words = [title, ...termsOnly, item.author, types[item.type], item.summary, item.notes].map(normalize)
    return terms.every(term => words.some(word => word.includes(term))) ? 3 : 4
  }
  return matches.map(item => ({ item, score: rank(item) }))
    .filter(hit => hit.score < 4)
    .sort((a, b) => a.score - b.score)
    .map(hit => hit.item)
}
