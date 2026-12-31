import type { ActivityType, Artwork, WorkLink } from '../data/activities.ts'
import type { Post, PostInput } from './manage.ts'

/** 글 편집 화면의 입력값. 태그처럼 여러 개인 값은 쉼표로 이은 글자로 다룬다 */
export interface PostForm {
  title: string
  slug: string
  type: ActivityType
  topic: string
  author: string
  summary: string
  notes: string
  destination: WorkLink
  resources: WorkLink[]
  tags: string
  aliases: string
  related: string[]
  artwork: Artwork
  featured: boolean
}

export const blankForm: PostForm = {
  title: '', slug: '', type: 'project', topic: '', author: 'Semicolon', summary: '', notes: '',
  destination: { label: '', url: '' }, resources: [], tags: '', aliases: '', related: [], artwork: 'mark', featured: false,
}

export function toForm(post?: Post): PostForm {
  if (!post) return blankForm
  const { title, slug, type, topic, author, summary, notes, resources, related, artwork } = post
  return {
    title, slug, type, topic, author, summary, notes, resources, related, artwork,
    destination: post.destination ?? blankForm.destination,
    tags: post.tags.join(', '),
    aliases: post.aliases.join(', '),
    featured: post.featured === true,
  }
}

const words = (text: string) => [...new Set(text.split(',').map(word => word.trim()).filter(Boolean))]
const filled = (link: WorkLink) => link.label.trim() !== '' || link.url.trim() !== ''

/** 비워 둔 링크 줄을 뺀다. 서버가 알려 주는 줄 번호와 화면의 줄이 어긋나지 않게 저장 전에 부른다 */
export const withoutBlankLinks = (form: PostForm): PostForm => ({ ...form, resources: form.resources.filter(filled) })

export function toInput(form: PostForm, status: Post['status']): PostInput {
  return {
    ...form,
    status,
    tags: words(form.tags),
    aliases: words(form.aliases),
    destination: filled(form.destination) ? form.destination : null,
  }
}

/** 제목으로 만든 주소. 영문과 숫자만 쓰므로 한글 제목이면 빈 값이다 */
export const slugify = (title: string) => title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-|-$/g, '')
