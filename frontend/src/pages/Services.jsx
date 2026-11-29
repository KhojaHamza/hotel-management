import { useEffect, useState } from 'react'
import { getServices, getServiceOrders, createServiceOrder } from '../services/serviceService'
import { getReservations } from '../services/reservationService'
import { getCustomers } from '../services/customerService'
import { getRooms } from '../services/roomService'
import { RESERVATION_STATUS } from '../utils/reservationConstants'
import { SERVICE_CATEGORY_LABELS } from '../utils/serviceConstants'
import PageHeader from '../components/PageHeader'

const EMPTY_FORM = { reservationId: '', serviceId: '', quantity: 1 }

function Services() {
  const [services, setServices] = useState([])
  const [orders, setOrders] = useState([])
  const [reservations, setReservations] = useState([])
  const [customers, setCustomers] = useState([])
  const [rooms, setRooms] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let ignore = false
    Promise.all([getServices(), getServiceOrders(), getReservations(), getCustomers(), getRooms()])
      .then(([srv, ord, res, cus, roo]) => {
        if (ignore) return
        setServices(srv)
        setOrders(ord)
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

  const customerName = (id) => {
    const c = customers.find((x) => x.id === id)
    return c ? `${c.firstName} ${c.lastName}` : '-'
  }
  const roomNumber = (id) => {
    const r = rooms.find((x) => x.id === id)
    return r ? r.number : '-'
  }
  const stayLabel = (reservation) =>
    `${customerName(reservation.customerId)} - chambre ${roomNumber(reservation.roomId)}`

  // Valeurs dérivées calculées au rendu
  const stays = reservations.filter((r) => r.status === RESERVATION_STATUS.CHECKED_IN)
  const selectedService = services.find((s) => s.id === Number(form.serviceId))
  const estimate = selectedService ? selectedService.price * (Number(form.quantity) || 0) : 0

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
    setSuccess('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.reservationId || !form.serviceId) {
      setError('Choisissez un séjour et un service')
      return
    }
    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      await createServiceOrder({
        reservationId: Number(form.reservationId),
        serviceId: Number(form.serviceId),
        quantity: Number(form.quantity),
      })
      setOrders(await getServiceOrders())
      setForm(EMPTY_FORM)
      setSuccess('Commande enregistrée et rattachée au séjour')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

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
        title="Services hôteliers"
        subtitle="Commandes rattachées aux séjours en cours et catalogue des services"
      />

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card mb-4">
            <div className="card-header">Nouvelle commande</div>
            <div className="card-body">
              {stays.length === 0 ? (
                <div className="empty-state py-3">
                  Aucun séjour en cours. Faites d'abord un check-in depuis les réservations.
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  <div className="mb-3">
                    <label className="form-label">Séjour en cours</label>
                    <select
                      name="reservationId"
                      className="form-select"
                      value={form.reservationId}
                      onChange={handleChange}
                    >
                      <option value="">-- Choisir un séjour --</option>
                      {stays.map((r) => (
                        <option key={r.id} value={r.id}>
                          {stayLabel(r)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Service</label>
                    <select
                      name="serviceId"
                      className="form-select"
                      value={form.serviceId}
                      onChange={handleChange}
                    >
                      <option value="">-- Choisir un service --</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {SERVICE_CATEGORY_LABELS[s.category]} - {s.name} ({s.price} DT)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Quantité</label>
                    <input
                      type="number"
                      name="quantity"
                      min="1"
                      className="form-control"
                      value={form.quantity}
                      onChange={handleChange}
                    />
                  </div>

                  {selectedService && (
                    <div className="alert alert-info">
                      Total de la commande : <strong>{estimate} DT</strong>
                    </div>
                  )}

                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Enregistrement...' : 'Commander'}
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">Catalogue</div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Catégorie</th>
                    <th>Prix</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((s) => (
                    <tr key={s.id}>
                      <td className="fw-semibold">{s.name}</td>
                      <td>
                        <span className="badge text-bg-secondary">
                          {SERVICE_CATEGORY_LABELS[s.category]}
                        </span>
                      </td>
                      <td>{s.price} DT</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card">
            <div className="card-header">Commandes enregistrées</div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Séjour</th>
                    <th>Service</th>
                    <th>Qté</th>
                    <th>Total</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan="5">
                        <div className="empty-state">Aucune commande</div>
                      </td>
                    </tr>
                  )}
                  {orders.map((o) => {
                    const reservation = reservations.find((r) => r.id === o.reservationId)
                    const service = services.find((s) => s.id === o.serviceId)
                    return (
                      <tr key={o.id}>
                        <td>{reservation ? stayLabel(reservation) : '-'}</td>
                        <td>{service ? service.name : '-'}</td>
                        <td>{o.quantity}</td>
                        <td className="fw-semibold">{o.unitPrice * o.quantity} DT</td>
                        <td>{new Date(o.orderedAt).toLocaleString('fr-FR')}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Services