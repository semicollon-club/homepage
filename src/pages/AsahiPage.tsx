import { useState, type FormEvent } from 'react'
import { Glyph } from '../components/Artwork'
import Link from '../components/Link'
import Arrow from '../components/Arrow'
import { suggestions } from '../data/answers'
import { useWork } from '../hooks/useWork'
import { findAnswers } from '../lib/answers'
import './AsahiPage.css'

export default function AsahiPage() {
  const [draft, setDraft] = useState('')
  const [question, setQuestion] = useState('')
  const { items } = useWork()
  const results = findAnswers(items, question)
  function ask(text: string) {
    setQuestion(text.trim())
    setDraft('')
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (draft.trim()) ask(draft)
  }

  return <div className="asahi">
    <h1 className="page-title">Asahi</h1>
    <section className="split">
      <div>
        <h2>Club Q&amp;A</h2>
        <p className="quiet">Search public club pages in English or Korean. Questions stay in this tab. Live chat is available on Discord.</p>
        <Link className="underline" to="/activities/asahi">About Asahi <Arrow direction="next" /></Link>
      </div>
      <div className="asahi-panel">
        {!question && <div className="asahi-intro">
          <Glyph art="sun" /><p className="subheading">Ask about Semicolon</p>
        </div>}
        <div aria-live="polite">
          {question && <>
            <div className="spread bar"><h3>{question}</h3><button onClick={() => ask('')}>Clear</button></div>
            {results.length > 0 ? results.map(result => <article key={result.path}>
              <p className="prose">{result.text}</p>
              <Link className="underline" to={result.path}>{result.source} <Arrow direction="next" /></Link>
            </article>) : <article>
              <p className="prose">No answer found in the club pages.</p>
              <Link className="underline" to="/recruit#faq">FAQ</Link>
              <Link className="underline" to="/activities">Work</Link>
            </article>}
          </>}
        </div>
        <div className="suggestions">
          {suggestions.map(text => <button key={text} onClick={() => ask(text)}>{text}</button>)}
        </div>
        <form onSubmit={submit}>
          <input value={draft} onChange={event => setDraft(event.target.value)} aria-label="Question"
            placeholder="Ask a question" required maxLength={300} />
          <button aria-label="Find answers" type="submit"><Arrow direction="next" /></button>
        </form>
      </div>
    </section>
  </div>
}
