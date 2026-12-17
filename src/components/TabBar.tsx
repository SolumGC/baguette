import { NavLink } from 'react-router-dom'

const TABS = [
  { to: '/', label: 'Hunt', icon: '🗺️', end: true },
  { to: '/battle', label: 'Battle', icon: '⚔️', end: false },
  { to: '/slice', label: 'Slice', icon: '🔪', end: false },
  { to: '/basket', label: 'Basket', icon: '🧺', end: false },
]

export function TabBar() {
  return (
    <nav className="tab-bar" aria-label="Main">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.end}
          className={({ isActive }) => `tab${isActive ? ' tab--active' : ''}`}
        >
          <span className="tab__icon" aria-hidden="true">{t.icon}</span>
          <span className="tab__label">{t.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
