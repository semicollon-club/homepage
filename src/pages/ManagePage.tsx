import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import Arrow from '../components/Arrow'
import { Glyph } from '../components/Artwork'
import Link from '../components/Link'
import PostEditor from '../components/PostEditor'
import { useAuth } from '../hooks/useAuth'
import { useWork } from '../hooks/useWork'
import { ApiError, type ApiUser } from '../lib/api'
import { manage, type Post } from '../lib/manage'
import { workPath } from '../lib/work'
import NotFoundPage from './NotFoundPage'
import './ManagePage.css'

const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', dateStyle: 'medium' })
const explain = (reason: unknown) => reason instanceof ApiError ? reason.message : 'Something went wrong. Please try again.'

function PostList({ posts, onMove }: { posts: Post[]; onMove: (index: number, by: -1 | 1) => void }) {
  if (!posts.length) return <p className="empty">No posts yet.</p>
  return <ol>
    {posts.map((post, index) => {
      const title = post.title || 'Untitled'
      return <li className="manage-row" key={post.id}>
        <Glyph art={post.artwork} />
        <div>
          <Link className="work-title" to={'/manage/edit/' + post.slug}>{title}</Link>
          <p className="quiet">{post.topic}</p>
        </div>
        <div className="manage-state">
          <p className={post.status === 'draft' ? 'draft' : undefined}>
            {post.status === 'draft' ? 'Draft' : post.featured ? 'Published, on home page' : 'Published'}
          </p>
          <p className="quiet">{day.format(new Date(post.updatedAt))}{post.updatedBy && ', ' + post.updatedBy}</p>
        </div>
        <div className="manage-tools">
          <button id={'up-' + post.id} disabled={index === 0} aria-label={`Move ${title} up`} onClick={() => onMove(index, -1)}>
            <Arrow direction="up" />
          </button>
          <button id={'down-' + post.id} disabled={index === posts.length - 1} aria-label={`Move ${title} down`} onClick={() => onMove(index, 1)}>
            <Arrow direction="down" />
          </button>
          {post.status === 'published' && <Link className="underline" to={workPath(post)} aria-label={'View ' + title}>View</Link>}
          <Link className="underline" to={'/manage/edit/' + post.slug} aria-label={'Edit ' + title}>Edit</Link>
        </div>
      </li>
    })}
  </ol>
}

/** 운영진에게만 보인다. 글을 쓸 수 있는 회원을 지정하거나 뺀다 */
function Editors() {
  const [editors, setEditors] = useState<ApiUser[] | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => manage.editors().then(result => setEditors(result.editors)), [])
  useEffect(() => { load().catch(reason => setMessage(explain(reason))) }, [load])

  async function change(action: () => Promise<unknown>) {
    setBusy(true)
    setMessage('')
    try {
      await action()
      await load()
      return true
    } catch (reason) {
      setMessage(explain(reason))
      return false
    } finally {
      setBusy(false)
    }
  }
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    if (!busy && await change(() => manage.addEditor(String(new FormData(form).get('username'))))) form.reset()
  }

  return <section className="split manage-editors">
    <div>
      <h2>Editors</h2>
      <p className="quiet">Editors can write, publish and delete posts. They need an account on this site first.</p>
    </div>
    <div>
      {editors?.length === 0 && <p>Only operators can edit posts now.</p>}
      <ul>
        {editors?.map(editor => <li className="spread" key={editor.id}>
          <span>{editor.displayName} <span className="quiet">@{editor.username}</span></span>
          <button className="underline" disabled={busy} aria-label={'Remove ' + editor.username} onClick={() => {
            if (window.confirm(`Remove @${editor.username} from the editors?`)) void change(() => manage.removeEditor(editor.id))
          }}>Remove</button>
        </li>)}
      </ul>
      <form className="fields" onSubmit={add}>
        <label>Username
          <input name="username" required maxLength={20} autoCapitalize="none" autoComplete="off" spellCheck={false} />
        </label>
        <button className="secondary" disabled={busy}>Add editor</button>
      </form>
      {message && <p role="alert" className="error">{message}</p>}
    </div>
  </section>
}

function Workspace({ username }: { username: string }) {
  const { reload } = useWork()
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [operator, setOperator] = useState(false)
  const [failure, setFailure] = useState<unknown>(null)
  const [message, setMessage] = useState('')
  const [session, setSession] = useState(0)
  const saving = useRef(Promise.resolve())

  const load = useCallback(() => manage.posts().then(result => {
    setPosts(result.activities)
    setOperator(result.operator)
    setFailure(null)
  }, setFailure), [])
  useEffect(() => { void load() }, [load])

  if (!posts) {
    if (!failure) return <p className="actions waiting" role="status">Loading…</p>
    const status = failure instanceof ApiError ? failure.status : 0
    return <>
      <h1 className="page-title">Manage work</h1>
      <div className="prose" role="alert">
        {status === 403 ? <p>You need editor access to manage posts. Ask a club operator to add @{username}.</p>
          : status === 401 ? <p>Your session ended. <a className="underline" href="/login">Sign in</a></p>
            : <p>Couldn’t load the posts. <button className="underline" onClick={load}>Try again</button></p>}
      </div>
    </>
  }

  function move(index: number, by: -1 | 1) {
    if (!posts) return
    const next = [...posts]
    next.splice(index + by, 0, ...next.splice(index, 1))
    setPosts(next)
    setMessage('')
    // 빠르게 여러 번 눌러도 누른 순서대로 저장한다.
    saving.current = saving.current.then(async () => {
      try {
        await manage.order(next.map(post => post.id))
        await reload()
      } catch (reason) {
        setMessage('The new order wasn’t saved. ' + explain(reason))
        await load()
      }
    })
    // 줄이 옮겨지면 초점이 풀리므로 누르던 버튼으로 되돌린다.
    const button = (by < 0 ? 'up-' : 'down-') + posts[index].id
    requestAnimationFrame(() => document.getElementById(button)?.focus())
  }

  const path = location.pathname.replace(/\/+$/, '')
  const slug = /^\/manage\/edit\/([^/]+)$/.exec(path)?.[1]
  const post = posts.find(item => item.slug === slug)
  if (path === '/manage/new' || post) {
    return <PostEditor key={(post?.id ?? 'new') + session} post={post} posts={posts}
      onSaved={saved => setPosts(post ? posts.map(item => item.id === saved.id ? saved : item) : [saved, ...posts])}
      onDeleted={gone => setPosts(posts.filter(item => item.id !== gone.id))}
      onDiscard={async () => {
        await load()
        setSession(session + 1)
      }} />
  }
  if (path !== '/manage') return <NotFoundPage />

  const drafts = posts.filter(item => item.status === 'draft').length
  return <>
    <h1 className="page-title">Manage work</h1>
    <section>
      <div className="bar">
        <h2>Posts</h2>
        <Link className="primary" to="/manage/new">New post <Arrow direction="next" /></Link>
      </div>
      <p className="manage-summary quiet">
        {posts.length - drafts} published, {drafts} {drafts === 1 ? 'draft' : 'drafts'}. The Work page and the home page follow this order.
      </p>
      {message && <p role="alert" className="error">{message}</p>}
      <PostList posts={posts} onMove={move} />
    </section>
    {operator && <Editors />}
  </>
}

/** Work 글 관리: /manage 목록, /manage/new 새 글, /manage/edit/:slug 고치기 */
export default function ManagePage() {
  const { user, loading } = useAuth()
  if (loading) return <p className="actions waiting" role="status">Checking session…</p>
  if (user) return <Workspace key={user.id} username={user.username} />
  return <>
    <h1 className="page-title">Manage work</h1>
    <Link className="primary" to="/login">Sign in <Arrow direction="next" /></Link>
  </>
}
