import { apiFetch } from './api'
import { getReservations } from './reservationService'
import { RESERVATION_STATUS } from '../utils/reservationConstants'

// Dates MySQL "YYYY-MM-DD HH:MM:SS" -> format ISO lisible par new Date()
const toDate = (value) => String(value).replace(' ', 'T')

const orderFromApi = (reservationId) => (line) => ({
  id: line.id,
  reservationId,
  serviceId: line.service_id,
  quantity: Number(line.quantity),
  unitPrice: Number(line.unit_price),
  orderedAt: toDate(line.ordered_at),
})

export async function getServices() {
  const services = await apiFetch('/services')
  return services.map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    price: Number(s.price),
  }))
}

async function ordersOf(reservationId) {
  const data = await apiFetch(`/services/reservation/${reservationId}`)
  return data.services.map(orderFromApi(Number(reservationId)))
}

// Sans argument : toutes les commandes (l'API n'a qu'une route par séjour)
export async function getServiceOrders(reservationId) {
  if (reservationId !== undefined) return ordersOf(reservationId)

  const reservations = await getReservations()
  const stays = reservations.filter(
    (r) =>
      r.status === RESERVATION_STATUS.CHECKED_IN || r.status === RESERVATION_STATUS.CHECKED_OUT
  )
  const lists = await Promise.all(stays.map((r) => ordersOf(r.id)))
  return lists.flat()
}

export async function getServicesTotal(reservationId) {
  const data = await apiFetch(`/services/reservation/${reservationId}`)
  return Number(data.services_total)
}

export async function createServiceOrder({ reservationId, serviceId, quantity }) {
  const line = await apiFetch('/services/orders', {
    method: 'POST',
    body: {
      reservation_id: reservationId,
      service_id: serviceId,
      quantity: Number(quantity),
    },
  })
  return {
    id: line.id,
    reservationId: line.reservation_id,
    serviceId: line.service_id,
    quantity: line.quantity,
    unitPrice: line.unit_price,
    orderedAt: new Date().toISOString(),
  }
}