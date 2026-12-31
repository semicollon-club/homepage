// 글 본문의 서식. 빈 줄은 문단을 나누고, 줄 앞의 ##는 소제목, -는 목록, ```는 코드다.
// 문단 안에서는 **굵게**, `코드`, [글자](주소)와 https 주소를 알아본다. HTML은 해석하지 않는다.
export type Block =
  | { kind: 'heading'; text: string }
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'list'; items: string[] }

export type Span =
  | { kind: 'text' | 'strong' | 'code'; text: string }
  | { kind: 'link'; text: string; url: string }

/** 링크로 걸 수 있는 주소인지. https 주소이거나 이 사이트 안의 경로여야 한다 (백엔드의 검사와 같다) */
export const isLink = (url: string) =>
  /^\/(?![/\\])\S*$/.test(url) || (url.startsWith('https://') && URL.canParse(url))

export function parseNotes(notes: string): Block[] {
  const blocks: Block[] = []
  let code: string[] | null = null
  let joined = false // 빈 줄 없이 앞줄에 이어지는지
  for (const line of notes.split(/\r?\n/)) {
    if (line.startsWith('```')) {
      if (code) blocks.push({ kind: 'code', text: code.join('\n') })
      code = code ? null : []
      joined = false
      continue
    }
    if (code) {
      code.push(line)
      continue
    }
    const last = joined ? blocks.at(-1) : undefined
    const heading = /^#{1,6}\s+(.+)/.exec(line)?.[1]
    const item = /^\s*[-*]\s+(.+)/.exec(line)?.[1]
    joined = line.trim() !== '' && !heading
    if (heading) blocks.push({ kind: 'heading', text: heading })
    else if (item && last?.kind === 'list') last.items.push(item)
    else if (item) blocks.push({ kind: 'list', items: [item] })
    else if (last?.kind === 'text' && joined) last.text += '\n' + line
    else if (joined) blocks.push({ kind: 'text', text: line })
  }
  if (code?.length) blocks.push({ kind: 'code', text: code.join('\n') })
  return blocks
}

const MARKS = /`([^`\n]+)`|\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^()\s]+)\)|https:\/\/[^\s<>()]*[^\s<>().,:;!?'"]/g

export function parseSpans(text: string): Span[] {
  const spans: Span[] = []
  let end = 0
  for (const match of text.matchAll(MARKS)) {
    const [whole, code, strong, label, url = whole] = match
    if (!code && !strong && !isLink(url)) continue
    if (match.index > end) spans.push({ kind: 'text', text: text.slice(end, match.index) })
    if (code) spans.push({ kind: 'code', text: code })
    else if (strong) spans.push({ kind: 'strong', text: strong })
    else spans.push({ kind: 'link', text: label ?? whole, url })
    end = match.index + whole.length
  }
  if (end < text.length) spans.push({ kind: 'text', text: text.slice(end) })
  return spans
}

/** 본문의 첫 문단을 서식 없이. Asahi의 답변에 쓴다 */
export function firstParagraph(notes: string): string {
  const block = parseNotes(notes).find(item => item.kind === 'text')
  return block ? parseSpans(block.text).map(span => span.text).join('') : ''
}
