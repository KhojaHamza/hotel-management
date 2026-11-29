import { NavLink } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ROLES } from '../utils/roles'
import {
  HomeIcon,
  GridIcon,
  KeyIcon,
  UsersIcon,
  CalendarIcon,
  CardIcon,
  CoffeeIcon,
  ShieldIcon,
} from './Icons'

const ICONS = {
  '/': GridIcon,
  '/rooms': KeyIcon,
  '/customers': UsersIcon,
  '/reservations': CalendarIcon,
  '/payments': CardIcon,
  '/services': CoffeeIcon,
  '/users': ShieldIcon,
}

const links = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/rooms', label: 'Chambres' },
  { to: '/customers', label: 'Clients' },
  { to: '/reservations', label: 'Réservations' },
  { to: '/payments', label: 'Paiements' },
  { to: '/services', label: 'Services' },
  { to: '/users', label: 'Utilisateurs', roles: [ROLES.ADMIN] },
]

function Sidebar() {
  const { hasRole } = useAuth()
  const visibleLinks = links.filter((link) => !link.roles || hasRole(link.roles))

  return (
    <aside className="sidebar">
      <div className="sb-brand">
        <div className="sb-mark">
          <HomeIcon size={22} />
        </div>
        <div>
          <div className="sb-name">Hotel Management</div>
          <div className="sb-sub">SYSTEM</div>
        </div>
      </div>

      <div className="sb-section">MENU</div>
      <nav className="sb-nav">
        {visibleLinks.map(({ to, label, end }) => {
          const IconCmp = ICONS[to]
          return (
            <NavLink key={to} to={to} end={end} className="sb-link">
              {IconCmp && <IconCmp size={19} />}
              <span>{label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="sb-foot">© 2026 Hotel Management System</div>
    </aside>
  )
}

export default Sidebar