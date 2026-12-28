import { meeting, milestones, rhythm } from '../data/about'

export default function SchedulePage() {
  return <>
    <h1 className="page-title">Calendar</h1>
    <section className="split">
      <h2>During term</h2>
      <p className="lede">{meeting}</p>
    </section>
    <section className="split">
      <h2>Meetings</h2>
      <dl className="lines">
        {rhythm.map(item => <div key={item.title}>
          <dt>{item.when}</dt>
          <dd><p>{item.title}</p>{item.text}</dd>
        </div>)}
      </dl>
    </section>
    <section className="split">
      <h2>Annual plan</h2>
      <dl className="lines">
        {milestones.map(item => <div key={item.title}>
          <dt>{item.month}</dt><dd>{item.title}</dd>
        </div>)}
      </dl>
    </section>
  </>
}
