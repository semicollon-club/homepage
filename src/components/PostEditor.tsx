import { useEffect, useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { artworks, type ActivityType, type Artwork } from '../data/activities'
import { useWork } from '../hooks/useWork'
import { ApiError } from '../lib/api'
import { manage, type Post } from '../lib/manage'
import { navigate } from '../lib/navigation'
import { isLink } from '../lib/notes'
import { slugify, toForm, toInput, withoutBlankLinks, type PostForm } from '../lib/postForm'
import { workPath } from '../lib/work'
import ActivityPage from '../pages/ActivityPage'
import Arrow from './Arrow'
import { Glyph } from './Artwork'
import Link from './Link'
import './PostEditor.css'

const typeNames: Record<ActivityType, string> = { project: 'Project', research: 'Research', study: 'Study group' }
const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' })

// 저장하지 않은 글은 이 브라우저에 보관한다. 창을 닫거나, 서버가 꺼지거나, 로그인이 풀려도 남아 있다.
interface Unsaved { version: number; form: PostForm }
function readUnsaved(key: string): Unsaved | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}
function keepUnsaved(key: string, value: Unsaved | null) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value))
    else localStorage.removeItem(key)
  } catch { /* 저장 공간을 쓸 수 없는 브라우저에서는 보관하지 않는다 */ }
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  name: string
  label: string
  hint?: string
}
function Field({ name, label, hint, ...input }: FieldProps) {
  return <label>{label}
    <input id={'post-' + name} {...input} />
    {hint && <small>{hint}</small>}
  </label>
}

interface PostEditorProps {
  /** 없으면 새 글 */
  post?: Post
  posts: Post[]
  onSaved: (post: Post) => void
  onDeleted: (post: Post) => void
  /** 서버의 글을 새로 받아 편집을 처음부터 다시 시작한다 */
  onDiscard: () => void
}

export default function PostEditor({ post, posts, onSaved, onDeleted, onDiscard }: PostEditorProps) {
  const { reload } = useWork()
  const storageKey = 'semicolon-post:' + (post?.id ?? 'new')
  const [unsaved] = useState(() => readUnsaved(storageKey))
  const [form, setForm] = useState<PostForm>(() => ({ ...toForm(post), ...unsaved?.form }))
  const [version, setVersion] = useState(unsaved?.version ?? post?.version ?? 0)
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  const published = post?.status === 'published'
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(post))
  // 그 사이 다른 사람이 저장했다. 고친 것이 없어도 새로 받아야 이어서 쓸 수 있다.
  const outdated = error?.status === 409 && !error.field
  const update = (change: Partial<PostForm>) => setForm(now => ({ ...now, ...change }))
  const updateLink = (index: number, change: Partial<PostForm['destination']>) =>
    setForm(now => ({ ...now, resources: now.resources.map((link, i) => i === index ? { ...link, ...change } : link) }))

  useEffect(() => {
    keepUnsaved(storageKey, dirty ? { version, form } : null)
  }, [storageKey, dirty, version, form])

  // 서버가 거절한 칸으로 이동한다.
  useEffect(() => {
    if (!error?.field) return
    const path = error.field.split('.')
    const target = document.getElementById('post-' + path.join('-')) ?? document.getElementById('post-' + path[0])
    target?.focus()
  }, [error])

  async function save(status: Post['status']) {
    if (busy) return
    const focus = document.activeElement?.id
    const sent = withoutBlankLinks(form)
    setForm(sent)
    setBusy(true)
    setError(null)
    try {
      const input = toInput(sent, status)
      const { activity } = await (post ? manage.save(post.id, version, input) : manage.create(input))
      if (post) {
        setVersion(activity.version)
        // 저장하는 사이에 더 쓴 글은 그대로 둔다.
        setForm(now => now === sent ? toForm(activity) : now)
      }
      // 공개 목록까지 새로 온 뒤에 저장이 끝난 것으로 보여 준다.
      await reload()
      // 여기부터는 await 없이 한 번에 처리한다. 목록의 주소와 화면의 주소가 잠깐이라도 다르면 편집 화면이 닫힌다.
      onSaved(activity)
      if (!post) keepUnsaved(storageKey, null)
      if (activity.slug !== post?.slug) {
        // 주소가 바뀌어도 보던 위치와 초점을 유지한다 (Router가 이 값을 읽는다).
        history.replaceState({ y: window.scrollY, focus }, '')
        navigate('/manage/edit/' + activity.slug, true)
      }
    } catch (reason) {
      const failed = reason instanceof ApiError ? reason : new ApiError('Couldn’t save the post. Please try again.', 0)
      if (failed.field) setPreview(false)
      setError(failed)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!post || busy || !window.confirm(`Delete “${post.title}”? This can’t be undone.`)) return
    setBusy(true)
    setError(null)
    try {
      await manage.remove(post.id, version)
      keepUnsaved(storageKey, null)
      onDeleted(post)
      navigate('/manage', true)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason : new ApiError('Couldn’t delete the post. Please try again.', 0))
      setBusy(false)
    }
  }

  function discard() {
    if (dirty && !window.confirm('Discard your unsaved changes?')) return
    keepUnsaved(storageKey, null)
    onDiscard()
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    // Enter로도 제출되므로, 초안이 실수로 공개되지 않게 지금 상태 그대로 저장한다.
    void save(post?.status ?? 'draft')
  }

  const state = busy ? 'Saving…'
    : dirty ? 'Unsaved changes, kept on this device'
      : post ? 'Saved ' + time.format(new Date(post.updatedAt)) + (post.updatedBy ? ' by ' + post.updatedBy : '') : ''
  const shown = toInput(form, 'draft')

  return <>
    <div className="record-nav spread">
      <Link to="/manage"><Arrow direction="prev" /> Posts</Link>
      <span className={published ? 'quiet' : 'draft'}>{published ? 'Published' : 'Draft'}</span>
      {published && <Link className="underline" to={workPath(post)}>View page</Link>}
    </div>
    {!preview && <h1 className="editor-title">{form.title.trim() || (post ? 'Untitled' : 'New post')}</h1>}

    {/* 새 글을 처음 저장하면 화면이 새 글의 편집 화면으로 바뀌므로, 그동안 쓴 글이 사라지지 않게 입력을 막는다. */}
    <form className="editor" onSubmit={submit} inert={busy && !post}>
      {preview ? <div className="editor-preview">
        <ActivityPage preview item={{
          ...shown,
          destination: shown.destination && isLink(shown.destination.url) ? shown.destination : null,
          resources: shown.resources.filter(link => isLink(link.url)),
        }} />
      </div> : <>
        <section className="split">
          <h2>Basics</h2>
          <div className="fields">
            <Field name="title" label="Title" maxLength={80} value={form.title} onChange={event => {
              const title = event.target.value
              // 주소를 직접 고치기 전까지는 제목을 따라간다.
              update({ title, ...(!published && form.slug === slugify(form.title) && { slug: slugify(title) }) })
            }} />
            <Field name="slug" label="Address" maxLength={60} value={form.slug} readOnly={published} autoCapitalize="none" spellCheck={false}
              onChange={event => update({ slug: event.target.value })}
              hint={published ? 'Fixed while the post is published, so shared links keep working.'
                : 'Lowercase letters, numbers and hyphens. The page opens at semicollon.com/activities/' + (form.slug || 'your-address')} />
            <fieldset className="choices" id="post-type">
              <legend>Type</legend>
              {(Object.keys(typeNames) as ActivityType[]).map(type => <label key={type}>
                <input type="radio" name="type" checked={form.type === type} onChange={() => update({ type })} /> {typeNames[type]}
              </label>)}
            </fieldset>
            <div className="editor-pair">
              <Field name="topic" label="Topic" maxLength={40} placeholder="GPU inference" value={form.topic}
                onChange={event => update({ topic: event.target.value })} />
              <Field name="author" label="Made by" maxLength={50} value={form.author}
                onChange={event => update({ author: event.target.value })} />
            </div>
          </div>
        </section>

        <section className="split">
          <h2>Text</h2>
          <div className="fields">
            <label>Summary
              <textarea id="post-summary" rows={2} maxLength={200} value={form.summary}
                onChange={event => update({ summary: event.target.value })} />
              <small>One sentence for the list. {form.summary.length} / 200</small>
            </label>
            <label>Notes
              <textarea id="post-notes" className="editor-notes" rows={18} maxLength={20000} value={form.notes}
                onChange={event => update({ notes: event.target.value })} />
              <small>
                Leave a blank line between paragraphs. Start a line with <code>##</code> for a heading or <code>-</code> for a list.
                Use <code>**bold**</code>, <code>`code`</code> and <code>[text](https://…)</code> inside a line,
                and <code>```</code> above and below a code block.
              </small>
            </label>
          </div>
        </section>

        <section className="split">
          <h2>Links</h2>
          <div className="fields">
            <fieldset>
              <legend>Main link</legend>
              <p className="hint">Opens when someone selects the title. Without one, the title opens the notes.</p>
              <div className="editor-pair">
                <Field name="destination-label" label="Link text" maxLength={60} placeholder="View on GitHub" value={form.destination.label}
                  onChange={event => update({ destination: { ...form.destination, label: event.target.value } })} />
                <Field name="destination-url" label="Link address" maxLength={500} placeholder="https://" inputMode="url" value={form.destination.url}
                  onChange={event => update({ destination: { ...form.destination, url: event.target.value } })} />
              </div>
            </fieldset>
            <fieldset id="post-resources" tabIndex={-1}>
              <legend>More links</legend>
              {form.resources.map((link, index) => <div className="editor-pair editor-link" key={index}>
                <Field name={`resources-${index}-label`} label="Link text" maxLength={60} value={link.label}
                  onChange={event => updateLink(index, { label: event.target.value })} />
                <Field name={`resources-${index}-url`} label="Link address" maxLength={500} placeholder="https://" inputMode="url" value={link.url}
                  onChange={event => updateLink(index, { url: event.target.value })} />
                <button type="button" className="underline" aria-label={'Remove link ' + (index + 1)}
                  onClick={() => update({ resources: form.resources.filter((_, i) => i !== index) })}>Remove</button>
              </div>)}
              {form.resources.length < 10 && <button type="button" className="underline"
                onClick={() => update({ resources: [...form.resources, { label: '', url: '' }] })}>Add a link</button>}
            </fieldset>
          </div>
        </section>

        <section className="split">
          <h2>Search</h2>
          <div className="fields">
            <Field name="tags" label="Tags" value={form.tags} placeholder="React, TypeScript"
              onChange={event => update({ tags: event.target.value })} hint="Separate with commas. Visitors can filter by these." />
            <Field name="aliases" label="Search words" value={form.aliases} placeholder="음악 봇, 디스코드"
              onChange={event => update({ aliases: event.target.value })}
              hint="Not shown on the page. Add Korean names and other spellings people may type." />
            {posts.length > (post ? 1 : 0) && <fieldset className="choices" id="post-related" tabIndex={-1}>
              <legend>Related posts</legend>
              {posts.filter(other => other.id !== post?.id).map(other => <label key={other.id}>
                <input type="checkbox" checked={form.related.includes(other.slug)} onChange={event => update({
                  related: event.target.checked ? [...form.related, other.slug] : form.related.filter(slug => slug !== other.slug),
                })} /> {other.title}
              </label>)}
            </fieldset>}
          </div>
        </section>

        <section className="split">
          <h2>Display</h2>
          <div className="fields">
            <fieldset className="choices artworks" id="post-artwork">
              <legend>Artwork</legend>
              {(Object.keys(artworks) as Artwork[]).map(artwork => <label key={artwork}>
                <input type="radio" name="artwork" aria-label={artworks[artwork]} checked={form.artwork === artwork}
                  onChange={() => update({ artwork })} />
                <Glyph art={artwork} />
              </label>)}
            </fieldset>
            <fieldset className="choices">
              <legend>Home page</legend>
              <label><input type="checkbox" checked={form.featured} onChange={event => update({ featured: event.target.checked })} /> Show in Selected work and the gallery</label>
              <p className="hint">The home page is laid out for three posts.</p>
            </fieldset>
          </div>
        </section>
      </>}

      <div className="editor-bar">
        {error && <p role="alert" className="error">
          {error.status === 401 ? <>Your session ended. <a className="underline" href="/login">Sign in</a> and come back. Your text is kept on this device.</>
            : error.message}
        </p>}
        <button id="save-post" type="submit" className={published ? 'primary' : 'secondary'} disabled={busy}>
          {published ? 'Save changes' : 'Save draft'}
        </button>
        <button id="publish-post" type="button" className={published ? 'underline' : 'primary'} disabled={busy}
          onClick={() => save(published ? 'draft' : 'published')}>{published ? 'Unpublish' : 'Publish'}</button>
        <button type="button" className="underline" onClick={() => {
          setPreview(!preview)
          window.scrollTo(0, 0)
        }}>{preview ? 'Back to editing' : 'Preview'}</button>
        <p className="quiet" role="status">{state}</p>
        {(dirty || outdated) && <button type="button" className="underline" disabled={busy} onClick={discard}>Discard changes</button>}
        {post && !published && <button type="button" className="underline" disabled={busy} onClick={remove}>Delete draft</button>}
      </div>
    </form>
  </>
}
