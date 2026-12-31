import { useState } from 'react'
import Link from './components/Link'
import Arrow from './components/Arrow'
import Mark from './components/Mark'
import WorkIndex from './components/WorkIndex'
import { Poster } from './components/Artwork'
import { useWork } from './hooks/useWork'
import { featured, workPath } from './lib/work'
import './App.css'

function Gallery() {
  const work = useWork()
  const items = featured(work.items)
  const [position, setPosition] = useState(0)
  const index = position % items.length
  const item = items[index]
  if (!item) return null
  const step = (by: number) => setPosition((index + by + items.length) % items.length)
  return <section className="gallery home-grid" aria-label="Project gallery" onKeyDown={event => {
    if (event.key === 'ArrowLeft') step(-1)
    if (event.key === 'ArrowRight') step(1)
  }}>
    <div className="gallery-caption">
      <div className="gallery-bar">
        <h2>Gallery</h2>
        <div className="gallery-controls">
          <button onClick={() => step(-1)} aria-label="Previous project"><Arrow direction="prev" /></button>
          <span className="mono">{String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
          <button onClick={() => step(1)} aria-label="Next project"><Arrow direction="next" /></button>
        </div>
      </div>
      <div className="gallery-copy" aria-live="polite">
        <h3>{item.title}</h3>
        <p className="quiet">{item.summary}</p>
        <Link to={workPath(item)}>Notes <Arrow direction="next" /></Link>
      </div>
    </div>
    <Link className="gallery-print" to={workPath(item)} aria-label={item.title + ' artwork and notes'}>
      <Poster art={item.artwork} />
    </Link>
  </section>
}

export default function App() {
  return <>
    <div className="identity">
      <div className="wordmark">
        <h1>Semicolon</h1><Mark />
      </div>
      <div className="club-line">
        <span className="campus"><span className="mobile">Chungwoon University Coding Club</span><span className="desktop">Incheon Campus</span></span>
        <Link to="/schedule">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
            <rect x="2" y="4" width="16" height="14" rx="1.5" /><path d="M2 8h16M6 1v6M14 1v6" />
          </svg>
          Wednesdays, 18:00–20:00 <Arrow direction="next" />
        </Link>
      </div>
    </div>
    <WorkIndex home />
    <Gallery />
  </>
}
