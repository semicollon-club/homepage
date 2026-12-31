const paths = {
  out: 'M4 20 20 4M4 4H20V20',
  next: 'M2 12H22M13 3L22 12L13 21',
  prev: 'M22 12H2M11 3L2 12L11 21',
  up: 'M12 22V2M3 11L12 2L21 11',
  down: 'M12 2V22M3 13L12 22L21 13',
}

export default function Arrow({ direction = 'out' }: { direction?: keyof typeof paths }) {
  return <svg aria-hidden="true" className="arrow" data-direction={direction} viewBox="0 0 24 24" fill="none">
    <path d={paths[direction]} stroke="currentColor" strokeWidth="1.65" />
  </svg>
}
