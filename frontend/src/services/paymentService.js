import { apiFetch } from './api'

// Dates MySQL "YYYY-MM-DD HH:MM:SS" -> format ISO lisible par new Date()
const toDate = (value) => String(value).replace(' ', 'T')

function fromApi(p) {
  return {
    id: p.id,
    reservationId: p.reservation_id,
    amount: Number(p.amount),
    method: p.method,
    paidAt: toDate(p.paid_at),
  }
}

export async function getPayments(reservationId) {
  const query = reservationId !== undefined ? `?reservation_id=${reservationId}` : ''
  const payments = await apiFetch(`/payments${query}`)
  return payments.map(fromApi)
}

// Solde calculé par le serveur (hébergement + services - paiements)
export async function getBalance(reservationId) {
  const invoice = await apiFetch(`/payments/invoice/${reservationId}`)
  return {
    total: invoice.total,
    servicesTotal: invoice.services_total,
    paid: invoice.paid,
    balance: invoice.balance_due,
  }
}

export async function createPayment({ reservationId, amount, method }) {
  const payment = await apiFetch('/payments', {
    method: 'POST',
    body: { reservation_id: reservationId, amount: Number(amount), method },
  })
  return {
    id: payment.id,
    reservationId: payment.reservation_id,
    amount: payment.amount,
    method: payment.method,
    balance: payment.balance_due,
  }
}