import type { Activity } from '../data/activities'

// 백엔드(web-api) 호출 클라이언트.
// 세션은 httpOnly 쿠키로 오가므로 모든 요청에 credentials: 'include'가 필수다.
// 배포에서는 항상 같은 도메인의 /api 로 부르고, Vercel 이 백엔드로 넘긴다 (실제 주소는 vercel.json 의 rewrites).
// 다른 도메인을 직접 부르면 Safari 가 세션 쿠키를 막아 로그인이 풀리므로, 배포에서는 VITE_API_URL 을 쓰지 않는다.
// 로컬 개발에서는 로컬 백엔드를 부른다. 주소가 다르면 .env.local 에 VITE_API_URL 설정.
export const API_URL: string = import.meta.env.DEV
  ? (import.meta.env.VITE_API_URL || 'http://localhost:8788').replace(/\/+$/, '')
  : '/api'

export interface ApiUser {
  id: string
  username: string
  displayName: string
}

export class ApiError extends Error {
  readonly status: number
  /** 입력이 잘못됐을 때 서버가 알려 준 칸의 이름 */
  readonly field?: string

  constructor(message: string, status: number, field?: string) {
    super(message)
    this.status = status
    this.field = field
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      credentials: 'include',
      signal: AbortSignal.timeout?.(15000),
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
      ...init,
    })
  } catch {
    throw new ApiError('Couldn’t reach the server. Please try again.', 0)
  }
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(body?.error ?? 'Request failed.', res.status, body?.field)
  if (!body || typeof body !== 'object') throw new ApiError('Unexpected response.', 502)
  return body as T
}

export const authApi = {
  register(input: { username: string; password: string; displayName: string }) {
    return request<{ user: ApiUser }>('/auth/register', { method: 'POST', body: JSON.stringify(input) })
  },
  login(input: { username: string; password: string }) {
    return request<{ user: ApiUser }>('/auth/login', { method: 'POST', body: JSON.stringify(input) })
  },
  logout() {
    return request<{ ok: boolean }>('/auth/logout', { method: 'POST' })
  },
  /** 로그인 상태 조회. 비로그인이면 서버가 200 + user:null 을 반환한다.
   *  (구버전 백엔드의 401, 서버 미가동(0)도 비로그인으로 처리 — 배포 순서 무관하게 안전) */
  async me(): Promise<ApiUser | null> {
    try {
      const res = await request<{ user: ApiUser | null }>('/auth/me')
      return res.user
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 0)) return null
      throw e
    }
  },
}

/** 공개한 Work 글. 글을 쓰고 고치는 호출은 lib/manage.ts에 있다 */
export const activityApi = {
  list() {
    return request<{ activities: Activity[] }>('/activities')
  },
}

/** 부원 모집 지원서. 로그인 없이 제출한다 (백엔드 web.applications 에 저장) */
export interface ApplicationInput {
  name: string
  studentId: string
  major: string
  contact: string
  motivation: string
  /** 개인정보 수집·이용 동의 — true 가 아니면 서버가 거절한다 */
  agreePrivacy: boolean
}

export const applicationApi = {
  status() {
    return request<{ open: boolean; cohort: string }>('/applications/status')
  },
  submit(input: ApplicationInput) {
    return request<{ ok: boolean }>('/applications', { method: 'POST', body: JSON.stringify(input) })
  },
}
