export function MarkShape() {
  return <>
    <circle cx="40" cy="38" r="33" />
    <path d="M40 80C59 80 74 95 74 114C74 140 52 158 13 160V145C27 144 38 137 42 130H7V114C7 95 21 80 40 80Z" />
  </>
}

export default function Mark() {
  return <svg className="mark" viewBox="0 0 80 160" fill="currentColor" aria-hidden="true">
    <MarkShape />
  </svg>
}
