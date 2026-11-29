import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import './Login.css'

const TEST_ACCOUNTS = [
  { label: 'Admin', email: 'admin@hotel.com', password: 'admin123' },
  { label: 'Manager', email: 'manager@hotel.com', password: 'manager123' },
  { label: 'Réception', email: 'reception@hotel.com', password: 'reception123' },
]

function Icon({ children, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const HomeIcon = (props) => (
  <Icon {...props}>
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </Icon>
)

const CalendarIcon = (props) => (
  <Icon {...props}>
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </Icon>
)

const CardIcon = (props) => (
  <Icon {...props}>
    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
    <line x1="1" y1="10" x2="23" y2="10" />
  </Icon>
)

const ChartIcon = (props) => (
  <Icon {...props}>
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </Icon>
)

const EyeIcon = (props) => (
  <Icon {...props}>
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
)

const EyeOffIcon = (props) => (
  <Icon {...props}>
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </Icon>
)

const FEATURES = [
  { icon: <HomeIcon />, title: 'Chambres et clients', text: 'Gérez vos chambres et les profils de vos clients.' },
  { icon: <CalendarIcon />, title: 'Réservations', text: 'Check-in, check-out et disponibilités en temps réel.' },
  { icon: <CardIcon />, title: 'Paiements et factures', text: 'Suivi des paiements et factures PDF.' },
  { icon: <ChartIcon />, title: 'Tableau de bord', text: "Suivez l'activité avec des indicateurs clairs." },
]

function Login() {
  const { user, login } = useAuth()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) {
    return <Navigate to={from} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  const fillAccount = (account) => {
    setEmail(account.email)
    setPassword(account.password)
    setError('')
  }

  return (
    <div className="lg-page">
      {/* ===== Moitié gauche : présentation ===== */}
      <aside className="lg-hero">
        <div className="lg-brand">
          {/* Marque provisoire : à remplacer par le logo plus tard */}
          <div className="lg-mark">
            <HomeIcon size={26} />
          </div>
          <div>
            <div className="lg-brand-name">Hotel Management</div>
            <div className="lg-brand-sub">SYSTEM</div>
          </div>
        </div>

        <div className="lg-hero-body">
          <h1 className="lg-title">
            Centraliser.<br />
            Gérer.<br />
            <span className="lg-gold">Optimiser.</span>
          </h1>
          <p className="lg-lead">
            Une seule application pour piloter toutes les opérations de votre hôtel,
            de la réservation au départ du client.
          </p>

          <ul className="lg-features">
            {FEATURES.map((f) => (
              <li key={f.title}>
                <span className="lg-feature-icon">{f.icon}</span>
                <span>
                  <strong>{f.title}</strong>
                  <small>{f.text}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg-hero-foot">© 2026 Hotel Management System</div>
      </aside>

      {/* ===== Moitié droite : formulaire ===== */}
      <main className="lg-panel">
        <div className="lg-form-wrap">
          <div className="lg-mobile-brand">
            <div className="lg-mark lg-mark-dark">
              <HomeIcon size={22} />
            </div>
            <span>Hotel Management System</span>
          </div>

          <h2 className="lg-heading">Bienvenue</h2>
          <p className="lg-subheading">Connectez-vous pour accéder à votre espace.</p>

          {error && (
            <div className="lg-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate={false}>
            <div className="lg-field">
              <label htmlFor="email">Adresse email</label>
              <input
                id="email"
                type="email"
                placeholder="nom@hotel.com"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="lg-field">
              <label htmlFor="password">Mot de passe</label>
              <div className="lg-password">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Votre mot de passe"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="lg-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            <button type="submit" className="lg-submit" disabled={loading}>
              {loading ? (
                <>
                  <span className="lg-spinner" aria-hidden="true" /> Connexion...
                </>
              ) : (
                'Se connecter'
              )}
            </button>
          </form>

          <div className="lg-demo">
            <div className="lg-demo-title">Comptes de test : cliquez pour remplir</div>
            <div className="lg-demo-list">
              {TEST_ACCOUNTS.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  className="lg-chip"
                  onClick={() => fillAccount(a)}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default Login