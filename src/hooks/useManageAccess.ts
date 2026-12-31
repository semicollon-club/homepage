import { useEffect, useState } from 'react'
import { manage } from '../lib/manage'
import { useAuth } from './useAuth'

// 같은 사람이면 화면을 옮겨 다녀도 서버에 한 번만 묻는다.
let known: { id: string; allowed: Promise<boolean> } | undefined

/** Work 글을 관리할 수 있는 계정인지. 링크를 보여 줄지 정하는 데만 쓰고, 실제 권한은 서버가 요청마다 확인한다. */
export function useManageAccess(): boolean {
  const { user } = useAuth()
  const [allowed, setAllowed] = useState(false)
  useEffect(() => {
    if (!user) {
      known = undefined // 다시 로그인하면 새로 받은 권한이 보이게
      return
    }
    if (known?.id !== user.id) {
      known = { id: user.id, allowed: manage.access().then(result => result.allowed === true, () => false) }
    }
    let active = true
    void known.allowed.then(result => { if (active) setAllowed(result) })
    return () => { active = false }
  }, [user])
  return user !== null && allowed
}
