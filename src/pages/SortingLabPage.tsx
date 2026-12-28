import { useEffect, useMemo, useState } from 'react'
import Arrow from '../components/Arrow'
import Link from '../components/Link'
import { shuffled, traceSort, type SortFrame } from '../lib/sorting'
import './SortingLabPage.css'

const start = [7, 3, 10, 5, 2, 9, 1, 6, 8, 4]

function Plot({ title, frame }: { title: string; frame: SortFrame }) {
  return <section className="plot">
    <div className="bar">
      <h2>{title}</h2>
      <span className="mono">{frame.action}</span>
    </div>
    <svg viewBox="0 0 500 250" role="img" aria-label={frame.values.join(', ')}>
      {frame.values.map((value, i) => <g key={i}>
        <rect x={i * 50 + 7} y={225 - value * 21} width="36" height={value * 21}
          className={frame.pair.includes(i) ? 'active' : ''} />
        <text x={i * 50 + 25} y="244" textAnchor="middle">{value}</text>
      </g>)}
    </svg>
    <div className="spread">
      <span>Comparisons <strong>{frame.comparisons}</strong></span>
      <span>Swaps <strong>{frame.swaps}</strong></span>
    </div>
  </section>
}

export default function SortingLabPage() {
  const [values, setValues] = useState(start)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const traces = useMemo(() => ({
    insertion: traceSort(values, 'insertion'),
    selection: traceSort(values, 'selection'),
  }), [values])
  const end = Math.max(traces.insertion.length, traces.selection.length) - 1

  const running = playing && step < end
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setStep(previous => Math.min(end, previous + 1))
    }, 280)
    return () => window.clearInterval(timer)
  }, [end, running])

  const seek = (position: number) => {
    setPlaying(false)
    setStep(position)
  }
  const restart = (input: number[]) => {
    seek(0)
    setValues(input)
  }
  return <div className="lab">
    <div className="record-nav spread">
      <Link to="/activities/algorithms"><Arrow direction="prev" /> Notes</Link>
      <span className="quiet">Algorithms study</span>
    </div>
    <h1 className="page-title">Sorting Lab</h1>
    <div className="lab-grid">
      <Plot title="Insertion sort" frame={traces.insertion[Math.min(step, traces.insertion.length - 1)]} />
      <Plot title="Selection sort" frame={traces.selection[Math.min(step, traces.selection.length - 1)]} />
    </div>
    <div className="lab-position">
      <input aria-label="Step" type="range" min={0} max={end} value={step} onChange={event => seek(Number(event.target.value))} />
      <span className="mono">{step} / {end}</span>
    </div>
    <div className="lab-tools">
      <button className="primary" onClick={() => {
        if (step === end) setStep(0)
        setPlaying(!running)
      }}>{running ? 'Pause' : step === end ? 'Replay' : 'Play'}</button>
      <button disabled={!step} onClick={() => seek(step - 1)} aria-label="Previous step"><Arrow direction="prev" /></button>
      <button disabled={step === end} onClick={() => seek(step + 1)} aria-label="Next step"><Arrow direction="next" /></button>
      <button onClick={() => seek(0)}>Reset</button>
      <button onClick={() => restart(shuffled(values))}>Shuffle</button>
      <button onClick={() => restart([1, 2, 3, 4, 6, 5, 7, 8, 9, 10])}>Nearly sorted</button>
    </div>
    <p className="quiet">Each step shows one comparison or swap in each active plot. Orange marks the pair of values in use.</p>
  </div>
}
