import Link from '../components/Link'
import { useWork } from '../hooks/useWork'

/** 아직 목록에 없는 글 주소. 받는 중이거나, 서버에 연결하지 못해 있는 글인지 알 수 없을 때 보인다 */
export default function PendingPage() {
  const { status } = useWork()
  if (status === 'loading') return <p className="actions waiting" role="status">Loading…</p>
  return <>
    <h1 className="page-title">Couldn’t load this page</h1>
    <p className="prose">The club server isn’t responding.</p>
    <div className="actions">
      <button className="primary" onClick={() => location.reload()}>Try again</button>
      <Link className="underline" to="/activities">Work</Link>
    </div>
  </>
}
