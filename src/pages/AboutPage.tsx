import Link from '../components/Link'
import Arrow from '../components/Arrow'
import { introduction, programs, meeting } from '../data/about'

export default function AboutPage() {
  return <>
    <h1 className="page-title">About</h1>
    <section className="split">
      <h2>Semicolon</h2>
      <div>
        <p className="lede">{introduction}</p>
        <div className="actions">
          <Link className="underline" to="/organization">People <Arrow direction="next" /></Link>
          <Link className="underline" to="/recruit">Apply <Arrow /></Link>
        </div>
      </div>
    </section>
    <section className="split">
      <h2><Link to="/activities">Work <Arrow direction="next" /></Link></h2>
      <dl className="lines">
        {programs.map(item => <div key={item.title}><dt>{item.title}</dt><dd>{item.text}</dd></div>)}
      </dl>
    </section>
    <section className="split">
      <h2><Link to="/schedule">Calendar <Arrow direction="next" /></Link></h2>
      <p className="prose">{meeting}</p>
    </section>
  </>
}
