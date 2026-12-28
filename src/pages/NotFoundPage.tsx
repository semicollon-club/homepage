import Arrow from '../components/Arrow'
import Link from '../components/Link'

export default function NotFoundPage() {
  return <>
    <h1 className="page-title">Page not found</h1>
    <div className="actions">
      <Link className="primary" to="/">Home <Arrow direction="next" /></Link>
      <Link className="underline" to="/activities">Search work</Link>
    </div>
  </>
}
