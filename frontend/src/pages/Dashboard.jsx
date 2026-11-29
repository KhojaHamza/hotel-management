import { useEffect, useState } from 'react'
import ChartCanvas from '../components/ChartCanvas'
import { HomeIcon, PercentIcon, CalendarIcon, TrendingIcon } from '../components/Icons'
import { useAuth } from '../hooks/useAuth'
import { getRooms } from '../services/roomService'
import { getReservations } from '../services/reservationService'
import { getPayments } from '../services/paymentService'
import { ROOM_STATUS, ROOM_STATUS_LABELS } from '../utils/roomConstants'
import { RESERVATION_STATUS, RESERVATION_STATUS_LABELS } from '../utils/reservationConstants'

const pad = (n) => String(n).padStart(2, '0')
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
const money = (n) => `${Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} DT`

// Palette alignée sur la page de connexion
const NAVY = '#1b4f86'
const GOLD = '#c9a24b'
const RESERVATION_COLORS = [NAVY, '#2e9e6b', '#8a97ab', '#d9534f']
const ROOM_COLORS = {
  available: '#2e9e6b',
  occupied: NAVY,
  cleaning: GOLD,
  maintenance: '#8a97ab',
}

const barOptions = {
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { display: false } },
    y: { beginAtZero: true, grid: { color: '#eef1f6' } },
  },
}

const doughnutOptions = {
  cutout: '68%',
  plugins: {
    legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 16 } },
  },
}

// Calcule tous les indicateurs à partir des données (appelé une seule fois au chargement)
function buildStats(rooms, reservations, payments) {
  const now = new Date()

  const occupied = rooms.filter((r) => r.status === ROOM_STATUS.OCCUPIED).length
  const occupancyRate = rooms.length ? Math.round((occupied / rooms.length) * 100) : 0
  const activeReservations = reservations.filter(
    (r) =>
      r.status === RESERVATION_STATUS.CONFIRMED || r.status === RESERVATION_STATUS.CHECKED_IN
  ).length

  const dailyLabels = []
  const dailyValues = []
  for (let i = 6; i >= 0; i--) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const key = dayKey(day)
    dailyLabels.push(`${pad(day.getDate())}/${pad(day.getMonth() + 1)}`)
    dailyValues.push(
      payments
        .filter((p) => dayKey(new Date(p.paidAt)) === key)
        .reduce((sum, p) => sum + Number(p.amount), 0)
    )
  }

  const monthlyLabels = []
  const monthlyValues = []
  for (let i = 5; i >= 0; i--) {
    const month = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = monthKey(month)
    monthlyLabels.push(month.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }))
    monthlyValues.push(
      payments
        .filter((p) => monthKey(new Date(p.paidAt)) === key)
        .reduce((sum, p) => sum + Number(p.amount), 0)
    )
  }

  const statuses = Object.values(RESERVATION_STATUS)
  const statusLabels = statuses.map((s) => RESERVATION_STATUS_LABELS[s])
  const statusValues = statuses.map((s) => reservations.filter((r) => r.status === s).length)

  const roomStatuses = Object.values(ROOM_STATUS)
  const roomLabels = roomStatuses.map((s) => ROOM_STATUS_LABELS[s] || s)
  const roomValues = roomStatuses.map((s) => rooms.filter((r) => r.status === s).length)
  const roomColors = roomStatuses.map((s) => ROOM_COLORS[s] || '#8a97ab')

  return {
    totalRooms: rooms.length,
    occupancyRate,
    activeReservations,
    monthRevenue: monthlyValues[monthlyValues.length - 1],
    dailyLabels,
    dailyValues,
    monthlyLabels,
    monthlyValues,
    statusLabels,
    statusValues,
    roomLabels,
    roomValues,
    roomColors,
  }
}

function KpiCard({ title, value, tone, icon }) {
  return (
    <div className="col-sm-6 col-xl-3">
      <div className="card h-100">
        <div className="kpi">
          <div className={`kpi-icon kpi-${tone}`}>{icon}</div>
          <div>
            <div className="kpi-label">{title}</div>
            <div className="kpi-value">{value}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Dashboard() {
  const { hasRole } = useAuth()
  const canSeeRevenue = hasRole(['admin', 'manager'])
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    Promise.all([getRooms(), getReservations(), getPayments()])
      .then(([rooms, reservations, payments]) => {
        if (!ignore) setStats(buildStats(rooms, reservations, payments))
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
    return () => {
      ignore = true
    }
  }, [])

  if (error) return <div className="alert alert-danger">{error}</div>

  if (!stats) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border" />
      </div>
    )
  }

  return (
    <div className="container-fluid">
      <div className="page-head">
        <h2 className="page-title">Dashboard</h2>
        <p className="page-sub">Vue d'ensemble de l'activité de l'hôtel</p>
      </div>

      <div className="row g-3 mb-4">
        <KpiCard title="Chambres" value={stats.totalRooms} tone="navy" icon={<HomeIcon size={24} />} />
        <KpiCard
          title="Taux d'occupation"
          value={`${stats.occupancyRate} %`}
          tone="green"
          icon={<PercentIcon size={24} />}
        />
        <KpiCard
          title="Réservations actives"
          value={stats.activeReservations}
          tone="gold"
          icon={<CalendarIcon size={24} />}
        />
        {canSeeRevenue && (
          <KpiCard
            title="Revenus du mois"
            value={money(stats.monthRevenue)}
            tone="rose"
            icon={<TrendingIcon size={24} />}
          />
        )}
      </div>

      <div className="row g-4">
        {canSeeRevenue && (
          <div className="col-lg-6">
            <div className="card h-100">
              <div className="card-header">Revenus des 7 derniers jours (DT)</div>
              <div className="card-body">
                <ChartCanvas
                  type="bar"
                  labels={stats.dailyLabels}
                  options={barOptions}
                  datasets={[
                    {
                      label: 'Revenus',
                      data: stats.dailyValues,
                      backgroundColor: NAVY,
                      borderRadius: 8,
                      maxBarThickness: 38,
                    },
                  ]}
                />
              </div>
            </div>
          </div>
        )}

        {canSeeRevenue && (
          <div className="col-lg-6">
            <div className="card h-100">
              <div className="card-header">Revenus des 6 derniers mois (DT)</div>
              <div className="card-body">
                <ChartCanvas
                  type="line"
                  labels={stats.monthlyLabels}
                  options={barOptions}
                  datasets={[
                    {
                      label: 'Revenus',
                      data: stats.monthlyValues,
                      borderColor: GOLD,
                      backgroundColor: 'rgba(201, 162, 75, 0.18)',
                      pointBackgroundColor: NAVY,
                      pointRadius: 4,
                      fill: true,
                      tension: 0.35,
                    },
                  ]}
                />
              </div>
            </div>
          </div>
        )}

        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-header">Réservations par statut</div>
            <div className="card-body">
              <ChartCanvas
                type="doughnut"
                labels={stats.statusLabels}
                options={doughnutOptions}
                datasets={[{ data: stats.statusValues, backgroundColor: RESERVATION_COLORS, borderWidth: 0 }]}
              />
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-header">Chambres par état</div>
            <div className="card-body">
              <ChartCanvas
                type="doughnut"
                labels={stats.roomLabels}
                options={doughnutOptions}
                datasets={[{ data: stats.roomValues, backgroundColor: stats.roomColors, borderWidth: 0 }]}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard