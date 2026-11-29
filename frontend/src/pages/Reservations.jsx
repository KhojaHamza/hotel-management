import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getReservations,
  cancelReservation,
  checkIn,
  checkOut,
  finishRoomCleaning,
} from '../services/reservationService'
import { getCustomers } from '../services/customerService'
import { getRooms } from '../services/roomService'
import { ROOM_STATUS } from '../utils/roomConstants'
import {
  RESERVATION_STATUS,
  RESERVATION_STATUS_LABELS,
  RESERVATION_STATUS_COLORS,
} from '../utils/reservationConstants'
import PageHeader from '../components/PageHeader'
import { PlusIcon } from '../components/Icons'

function Reservations() {
  const [reservations, setReservations] = useState([])
  const [customers, setCustomers] = useState([])
  const [rooms, setRooms] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    Promise.all([getReservations(), getCustomers(), getRooms()])
      .then(([res, cus, roo]) => {
        if (ignore) return
        setReservations(res)
        setCustomers(cus)
        setRooms(roo)
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [])

  async function refresh() {
    const [res, roo] = await Promise.all([getReservations(), getRooms()])
    setReservations(res)
    setRooms(roo)
  }

  async function runAction(action) {
    setError('')
    try {
      await action()
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  function handleCancel(id) {
    if (!window.confirm('Annuler cette réservation ?')) return
    runAction(() => cancelReservation(id))
  }

  const customerName = (id) => {
    const c = customers.find((x) => x.id === id)
    return c ? `${c.firstName} ${c.lastName}` : '-'
  }
  const roomNumber = (id) => {
    const r = rooms.find((x) => x.id === id)
    return r ? r.number : '-'
  }

  const filtered = statusFilter
    ? reservations.filter((r) => r.status === statusFilter)
    : reservations
  const cleaningRooms = rooms.filter((r) => r.status === ROOM_STATUS.CLEANING)

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border" />
      </div>
    )
  }

  return (
    <div className="container-fluid">
      <PageHeader
        title="Réservations"
        subtitle={`${filtered.length} réservation(s) affichée(s) sur ${reservations.length}`}
        action={
          <Link to="/reservations/new" className="btn btn-primary btn-add">
            <PlusIcon size={18} /> Nouvelle réservation
          </Link>
        }
      />

      {error && <div className="alert alert-danger">{error}</div>}

      {cleaningRooms.length > 0 && (
        <div className="alert alert-warning">
          <div className="fw-semibold mb-2">Chambres en nettoyage</div>
          <div className="d-flex flex-wrap gap-2">
            {cleaningRooms.map((room) => (
              <button
                key={room.id}
                className="btn btn-sm btn-outline-dark"
                onClick={() => runAction(() => finishRoomCleaning(room.id))}
              >
                Chambre {room.number} : nettoyage terminé
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="toolbar">
        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Tous les statuts</option>
          {Object.values(RESERVATION_STATUS).map((s) => (
            <option key={s} value={s}>
              {RESERVATION_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>#</th>
                <th>Client</th>
                <th>Chambre</th>
                <th>Arrivée</th>
                <th>Départ</th>
                <th>Montant</th>
                <th>Statut</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="8">
                    <div className="empty-state">Aucune réservation</div>
                  </td>
                </tr>
              )}
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="text-muted">{r.id}</td>
                  <td>
                    <div className="cell-person">
                      <span className="avatar-sm">
                        {customerName(r.customerId).charAt(0).toUpperCase()}
                      </span>
                      <span className="fw-semibold">{customerName(r.customerId)}</span>
                    </div>
                  </td>
                  <td><span className="num-pill">{roomNumber(r.roomId)}</span></td>
                  <td>{r.checkInDate}</td>
                  <td>{r.checkOutDate}</td>
                  <td className="fw-semibold">{r.totalAmount} DT</td>
                  <td>
                    <span className={`badge bg-${RESERVATION_STATUS_COLORS[r.status]}`}>
                      {RESERVATION_STATUS_LABELS[r.status]}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      {r.status === RESERVATION_STATUS.CONFIRMED && (
                        <>
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => runAction(() => checkIn(r.id))}
                          >
                            Check-in
                          </button>
                          <Link
                            to={`/reservations/${r.id}/edit`}
                            className="btn btn-sm btn-outline-primary"
                          >
                            Modifier
                          </Link>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleCancel(r.id)}
                          >
                            Annuler
                          </button>
                        </>
                      )}
                      {r.status === RESERVATION_STATUS.CHECKED_IN && (
                        <button
                          className="btn btn-sm btn-warning"
                          onClick={() => runAction(() => checkOut(r.id))}
                        >
                          Check-out
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default Reservations