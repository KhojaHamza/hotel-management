import { apiFetch } from './api'
import { ROOM_STATUS } from '../utils/roomConstants'
import { getRoomById, updateRoom, getAvailableRoomsForPeriod } from './roomService'

// L'API renvoie des champs en snake_case et des dates parfois en ISO : on garde YYYY-MM-DD
const dateOnly = (value) => String(value).slice(0, 10)

function fromApi(r) {
  return {
    id: r.id,
    customerId: r.customer_id,
    roomId: r.room_id,
    checkInDate: dateOnly(r.check_in_date),
    checkOutDate: dateOnly(r.check_out_date),
    status: r.status,
    totalAmount: Number(r.total_amount),
  }
}

// Nombre de nuits entre deux dates 'YYYY-MM-DD'
export function calculateNights(checkInDate, checkOutDate) {
  const [y1, m1, d1] = checkInDate.split('-').map(Number)
  const [y2, m2, d2] = checkOutDate.split('-').map(Number)
  const ms = Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)
  return Math.round(ms / 86400000)
}

export function calculateTotal(pricePerNight, checkInDate, checkOutDate) {
  return pricePerNight * calculateNights(checkInDate, checkOutDate)
}

export async function getReservations() {
  const reservations = await apiFetch('/reservations')
  return reservations.map(fromApi)
}

export async function getReservationById(id) {
  return fromApi(await apiFetch(`/reservations/${id}`))
}

// Chambres libres sur la période (le contrôle anti-chevauchement est fait par le serveur)
export async function getAvailableRooms(checkInDate, checkOutDate) {
  return getAvailableRoomsForPeriod(checkInDate, checkOutDate)
}

export async function createReservation(data) {
  const created = await apiFetch('/reservations', {
    method: 'POST',
    body: {
      customer_id: data.customerId,
      room_id: data.roomId,
      check_in_date: data.checkInDate,
      check_out_date: data.checkOutDate,
    },
  })
  return fromApi(created)
}

// TODO : l'API n'a pas encore PUT /api/reservations/:id
export async function updateReservation() {
  throw new Error("La modification d'une réservation n'est pas encore disponible côté API")
}

export async function cancelReservation(id) {
  await apiFetch(`/reservations/${id}/cancel`, { method: 'PATCH' })
  return getReservationById(id)
}

// Le serveur passe la chambre en "Occupée"
export async function checkIn(id) {
  await apiFetch(`/reservations/${id}/checkin`, { method: 'PATCH' })
  return getReservationById(id)
}

// Le serveur passe la chambre en "Nettoyage"
export async function checkOut(id) {
  await apiFetch(`/reservations/${id}/checkout`, { method: 'PATCH' })
  return getReservationById(id)
}

export async function finishRoomCleaning(roomId) {
  const room = await getRoomById(roomId)
  if (room.status !== ROOM_STATUS.CLEANING) {
    throw new Error("Cette chambre n'est pas en cours de nettoyage")
  }
  return updateRoom(room.id, { status: ROOM_STATUS.AVAILABLE })
}