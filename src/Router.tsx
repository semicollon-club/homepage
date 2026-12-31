import { lazy, Suspense, useEffect, useLayoutEffect, useState, type ComponentType } from 'react'
import App from './App'
import Layout from './layouts/Layout'
import AboutPage from './pages/AboutPage'
import ActivitiesPage from './pages/ActivitiesPage'
import ActivityPage from './pages/ActivityPage'
import AsahiPage from './pages/AsahiPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import OrganizationPage from './pages/OrganizationPage'
import PendingPage from './pages/PendingPage'
import RecruitPage from './pages/RecruitPage'
import SchedulePage from './pages/SchedulePage'
import SortingLabPage from './pages/SortingLabPage'
import { useWork } from './hooks/useWork'
import { bySlug } from './lib/work'
import { locationKey, LOCATION_CHANGE_EVENT } from './lib/navigation'

interface Route {
  Component: ComponentType
  title: string
}

const OperationsPage = lazy(() => import('./pages/OperationsPage'))
const ManagePage = lazy(() => import('./pages/ManagePage'))

const routes: Record<string, Route> = {
  '/': { Component: App, title: 'Chungwoon University Coding Club' },
  '/about': { Component: AboutPage, title: 'About' },
  '/activities/algorithms/demo': { Component: SortingLabPage, title: 'Sorting Lab' },
  '/activities': { Component: ActivitiesPage, title: 'Work' },
  '/schedule': { Component: SchedulePage, title: 'Calendar' },
  '/organization': { Component: OrganizationPage, title: 'People' },
  '/recruit': { Component: RecruitPage, title: 'Apply' },
  '/login': { Component: LoginPage, title: 'Account' },
  '/asahi': { Component: AsahiPage, title: 'Asahi' },
  '/ops': { Component: OperationsPage, title: 'Operations' },
  '/manage': { Component: ManagePage, title: 'Manage work' },
}

const redirects: Record<string, string> = {
  '/about#program': '/activities',
  '/about#rhythm': '/schedule',
  '/#about': '/about',
  '/#apply': '/recruit#apply',
  '/#process': '/recruit#process',
  '/#faq': '/recruit#faq',
}

function readLocation() {
  const redirect = redirects[location.pathname + location.hash]
  if (redirect) history.replaceState(history.state, '', redirect)
  return locationKey()
}

export default function Router() {
  const [key, setKey] = useState(readLocation)
  const path = location.pathname.replace(/\/+$/, '') || '/'
  const { items, status } = useWork()
  const slug = /^\/activities\/([^/]+)$/.exec(path)?.[1]
  const item = slug ? bySlug(items, slug) : undefined
  // /manage/new, /manage/edit/:slug는 ManagePage가 나눈다.
  const route = routes[path.startsWith('/manage/') ? '/manage' : path]
  // 서버의 목록을 받기 전에는 없는 글이라고 단정하지 않는다.
  const pending = slug !== undefined && status !== 'ready'
  const Page = route?.Component ?? (pending ? PendingPage : NotFoundPage)
  const title = item?.title ?? route?.title ?? (pending ? 'Work' : 'Page not found')

  useEffect(() => {
    const change = () => setKey(readLocation())
    const prev = history.scrollRestoration
    history.scrollRestoration = 'manual'
    window.addEventListener('popstate', change)
    window.addEventListener(LOCATION_CHANGE_EVENT, change)
    window.addEventListener('hashchange', change)
    return () => {
      history.scrollRestoration = prev
      window.removeEventListener('popstate', change)
      window.removeEventListener(LOCATION_CHANGE_EVENT, change)
      window.removeEventListener('hashchange', change)
    }
  }, [])

  useLayoutEffect(() => {
    document.title = path === '/' ? 'Semicolon — ' + title : title + ' — Semicolon'
    const meta = document.querySelector('meta[name="description"]')
    meta?.setAttribute('content', item ? item.summary : 'Semicolon, the coding club at Chungwoon University’s Incheon campus.')
  }, [title, path, item])

  // Changing search filters should never move focus away from the input.
  const anchor = location.hash
  useLayoutEffect(() => {
    const saved = history.state
    const section = anchor && document.getElementById(anchor.slice(1))
    if (section) {
      section.focus({ preventScroll: true })
      section.scrollIntoView()
    } else {
      const focus = saved?.focus && document.getElementById(saved.focus)
      const main = document.getElementById('main')
      const target = focus || main
      target?.focus({ preventScroll: true })
      window.scrollTo(0, saved?.y ?? 0)
    }
  }, [path, anchor])

  return (
    <Layout path={path} locationKey={key}>
      <Suspense fallback={<p role="status">Loading…</p>}>
        {item ? <ActivityPage key={item.slug} item={item} /> : <Page />}
      </Suspense>
    </Layout>
  )
}
