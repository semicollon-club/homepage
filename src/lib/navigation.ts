export const LOCATION_CHANGE_EVENT = 'locationchange'
export const locationKey = () => location.pathname + location.search + location.hash

export function navigate(path: string, replace = false) {
  const target = new URL(path, location.origin)
  if (target.origin !== location.origin) return
  if (target.href === location.href) {
    const section = document.getElementById(target.hash.slice(1))
    if (section) section.scrollIntoView()
    else window.scrollTo(0, 0)
    return
  }
  if (replace) history.replaceState(history.state, '', target)
  else {
    history.replaceState({ ...history.state, y: window.scrollY, focus: document.activeElement?.id }, '')
    history.pushState(null, '', target)
  }
  window.dispatchEvent(new Event(LOCATION_CHANGE_EVENT))
}
