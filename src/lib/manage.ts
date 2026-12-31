import type { Activity, WorkLink } from '../data/activities'
import { request, type ApiUser } from './api'

/** 관리 화면에서 보는 글. 초안도 들어 있다 */
export interface Post extends Activity {
  id: string
  status: 'draft' | 'published'
  /** 저장하거나 지울 때 함께 보낸다. 그 사이 다른 사람이 저장했으면 서버가 409로 거절한다 */
  version: number
  updatedAt: string
  updatedBy: string | null
  destination: WorkLink | null
  resources: WorkLink[]
  related: string[]
}

export type PostInput = Omit<Post, 'id' | 'version' | 'updatedAt' | 'updatedBy'>

const read = <T>(path: string) => request<T>(path, { cache: 'no-store' })
const send = <T>(method: string, path: string, body?: object) =>
  request<T>(path, { method, body: body && JSON.stringify(body) })

export const manage = {
  access: () => read<{ allowed: boolean }>('/manage/access'),
  posts: () => read<{ activities: Post[]; operator: boolean }>('/manage/activities'),
  create: (post: PostInput) => send<{ activity: Post }>('POST', '/manage/activities', post),
  save: (id: string, version: number, post: PostInput) =>
    send<{ activity: Post }>('PUT', '/manage/activities/' + id, { ...post, version }),
  remove: (id: string, version: number) => send<{ ok: boolean }>('DELETE', `/manage/activities/${id}?version=${version}`),
  order: (ids: string[]) => send<{ ok: boolean }>('PUT', '/manage/order', { ids }),
  editors: () => read<{ editors: ApiUser[] }>('/manage/editors'),
  addEditor: (username: string) => send<{ ok: boolean }>('POST', '/manage/editors', { username }),
  removeEditor: (id: string) => send<{ ok: boolean }>('DELETE', '/manage/editors/' + id),
}
