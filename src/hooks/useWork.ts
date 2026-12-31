import { createContext, useContext } from 'react'
import type { Activity } from '../data/activities'

// Work 글 목록 컨텍스트. Provider 컴포넌트는 components/WorkProvider.tsx에 있다.
export interface WorkState {
  items: Activity[]
  /** loading: 받는 중, ready: 서버의 목록, saved: 서버에 연결하지 못해 코드에 든 사본을 보여 주는 중 */
  status: 'loading' | 'ready' | 'saved'
  /** 글을 고친 뒤 목록을 새로 받는다 */
  reload: () => Promise<void>
}

export const WorkContext = createContext<WorkState | null>(null)

export function useWork(): WorkState {
  const context = useContext(WorkContext)
  if (!context) throw new Error('useWork는 <WorkProvider> 안에서만 사용할 수 있습니다')
  return context
}
