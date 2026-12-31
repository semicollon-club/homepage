import Link from '../components/Link'
import WorkIndex from '../components/WorkIndex'
import { useManageAccess } from '../hooks/useManageAccess'

export default function ActivitiesPage() {
  const canManage = useManageAccess()
  return <>
    <div className="spread">
      <h1 className="page-title">Work</h1>
      {canManage && <Link className="underline" to="/manage">Manage work</Link>}
    </div>
    <WorkIndex />
  </>
}
