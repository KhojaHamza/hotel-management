import { useAuth } from '../hooks/useAuth'
import { ROLE_LABELS } from '../utils/roles'
import { LogoutIcon } from './Icons'

function Topbar() {
  const { user, logout } = useAuth()

  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const initial = (user.name || '?').charAt(0).toUpperCase()

  return (
    <header className="topbar">
      <div>
        <div className="tb-title">Gestion hôtelière</div>
        <div className="tb-date">{today}</div>
      </div>

      <div className="tb-user">
        <div className="tb-avatar">{initial}</div>
        <div className="d-none d-sm-block">
          <div className="tb-name">{user.name}</div>
          <span className="tb-role">{ROLE_LABELS[user.role]}</span>
        </div>
        <button className="btn btn-outline-danger btn-sm tb-logout" onClick={logout}>
          <LogoutIcon size={16} /> Déconnexion
        </button>
      </div>
    </header>
  )
}

export default Topbar