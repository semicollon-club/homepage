import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { savedActivities } from '../data/activities'
import { WorkContext, type WorkState } from '../hooks/useWork'
import { activityApi } from '../lib/api'

/** 이만큼 기다려도 서버가 답하지 않으면 사본을 먼저 보여 준다. 뒤늦게 답이 오면 바꾼다. */
const PATIENCE = 4000

export default function WorkProvider({ children }: { children: ReactNode }) {
  const [work, setWork] = useState<Pick<WorkState, 'items' | 'status'>>({ items: [], status: 'loading' })

  const reload = useCallback(() => {
    const showSaved = () => setWork(now => now.status === 'loading' ? { items: savedActivities, status: 'saved' } : now)
    const timer = window.setTimeout(showSaved, PATIENCE)
    return activityApi.list()
      .then(({ activities }) => setWork({ items: activities, status: 'ready' }), showSaved)
      .finally(() => window.clearTimeout(timer))
  }, [])

  useEffect(() => { void reload() }, [reload])

  const value = useMemo<WorkState>(() => ({ ...work, reload }), [work, reload])
  return <WorkContext.Provider value={value}>{children}</WorkContext.Provider>
}
