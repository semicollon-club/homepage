import { useState } from 'react'
import Arrow from '../components/Arrow'
import Link from '../components/Link'
import { Poster } from '../components/Artwork'
import Notes from '../components/Notes'
import { WorkLink, WorkRows } from '../components/WorkIndex'
import { types, type Activity } from '../data/activities'
import { useManageAccess } from '../hooks/useManageAccess'
import { useWork } from '../hooks/useWork'
import { bySlug, workPath } from '../lib/work'
import './ActivityPage.css'

interface ActivityPageProps {
  item: Activity
  /** 관리 화면의 미리보기. 아직 공개하지 않은 글의 주소로 가는 링크를 뺀다 */
  preview?: boolean
}

export default function ActivityPage({ item, preview = false }: ActivityPageProps) {
  const { items } = useWork()
  const canManage = useManageAccess()
  const [copy, setCopy] = useState('')
  const related = item.related?.map(slug => bySlug(items, slug)).filter(other => other !== undefined)
  const share = async () => {
    const url = location.origin + workPath(item)
    try {
      await navigator.clipboard.writeText(url)
      setCopy('Link copied')
    } catch {
      setCopy(url)
    }
  }

  return <article>
    {!preview && <div className="record-nav spread">
      <Link to="/activities"><Arrow direction="prev" /> Work</Link>
      <span className="quiet">{types[item.type]} / {item.topic}</span>
      {canManage && <Link className="underline" to={'/manage/edit/' + item.slug}>Edit</Link>}
    </div>}
    <h1 className="page-title">{item.title}</h1>
    <div className="record">
      <div>
        <p className="prose">{item.summary}</p>
        <p className="quiet">{item.author === 'Semicolon' ? 'Semicolon' : 'Member work · ' + item.author}</p>
        {item.destination && <WorkLink className="primary" to={item.destination.url}>
          {item.destination.label} <Arrow direction={item.destination.url.startsWith('/') ? 'next' : 'out'} />
        </WorkLink>}
      </div>
      <Poster art={item.artwork} />
    </div>
    <section className="split">
      <h2>Notes</h2>
      <div>
        <Notes text={item.notes} />
        <div className="actions">
          {item.resources?.map(link =>
            <WorkLink className="underline" key={link.url} to={link.url}>
              {link.label} <Arrow direction={link.url.startsWith('/') ? 'next' : 'out'} />
            </WorkLink>,
          )}
          {!preview && <button className="underline" onClick={share}>Copy link</button>}
          <span role="status">{copy}</span>
        </div>
        <div className="actions quiet">
          {item.tags.map(tag => <Link key={tag} to={'/activities?tag=' + encodeURIComponent(tag)}>#{tag}</Link>)}
        </div>
      </div>
    </section>
    {!!related?.length && <section>
      <h2 className="bar">Related work</h2>
      <WorkRows items={related} />
    </section>}
  </article>
}
