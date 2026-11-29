import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCustomerById } from '../services/customerService'
import { getReservations } from '../services/reservationService'
import { getRooms } from '../services/roomService'
import { formatDate } from '../utils/formatters'
import {
  RESERVATION_STATUS_LABELS,
  RESERVATION_STATUS_COLORS,
} from '../utils/reservationConstants'

function CustomerDetails() {
  const { id } = useParams()
  const [customer, setCustomer] = useState(null)
  const [reservations, setReservations] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false

    Promise.all([getCustomerById(id), getReservations(), getRooms()])
      .then(([customerData, reservationsData, roomsData]) => {
        if (ignore) return
        setCustomer(customerData)
        setReservations(reservationsData)
        setRooms(roomsData)
      })
      .catch((err) => { if (!ignore) setError(err.message) })
      .finally(() => { if (!ignore) setLoading(false) })

    return () => { ignore = true }
  }, [id])

  if (loading) {
    return <div className="text-center py-5"><div className="spinner-border" role="status" /></div>
  }

  if (!customer) {
    return (
      <div>
        <div className="alert alert-danger">{error || 'Client introuvable'}</div>
        <Link to="/customers" className="btn btn-outline-secondary">Retour à la liste</Link>
      </div>
    )
  }

  // Historique du client calculé au rendu (pas stocké dans un state)
  const history = reservations.filter((r) => r.customerId === customer.id)
  const roomNumber = (roomId) => {
    const room = rooms.find((r) => r.id === roomId)
    return room ? room.number : '-'
  }
  const initials = `${(customer.firstName || '').charAt(0)}${(customer.lastName || '').charAt(0)}`.toUpperCase()

  return (
    <div style={{ maxWidth: 900 }}>
      <div className="page-head-row">
        <div className="profile-head">
          <span className="avatar-lg">{initials}</span>
          <div>
            <h2 className="page-title">{customer.firstName} {customer.lastName}</h2>
            <p className="page-sub">{history.length} réservation(s) enregistrée(s)</p>
          </div>
        </div>
        <div className="d-flex gap-2">
          <Link to="/customers" className="btn btn-outline-secondary">Retour</Link>
          <Link to={`/customers/${customer.id}/edit`} className="btn btn-primary">Modifier</Link>
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-header">Coordonnées</div>
        <div className="card-body">
          <dl className="info-grid">
            <div>
              <dt>Email</dt>
              <dd>{customer.email}</dd>
            </div>
            <div>
              <dt>Téléphone</dt>
              <dd>{customer.phone || '—'}</dd>
            </div>
            <div>
              <dt>CIN / Passeport</dt>
              <dd>{customer.nationalId || '—'}</dd>
            </div>
            <div>
              <dt>Adresse</dt>
              <dd>{customer.address || '—'}</dd>
            </div>
            <div>
              <dt>Client depuis</dt>
              <dd>{formatDate(customer.createdAt)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="card">
        <div className="card-header">Historique des réservations</div>
        {history.length === 0 ? (
          <div className="empty-state">Aucune réservation pour ce client.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Chambre</th>
                  <th>Arrivée</th>
                  <th>Départ</th>
                  <th>Montant</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {history.map((r) => (
                  <tr key={r.id}>
                    <td><span className="num-pill">{roomNumber(r.roomId)}</span></td>
                    <td>{r.checkInDate}</td>
                    <td>{r.checkOutDate}</td>
                    <td className="fw-semibold">{r.totalAmount} DT</td>
                    <td>
                      <span className={`badge bg-${RESERVATION_STATUS_COLORS[r.status]}`}>
                        {RESERVATION_STATUS_LABELS[r.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default CustomerDetails