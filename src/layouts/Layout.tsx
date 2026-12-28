import { useRef, useState, type ReactNode } from 'react'
import Link from '../components/Link'
import Mark from '../components/Mark'
import Arrow from '../components/Arrow'
import { navigation } from '../data/apps'
import { useAuth } from '../hooks/useAuth'
import './Layout.css'

interface LayoutProps {
  children: ReactNode
  path: string
  locationKey: string
}

export default function Layout({ children, path, locationKey }: LayoutProps) {
  const { user } = useAuth()
  const [menuAt, setMenuAt] = useState<string | null>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const open = menuAt === locationKey
  const account = user ? 'Account' : 'Sign in'
  const links = navigation.map(link =>
    <Link key={link.path} to={link.path}
      aria-current={path === link.path ? 'page' : path.startsWith(link.path + '/') ? 'location' : undefined}>
      {link.label}
    </Link>,
  )

  return <div className="frame">
    <button className="skip" onClick={() => document.getElementById('main')?.focus()}>Skip to content</button>
    <header className="masthead" onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        setMenuAt(null)
        menuButton.current?.focus()
      }
    }} onClick={event => {
      if ((event.target as Element).closest('a')) setMenuAt(null)
    }}>
      <Link to="/" className="brand" aria-label="Semicolon home">
        <Mark />
        <span className="desktop">Chungwoon University<br />Coding Club</span>
        <span className="mobile">Semicolon</span>
      </Link>
      <nav className="desktop" aria-label="Main">{links}</nav>
      <div className="tools">
        <Link className="desktop" to="/login">{account}</Link>
        <Link className="mobile" to="/activities">Work</Link>
        <Link className="apply" to="/recruit">Apply <Arrow /></Link>
        <button className="mobile" ref={menuButton} aria-expanded={open}
          aria-controls="mobile-menu" onClick={() => setMenuAt(open ? null : locationKey)}>
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      <nav className="mobile" id="mobile-menu" aria-label="Main" hidden={!open}>
        {links}<Link to="/organization">People</Link><Link to="/login">{account}</Link>
      </nav>
    </header>
    <main id="main" tabIndex={-1}>{children}</main>
    <footer>
      <Link to="/" className="brand"><Mark /> Semicolon</Link>
      <nav aria-label="Footer">
        <Link to="/organization">People</Link>
        <Link to="/recruit#faq">FAQ</Link>
        <a href="https://github.com/semicollon-club" target="_blank" rel="noopener noreferrer">GitHub <Arrow /></a>
      </nav>
      <button onClick={() => {
        window.scrollTo(0, 0)
        document.querySelector<HTMLAnchorElement>('.masthead .brand')?.focus()
      }}>Top <Arrow direction="up" /></button>
    </footer>
  </div>
}
