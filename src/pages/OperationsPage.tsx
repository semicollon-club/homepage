import { useEffect, useState, type FormEvent } from 'react'
import Link from '../components/Link'
import Arrow from '../components/Arrow'
import { useAuth } from '../hooks/useAuth'
import { ApiError } from '../lib/api'
import { operations, type Host, type Metrics, type Report } from '../lib/operations'
import './OperationsPage.css'

const names = { dev: 'Development', production: 'Production', local: 'Local', fe: 'Frontend', be: 'Backend' }
const date = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Seoul', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
})
const when = (at: string | number | null) => at ? date.format(new Date(at)) : 'No record'
const value = (n: number | null, unit: string) => n === null ? '—' : n + unit
const alertNames: Record<string, string> = {
  cpu_high: 'Sustained CPU load', memory_high: 'Memory above threshold', disk_high: 'Disk space low',
  backup_timer: 'Backup timer inactive', backup_failed: 'Backup failed', backup_overdue: 'Backup overdue',
  backup_unknown: 'Awaiting first restore check', copy_failed: 'Backup copy failed', copy_disabled: 'Backup copy disabled',
  copy_unknown: 'No backup copy record', copy_overdue: 'Backup copy overdue',
  offline: 'API offline', readiness: 'Readiness check failed', slow: 'Slow response',
  deploy: 'Check auto-deploy', boot: 'Startup disabled',
}

function describe(code: string) {
  const [env, issue] = code.split('_')
  return env === 'dev' || env === 'production' ? names[env] + ' · ' + (alertNames[issue] ?? issue) : alertNames[code] ?? code
}

function Resource({ host, field, label }: { host: Host; field: 'cpu' | 'memory' | 'disk'; label: string }) {
  return <figure>
    <figcaption>{label}</figcaption>
    <strong>{value(host[field], '%')}</strong>
    <svg viewBox="0 0 240 52" preserveAspectRatio="none" aria-hidden="true">
      {host.series.map(s => s[field] !== null && <line key={s.at}
        x1={238 - (host.at - s.at) / 15000} x2={238 - (host.at - s.at) / 15000}
        y1="52" y2={51 - s[field] / 2} strokeWidth="2" stroke={s[field] >= 90 ? 'var(--color-spot)' : 'currentColor'} />)}
    </svg>
  </figure>
}

function Server({ host }: { host: Host }) {
  const backup = host.backup
  return <>
    <section>
      <div className="bar"><h2>Server</h2><span className="quiet">Last hour · {when(host.at)} KST</span></div>
      <div className="ops-resources">
        <Resource host={host} label="CPU" field="cpu" />
        <Resource host={host} label="Memory" field="memory" />
        <Resource host={host} label="Disk" field="disk" />
      </div>
      <ul>{host.services.map(s => <li className="ops-service" key={s.env}>
        <h3>{names[s.env]}</h3>
        <span className="mono">{s.sha?.slice(0, 8) ?? '—'}</span>
        <span className={s.ready ? 'ops-ok' : 'error'}>{s.ready ? 'Ready · ' + value(s.ms, ' ms') : s.alive ? 'Not ready' : 'Offline'}</span>
        <span>Startup · {s.boot ? 'On' : 'Off'}</span>
        <span>Deploy · {s.autoDeploy ? 'Auto' : 'Check'}</span>
      </li>)}</ul>
      <p className="quiet">Uptime · {Math.floor(host.uptime / 3600)} h {Math.floor(host.uptime / 60) % 60} min</p>
    </section>
    <section className="split">
      <h2>Backups</h2>
      <dl className="ops-list">
        <div><dt>Production schedule</dt><dd>{backup.scheduled ? 'Enabled' : 'Disabled'}</dd></div>
        <div><dt>Last verified restore</dt><dd>{when(backup.verifiedAt)}{backup.failed && ' · Latest run failed'}</dd></div>
        <div><dt>Last successful copy</dt><dd>{when(backup.copiedAt)} · {backup.copy}</dd></div>
      </dl>
    </section>
    {host.events.length > 0 && <details>
      <summary>Backend versions observed on the server</summary>
      <ul>{host.events.map(e => <li className="ops-line" key={e.env + e.at}>
        <span>{names[e.env]}</span><span className="mono">{e.sha.slice(0, 8)}</span><span>{when(e.at)}</span>
      </li>)}</ul>
    </details>}
  </>
}

function Overview({ data }: { data: Metrics }) {
  const { database, traffic, host } = data
  const alerts = !host ? ['No server samples yet'] : host.stale ? ['Server data is stale · ' + when(host.at) + ' KST'] : host.alerts.map(describe)
  if (!database) alerts.push('PostgreSQL statistics unavailable')
  return <>
    <div className="ops-summary" role="status">
      {alerts.length ? <ul className="error">{alerts.map(alert => <li key={alert}>{alert}</li>)}</ul>
        : <p className="ops-ok">All monitored services ready</p>}
    </div>
    {host && !host.stale && <Server host={host} />}
    <section className="split">
      <div><h2>API</h2><p className="quiet">{names[data.env]} · {data.commit?.slice(0, 8) ?? 'No revision'}</p></div>
      <dl className="ops-list">
        <div><dt>PostgreSQL query</dt><dd>{database ? value(database.ms, ' ms') : 'Unavailable'}</dd></div>
        <div><dt>Cluster connections</dt><dd>{database ? database.connections + ' / ' + database.limit : '—'}</dd></div>
        <div><dt>Requests · last 5 min</dt><dd>{traffic.requests}</dd></div>
        <div><dt>Mean response</dt><dd>{value(traffic.meanMs, ' ms')}</dd></div>
        <div><dt>Server errors</dt><dd>{traffic.errors} · {value(traffic.errorPercent, '%')}</dd></div>
      </dl>
    </section>
  </>
}

function Releases({ reports }: { reports: Report[] | null }) {
  return <section>
    <div className="bar"><h2>Production history</h2><span className="quiet">GitHub · KST</span></div>
    {!reports ? <p role="status">Loading releases…</p> : !reports.length ? <p>Release history unavailable.</p> :
      <div className="ops-releases">{reports.map(({ repo, pending, history }) => <div key={repo}>
        <h3>{names[repo]} · {repo === 'fe' ? 'Vercel' : 'Deploy checks'}</h3>
        {!history ? <p>History unavailable.</p> : !history.length ? <p>No runs recorded.</p> :
          <ul>{history.map(item => <li key={item.url + item.at}>
            <a className="ops-line" href={item.url}>
              <span className="mono">{item.sha.slice(0, 8)}</span>
              <span className={item.state === 'failure' ? 'error' : ''}>{item.state}</span>
              <span>{when(item.at)}</span><Arrow direction="out" />
            </a>
          </li>)}</ul>}
        {pending ? <details>
          <summary>Next release · {pending.count} {pending.count === 1 ? 'commit' : 'commits'}</summary>
          <ul>{pending.titles.map((title, i) => <li key={i}>{title}</li>)}</ul>
          <a href={pending.url} className="underline">Compare branches <Arrow direction="out" /></a>
        </details> : <p>Comparison unavailable.</p>}
      </div>)}</div>}
  </section>
}

function Queries({ expired }: { expired: () => void }) {
  const [input, setInput] = useState('/health')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  async function run(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (!/^\/(?:health|deploy status|ci (?:[fb]e )?[1-9][0-9]{0,7}|release)$/.test(input.trim())) {
      setText('Choose a query above. For CI, enter a pull request number.')
      return
    }
    setBusy(true)
    setText('')
    try {
      setText((await operations.command(input.trim())).text)
    } catch (error) {
      if (error instanceof ApiError && [401, 403].includes(error.status)) expired()
      else setText(error instanceof ApiError ? error.message : 'Query unavailable.')
    } finally { setBusy(false) }
  }
  return <section className="split">
    <div><h2>Asahi queries</h2><p className="quiet">Read-only · Runs on the web API</p></div>
    <form onSubmit={run}>
      <div className="ops-commands">{['/health', '/deploy status', '/ci fe 57', '/ci be 7', '/release'].map(q =>
        <button className="mono" type="button" key={q} onClick={() => setInput(q)} aria-pressed={input === q}>{q}</button>)}</div>
      <div className="ops-field">
        <input className="mono" required maxLength={60} value={input} aria-label="Query" onChange={event => setInput(event.target.value)} />
        <button className="primary" disabled={busy || !input.trim()}>Run <Arrow direction="next" /></button>
      </div>
      <output className="mono">{busy ? 'Checking…' : text}</output>
    </form>
  </section>
}

function Dashboard() {
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [reports, setReports] = useState<Report[] | null>(null)
  const [failure, setFailure] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [busy, setBusy] = useState(true)
  useEffect(() => {
    let active = true
    let timer: number
    const denied = 'Operator access required.'
    async function read(getHistory: boolean) {
      try {
        const result = await operations.metrics()
        if (!active) return
        setMetrics(result)
        if (getHistory) {
          try {
            const response = await operations.releases()
            if (active) setReports(response.reports)
          } catch (error) {
            if (error instanceof ApiError && [401, 403].includes(error.status)) throw error
            if (active) setReports([])
          }
        }
        if (active) timer = window.setTimeout(() => read(false), 60000)
      } catch (error) {
        if (!active) return
        setMetrics(null)
        setReports(null)
        setFailure(error instanceof ApiError && [401, 403].includes(error.status) ? denied : 'Operations data unavailable.')
      } finally {
        if (active) setBusy(false)
      }
    }
    void read(true)
    return () => { active = false; window.clearTimeout(timer) }
  }, [refresh])
  return <div className="ops">
    <div className="spread">
      <p className="quiet">Server · 1 min updates · KST</p>
      <button className="underline" disabled={busy} onClick={() => {
        setFailure(''); setBusy(true); setRefresh(n => n + 1)
      }}>{busy ? 'Checking…' : 'Refresh'}</button>
    </div>
    {failure ? <p role="alert" className="ops-summary">{failure} <Link to="/login" className="underline">Account</Link></p> :
      metrics && <>
        <Overview data={metrics} />
        <Releases reports={reports} />
        <Queries expired={() => { setFailure('Operator access required.'); setMetrics(null); setReports(null) }} />
      </>}
  </div>
}

export default function OperationsPage() {
  const { user, loading } = useAuth()
  return <>
    <h1 className="page-title">Operations</h1>
    {loading ? <p role="status">Checking session…</p> : user ? <Dashboard key={user.id} /> :
      <Link className="primary" to="/login">Sign in <Arrow direction="next" /></Link>}
  </>
}
