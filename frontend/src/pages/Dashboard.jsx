import { useEffect, useState } from 'react'
import ChartCanvas from '../components/ChartCanvas'
import { getRooms } from '../services/roomService'
import { getReservations } from '../services/reservationService'
import { getPayments } from '../services/paymentService'
import { ROOM_STATUS } from '../utils/roomConstants'
import { RESERVATION_STATUS, RESERVATION_STATUS_LABELS } from '../utils/reservationConstants'

const pad = (n) => String(n).padStart(2, '0')
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`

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
        .reduce((sum, p) => sum + p.amount, 0)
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
        .reduce((sum, p) => sum + p.amount, 0)
    )
  }

  const statuses = Object.values(RESERVATION_STATUS)
  const statusLabels = statuses.map((s) => RESERVATION_STATUS_LABELS[s])
  const statusValues = statuses.map((s) => reservations.filter((r) => r.status === s).length)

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
  }
}

function KpiCard({ title, value, color }) {
  return (
    <div className="col-sm-6 col-xl-3">
      <div className="card shadow-sm h-100">
        <div className="card-body">
          <div className="text-muted small">{title}</div>
          <div className={`fs-2 fw-bold text-${color}`}>{value}</div>
        </div>
      </div>
    </div>
  )
}

function Dashboard() {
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
      <h2 className="mb-4">Dashboard</h2>

      <div className="row g-3 mb-4">
        <KpiCard title="Chambres" value={stats.totalRooms} color="primary" />
        <KpiCard title="Taux d'occupation" value={`${stats.occupancyRate} %`} color="success" />
        <KpiCard title="Réservations actives" value={stats.activeReservations} color="warning" />
        <KpiCard title="Revenus du mois" value={`${stats.monthRevenue} DT`} color="danger" />
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card shadow-sm">
            <div className="card-header fw-semibold">Revenus des 7 derniers jours (DT)</div>
            <div className="card-body">
              <ChartCanvas
                type="bar"
                labels={stats.dailyLabels}
                datasets={[{ label: 'Revenus', data: stats.dailyValues, backgroundColor: '#0d6efd' }]}
              />
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card shadow-sm">
            <div className="card-header fw-semibold">Revenus des 6 derniers mois (DT)</div>
            <div className="card-body">
              <ChartCanvas
                type="line"
                labels={stats.monthlyLabels}
                datasets={[
                  {
                    label: 'Revenus',
                    data: stats.monthlyValues,
                    borderColor: '#198754',
                    backgroundColor: '#198754',
                    tension: 0.3,
                  },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card shadow-sm">
            <div className="card-header fw-semibold">Réservations par statut</div>
            <div className="card-body">
              <ChartCanvas
                type="doughnut"
                labels={stats.statusLabels}
                datasets={[
                  {
                    data: stats.statusValues,
                    backgroundColor: ['#0d6efd', '#198754', '#6c757d', '#dc3545'],
                  },
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard