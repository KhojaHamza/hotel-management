import { RESERVATION_STATUS } from '../utils/reservationConstants'
import { PAYMENT_METHOD } from '../utils/paymentConstants'
import { getReservationById } from './reservationService'
import { getServicesTotal } from './serviceService'

const STORAGE_KEY = 'hotel_payments'

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const round = (n) => Math.round(n * 100) / 100

function readPayments() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // données corrompues : on repart de zéro
  }
  return []
}

function writePayments(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

export async function getPayments(reservationId) {
  await delay(300)
  const all = readPayments()
  if (reservationId === undefined) return all
  return all.filter((p) => p.reservationId === Number(reservationId))
}

// Total dû = montant du séjour + services ; solde = total dû - paiements
export async function getBalance(reservationId) {
  const reservation = await getReservationById(reservationId)
  const servicesTotal = await getServicesTotal(reservationId)
  const paid = readPayments()
    .filter((p) => p.reservationId === reservation.id)
    .reduce((sum, p) => sum + p.amount, 0)
  const total = reservation.totalAmount + servicesTotal
  return { total, servicesTotal, paid: round(paid), balance: round(total - paid) }
}

export async function createPayment({ reservationId, amount, method }) {
  await delay(300)

  const value = round(Number(amount))
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error('Le montant doit être supérieur à 0')
  }
  if (!Object.values(PAYMENT_METHOD).includes(method)) {
    throw new Error('Moyen de paiement invalide')
  }

  const reservation = await getReservationById(reservationId)
  if (reservation.status === RESERVATION_STATUS.CANCELLED) {
    throw new Error('Impossible de payer une réservation annulée')
  }

  const { balance } = await getBalance(reservation.id)
  if (value > balance) {
    throw new Error(`Le paiement dépasse le solde restant (${balance} DT)`)
  }

  const payments = readPayments()
  const newPayment = {
    id: Math.max(0, ...payments.map((p) => p.id)) + 1,
    reservationId: reservation.id,
    amount: value,
    method,
    paidAt: new Date().toISOString(),
  }
  writePayments([...payments, newPayment])
  return newPayment
}