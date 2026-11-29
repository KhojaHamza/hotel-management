import { useEffect, useState } from 'react'
import { getReservations } from '../services/reservationService'
import { getCustomers } from '../services/customerService'
import { getRooms } from '../services/roomService'
import { getServices, getServiceOrders } from '../services/serviceService'
import { getPayments, createPayment } from '../services/paymentService'
import { RESERVATION_STATUS, RESERVATION_STATUS_LABELS } from '../utils/reservationConstants'
import { PAYMENT_METHOD, PAYMENT_METHOD_LABELS } from '../utils/paymentConstants'
import { generateInvoice } from '../utils/invoice'
import PageHeader from '../components/PageHeader'

const EMPTY_FORM = { amount: '', method: PAYMENT_METHOD.CASH }

function Payments() {
  const [reservations, setReservations] = useState([])
  const [customers, setCustomers] = useState([])
  const [rooms, setRooms] = useState([])
  const [services, setServices] = useState([])
  const [orders, setOrders] = useState([])
  const [payments, setPayments] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let ignore = false
    Promise.all([
      getReservations(),
      getCustomers(),
      getRooms(),
      getServices(),
      getServiceOrders(),
      getPayments(),
    ])
      .then(([res, cus, roo, srv, ord, pay]) => {
        if (ignore) return
        setReservations(res)
        setCustomers(cus)
        setRooms(roo)
        setServices(srv)
        setOrders(ord)
        setPayments(pay)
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

  const customerOf = (id) => customers.find((c) => c.id === id)
  const roomOf = (id) => rooms.find((r) => r.id === id)
  const reservationLabel = (r) => {
    const c = customerOf(r.customerId)
    const room = roomOf(r.roomId)
    return `#${r.id} - ${c ? `${c.firstName} ${c.lastName}` : '-'} - chambre ${room ? room.number : '-'} (${RESERVATION_STATUS_LABELS[r.status]})`
  }

  // Valeurs dérivées calculées au rendu
  const payable = reservations.filter((r) => r.status !== RESERVATION_STATUS.CANCELLED)
  const selected = reservations.find((r) => r.id === Number(selectedId))
  const stayOrders = selected ? orders.filter((o) => o.reservationId === selected.id) : []
  const stayPayments = selected ? payments.filter((p) => p.reservationId === selected.id) : []
  const servicesTotal = stayOrders.reduce((sum, o) => sum + o.unitPrice * o.quantity, 0)
  const paid = stayPayments.reduce((sum, p) => sum + p.amount, 0)
  const total = selected ? selected.totalAmount + servicesTotal : 0
  const balance = Math.round((total - paid) * 100) / 100

  function handleSelect(e) {
    setSelectedId(e.target.value)
    setForm(EMPTY_FORM)
    setError('')
    setSuccess('')
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
    setSuccess('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!selected) {
      setError('Choisissez une réservation')
      return
    }
    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      await createPayment({
        reservationId: selected.id,
        amount: form.amount,
        method: form.method,
      })
      setPayments(await getPayments())
      setForm(EMPTY_FORM)
      setSuccess('Paiement enregistré')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  function handleInvoice() {
    generateInvoice({
      reservation: selected,
      customer: customerOf(selected.customerId),
      room: roomOf(selected.roomId),
      orders: stayOrders,
      services,
      payments: stayPayments,
      totals: { total, paid, balance },
    })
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
        title="Paiements et facturation"
        subtitle="Encaissez les paiements d'un séjour et générez la facture PDF"
      />

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card">
            <div className="card-header">Nouveau paiement</div>
            <div className="card-body">
              <div className="mb-3">
                <label className="form-label">Réservation</label>
                <select className="form-select" value={selectedId} onChange={handleSelect}>
                  <option value="">-- Choisir une réservation --</option>
                  {payable.map((r) => (
                    <option key={r.id} value={r.id}>
                      {reservationLabel(r)}
                    </option>
                  ))}
                </select>
              </div>

              {selected && (
                <>
                  <div className="sum-list mb-3">
                    <div className="sum-row">
                      <span>Hébergement</span>
                      <span>{selected.totalAmount} DT</span>
                    </div>
                    <div className="sum-row">
                      <span>Services</span>
                      <span>{servicesTotal} DT</span>
                    </div>
                    <div className="sum-row sum-total">
                      <span>Total dû</span>
                      <span>{total} DT</span>
                    </div>
                    <div className="sum-row">
                      <span>Déjà payé</span>
                      <span>{paid} DT</span>
                    </div>
                    <div className={`sum-balance ${balance > 0 ? 'due' : 'ok'}`}>
                      <span>Solde restant</span>
                      <strong>{balance} DT</strong>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} noValidate>
                    <div className="mb-3">
                      <label className="form-label">Montant (DT)</label>
                      <div className="input-group">
                        <input
                          type="number"
                          name="amount"
                          min="0"
                          step="0.01"
                          className="form-control"
                          value={form.amount}
                          onChange={handleChange}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => setForm({ ...form, amount: String(balance) })}
                        >
                          Solde complet
                        </button>
                      </div>
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Moyen de paiement</label>
                      <select
                        name="method"
                        className="form-select"
                        value={form.method}
                        onChange={handleChange}
                      >
                        {Object.values(PAYMENT_METHOD).map((m) => (
                          <option key={m} value={m}>
                            {PAYMENT_METHOD_LABELS[m]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="d-flex flex-wrap gap-2">
                      <button type="submit" className="btn btn-primary" disabled={submitting}>
                        {submitting ? 'Enregistrement...' : 'Enregistrer le paiement'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-dark"
                        onClick={handleInvoice}
                      >
                        Facture PDF
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card">
            <div className="card-header">Paiements de la réservation</div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Montant</th>
                    <th>Moyen</th>
                  </tr>
                </thead>
                <tbody>
                  {stayPayments.length === 0 && (
                    <tr>
                      <td colSpan="3">
                        <div className="empty-state">
                          {selected ? 'Aucun paiement' : 'Choisissez une réservation'}
                        </div>
                      </td>
                    </tr>
                  )}
                  {stayPayments.map((p) => (
                    <tr key={p.id}>
                      <td>{new Date(p.paidAt).toLocaleString('fr-FR')}</td>
                      <td className="fw-semibold">{p.amount} DT</td>
                      <td>
                        <span className="badge text-bg-primary">
                          {PAYMENT_METHOD_LABELS[p.method]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Payments