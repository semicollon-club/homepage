import { request } from './api'

type Environment = 'dev' | 'production'
type Repository = 'fe' | 'be'

export interface Sample {
  at: number
  cpu: number | null
  memory: number
  disk: number
}

export interface Host extends Sample {
  stale: boolean
  uptime: number
  alerts: string[]
  series: Sample[]
  services: {
    env: Environment
    sha: string | null
    alive: boolean
    ready: boolean
    ms: number | null
    autoDeploy: boolean
    boot: boolean
  }[]
  backup: {
    verifiedAt: number | null
    copiedAt: number | null
    scheduled: boolean
    failed: boolean
    copy: 'ok' | 'unknown' | 'failed' | 'disabled'
  }
  events: { env: Environment; at: number; sha: string }[]
}

export interface Metrics {
  env: Environment | 'local'
  commit: string | null
  traffic: { requests: number; errors: number; meanMs: number | null; errorPercent: number | null }
  database: { connections: number; limit: number; ms: number } | null
  host: Host | null
}

export interface Report {
  repo: Repository
  history: { sha: string; at: string; state: string; url: string }[] | null
  pending: { count: number; url: string; titles: string[] } | null
}

const read = <T>(path: string) => request<T>(path, { cache: 'no-store' })

export const operations = {
  access: () => read<{ allowed: boolean }>('/ops/access'),
  metrics: () => read<Metrics>('/metrics'),
  releases: () => read<{ reports: Report[] }>('/ops/releases'),
  command: (q: string) => read<{ text: string }>('/ops/command?q=' + encodeURIComponent(q)),
}
