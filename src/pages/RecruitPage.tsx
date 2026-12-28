import { useEffect, useLayoutEffect, useState } from 'react'
import ApplicationForm from '../components/ApplicationForm'
import Arrow from '../components/Arrow'
import Link from '../components/Link'
import { eligibility, faqs, steps } from '../data/recruit'
import { applicationApi, ApiError } from '../lib/api'
import './RecruitPage.css'

type Status = 'loading' | 'open' | 'closed' | 'unavailable' | 'legacy'

export default function RecruitPage() {
  const [status, setStatus] = useState<Status>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    applicationApi.status()
      .then(({ open }) => {
        if (typeof open !== 'boolean') throw new Error('Missing status')
        if (!cancelled) setStatus(open ? 'open' : 'closed')
      })
      .catch(err => {
        // /applications/status가 없는 기존 백엔드도 지원한다.
        if (!cancelled) setStatus(err instanceof ApiError && err.status === 404 ? 'legacy' : 'unavailable')
      })
    return () => { cancelled = true }
  }, [attempt])

  // The status response changes the height above FAQ on a direct anchor visit.
  useLayoutEffect(() => {
    const focused = document.activeElement
    if (focused && (focused.id === 'apply' || focused.id === 'faq') && location.hash === '#' + focused.id) {
      focused.scrollIntoView()
    }
  }, [status])

  return <>
    <h1 className="page-title">Apply</h1>
    <section className="split">
      <h2>Eligibility</h2>
      <div>
        <p className="lede">{eligibility}</p>
        <div className="actions">
          {status !== 'closed' && <Link className="primary" to="/recruit#apply">Application form <Arrow /></Link>}
          {status === 'closed' && <p role="status">Applications are closed.</p>}
          <Link className="underline" to="/recruit#faq">FAQ</Link>
        </div>
      </div>
    </section>
    <section className="split" id="process" tabIndex={-1}>
      <h2>Process</h2>
      <dl className="lines">
        {steps.map(step => <div key={step.title}><dt>{step.title}</dt><dd>{step.text}</dd></div>)}
      </dl>
    </section>
    <section className="split" id="apply" tabIndex={-1}>
      <div>
        <h2>Application</h2>
        <div className="application-status" role="status">
          {status === 'loading' && 'Checking availability…'}
          {status === 'open' && 'Applications open'}
          {status === 'closed' && 'Applications closed'}
          {status === 'unavailable' && <>Couldn’t check availability. <button className="underline" onClick={() => {
            setAttempt(n => n + 1)
          }}>Retry</button></>}
        </div>
        {status !== 'closed' && <p className="quiet">No account required</p>}
      </div>
      {status === 'closed'
        ? <p className="prose">We’re currently between recruitment periods. Please check back at the start of the semester.</p>
        : status !== 'loading' && <ApplicationForm onClosed={() => setStatus('closed')} />}
    </section>
    <section className="split" id="faq" tabIndex={-1}>
      <h2>FAQ</h2>
      <div className="faq">
        {faqs.map(faq => <details key={faq.question}>
          <summary>{faq.question}</summary>
          <p>{faq.answer}</p>
        </details>)}
      </div>
    </section>
  </>
}
