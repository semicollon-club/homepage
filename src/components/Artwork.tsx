import type { Artwork } from '../data/activities'
import { MarkShape } from './Mark'
import './Artwork.css'

function tile(count: number, x: number, y: number, dots = false) {
  const side = 200 / count
  return <g>{Array.from({ length: count * count }, (_, i) => {
    const left = x + (i % count) * side
    const top = y + Math.floor(i / count) * side
    return dots
      ? <circle key={i} cx={left + side / 2} cy={top + side / 2} r={side / 2} />
      : <rect key={i} x={left + side * .055} y={top + side * .055} width={side * .89} height={side * .89} />
  })}</g>
}

const heights = [12, 23, 32, 44, 56]
// 글은 서버에서 오므로 이 버전에 없는 그림 이름이 들어 있을 수 있다. 그때는 mark를 쓴다.
const glyphs = {
  matrix: Array.from({ length: 16 }, (_, i) =>
    <rect key={i} x={2 + (i % 4) * 16} y={2 + Math.floor(i / 4) * 16} width="12" height="12" />),
  sun: <><path d="M3 34a29 29 0 0 1 58 0Z" /><path d="M0 38h64v6H0zm4 10h56v5H4zm7 9h42v3H11z" /></>,
  bars: heights.map((height, i) => <rect key={i} x={i * 13 + 1} y={60 - height} width="10" height={height} />),
  letters: <path d="M5 4h54v19H48V12H5zM0 26h64v8H0zM5 37h54v15H16v3h43v7H5V46h43v-3H5z" />,
  checks: <path d="m0 30 9-9 12 12L52 2l9 9-40 40zm31 24 25-25 8 8-25 25z" />,
  mark: <g transform="translate(16 0) scale(.4)"><MarkShape /></g>,
}

export function Glyph({ art }: { art: Artwork }) {
  return <svg aria-hidden="true" className={'glyph ' + art} viewBox="0 0 64 64" fill="currentColor">
    {glyphs[art] ?? glyphs.mark}
  </svg>
}

function printDesign(art: Artwork) {
  switch (art) {
    case 'matrix':
      return <>
        <path d="M0 0h200v200C89 200 0 111 0 0M400 200V0h200c0 110-90 200-200 200M200 400V200h200c0 110-90 200-200 200M800 400H600V200c110 0 200 90 200 200" />
        {tile(4, 200, 0, true)}
        {tile(8, 600, 0)}
        {tile(8, 0, 200)}
        {tile(2, 400, 200, true)}
        <circle className="ink" cx="400" cy="200" r="36" />
      </>
    case 'sun':
      return <>
        <circle cx="400" cy="237" r="201" />
        <path className="sky" d="M0 225H800V400H0Z" />
        {Array.from({ length: 10 }, (_, i) =>
          <rect key={i} x={195 - i * 11} y={231 + 17 * i} width={410 + 22 * i} height={15 - 1.3 * i} />)}
        <rect className="ink" y="222" width="800" height="5" />
      </>
    case 'bars':
      return Array.from({ length: 16 }, (_, i) => {
        const height = 48 + ((i * 7) % 16) * 21
        return <rect key={i} x={16 + i * 49} y={400 - height} width="34" height={height} />
      })
    default:
      return [0, 1, 2].map(i => <g key={i} transform={`translate(${37 + i * 250} 87) scale(3.55)`}>
        {glyphs[art] ?? glyphs.mark}
      </g>)
  }
}

export function Poster({ art }: { art: Artwork }) {
  return <svg aria-hidden="true" className={'poster ' + art} viewBox="0 0 800 400" fill="currentColor">
    {printDesign(art)}
  </svg>
}
