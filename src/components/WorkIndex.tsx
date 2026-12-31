import { useEffect, useRef, type AnchorHTMLAttributes } from 'react'
import { types, type Activity } from '../data/activities'
import { useWork } from '../hooks/useWork'
import { featured, filterWork, workPath } from '../lib/work'
import { navigate } from '../lib/navigation'
import { Glyph } from './Artwork'
import Arrow from './Arrow'
import Link from './Link'
import './WorkIndex.css'

export function WorkLink({ to, ...props }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return to.startsWith('https://')
    ? <a href={to} target="_blank" rel="noopener noreferrer" title={new URL(to).hostname + ' · Opens in a new tab'} {...props} />
    : <Link to={to} {...props} />
}

function NotesLabel() {
  return <>
    <svg width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <path d="M2 1.5h8l4 4v11H2zM10 1.5v4h4M5 8h6M5 11.5h5" />
    </svg>
    Notes
  </>
}

export function WorkRows({ items, expanded = false }: { items: Activity[]; expanded?: boolean }) {
  return <ol className={expanded ? 'archive' : undefined}>
    {items.map((item, index) => {
      const target = item.destination
      const external = target?.url.startsWith('https://')
      const path = workPath(item)
      const content = <>
        <span className="mono quiet">{String(index + 1).padStart(2, '0')}</span>
        <Glyph art={item.artwork} />
        <span className="work-name">
          <span className="work-title">{item.title}<Arrow direction={external ? 'out' : 'next'} /></span>
          {expanded && <span className="blurb desktop quiet">{item.summary}</span>}
        </span>
        <span className="topic quiet">
          {item.topic}
          {expanded && <span className="byline">{item.author}{target && external && ' · ' + new URL(target.url).hostname}</span>}
        </span>
      </>
      if (!target) return <li key={item.slug}>
        <Link className="work-row" id={'open-' + item.slug} to={path} aria-label={item.title + ' notes'}>
          <span className="work-link">{content}</span><span className="notes"><NotesLabel /></span>
        </Link>
      </li>
      return <li key={item.slug} className="work-row">
        <WorkLink to={target.url} id={'open-' + item.slug} className="work-link"
          aria-label={item.title + ' — ' + target.label + (external ? ' (new tab)' : '')}>
          {content}
        </WorkLink>
        <Link id={'notes-' + item.slug} className="notes" to={path}
          aria-label={item.title + ' notes'}><NotesLabel /></Link>
      </li>
    })}
  </ol>
}

export default function WorkIndex({ home = false }: { home?: boolean }) {
  const work = useWork()
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input, textarea, select'))) return
      event.preventDefault()
      input.current?.focus()
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  const params = new URLSearchParams(location.search)
  const query = params.get('q') ?? ''
  const type = params.get('type') ?? ''
  const tag = params.get('tag') ?? ''
  const selected = home && !query.trim() && !type && !tag
  const items = selected ? featured(work.items) : filterWork(work.items, query, type, tag)
  const loading = work.status === 'loading'
  const root = home ? '/' : '/activities'
  const update = (key: string, value: string) => {
    if (value) params.set(key, value)
    else params.delete(key)
    navigate(root + (params.size ? '?' + params : ''), true)
  }

  return <section className={home ? 'work-index home-grid' : 'work-index'} aria-label="Work index">
    <div className="index-heading">
      <h2>{selected ? 'Selected work' : home ? 'Results' : 'Index'}</h2>
      <form role="search" onSubmit={event => {
        event.preventDefault()
        if (home) navigate('/activities' + location.search)
        else document.querySelector<HTMLAnchorElement>('.work-link')?.focus()
      }}>
        <button aria-label="Search work" type="submit">
          <svg viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <circle cx="10" cy="10" r="7.5" /><path d="m15.5 15.5 6 6" />
          </svg>
        </button>
        <input ref={input} type="search" aria-keyshortcuts="/" placeholder="Search work" id="search-work" aria-label="Search work" value={query}
          onChange={event => update('q', event.target.value)} />
        {!query && <label className="shortcut" htmlFor="search-work" aria-hidden="true"><kbd>/</kbd></label>}
      </form>
      {home && <Link className="all-work" to="/activities">All work <Arrow direction="next" /></Link>}
    </div>
    <div className="index-entries">
      {!selected && <div className="filters">
        {Object.entries({ '': 'All', ...types }).map(([key, label]) =>
          <button key={key} aria-pressed={type === key} onClick={() => update('type', key)}>{label}</button>,
        )}
        {tag && <button className="underline" onClick={() => update('tag', '')} aria-label={'Remove ' + tag + ' filter'}>{tag} ×</button>}
        {!loading && <span className="mono quiet" role="status">{items.length} {items.length === 1 ? 'entry' : 'entries'}</span>}
      </div>}
      {!selected && work.status === 'saved' &&
        <p className="saved-copy quiet" role="status">Couldn’t reach the server. This is a saved copy, so recent work may be missing.</p>}
      {loading ? <p className="waiting quiet" role="status">Loading…</p>
        : items.length ? <WorkRows items={items} expanded={!selected} />
          : !work.items.length ? <p className="empty">Nothing has been published yet.</p> : <div className="empty">
            <p>No matching work.</p>
            <button className="underline" onClick={() => navigate(root, true)}>Clear search and filters</button>
          </div>}
    </div>
  </section>
}
