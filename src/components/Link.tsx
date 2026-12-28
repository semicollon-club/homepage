import type { AnchorHTMLAttributes, MouseEvent } from 'react'
import { navigate } from '../lib/navigation'

interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string
}

function Link({ to, onClick, children, ...rest }: LinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (event.defaultPrevented || event.button !== 0 || event.currentTarget.target === '_blank') return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(to)
  }

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  )
}

export default Link
