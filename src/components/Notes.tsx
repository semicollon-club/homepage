import { parseNotes, parseSpans } from '../lib/notes'
import { WorkLink } from './WorkIndex'
import './Notes.css'

function Spans({ text }: { text: string }) {
  return parseSpans(text).map((span, index) => {
    if (span.kind === 'link') return <WorkLink key={index} className="underline" to={span.url}>{span.text}</WorkLink>
    if (span.kind === 'strong') return <strong key={index}>{span.text}</strong>
    if (span.kind === 'code') return <code key={index}>{span.text}</code>
    return span.text
  })
}

/** 글 본문. 서식은 lib/notes.ts에 정리되어 있다 */
export default function Notes({ text }: { text: string }) {
  return <div className="prose body-text">
    {parseNotes(text).map((block, index) => {
      if (block.kind === 'list') return <ul key={index}>
        {block.items.map((item, i) => <li key={i}><Spans text={item} /></li>)}
      </ul>
      if (block.kind === 'code') return <pre key={index} tabIndex={0}><code>{block.text}</code></pre>
      if (block.kind === 'heading') return <h3 key={index}><Spans text={block.text} /></h3>
      return <p key={index}><Spans text={block.text} /></p>
    })}
  </div>
}
