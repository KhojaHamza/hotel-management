import { apiFetch } from './api'

// L'API utilise price_per_night, le frontend utilise pricePerNight
function fromApi(room) {
  return {
    id: room.id,
    number: room.number,
    type: room.type,
    capacity: Number(room.capacity),
    pricePerNight: Number(room.price_per_night),
    status: room.status,
  }
}

function toApi(data) {
  const body = {}
  if (data.number !== undefined) body.number = data.number
  if (data.type !== undefined) body.type = data.type
  if (data.capacity !== undefined) body.capacity = Number(data.capacity)
  if (data.pricePerNight !== undefined) body.price_per_night = Number(data.pricePerNight)
  if (data.status !== undefined) body.status = data.status
  return body
}

export async function getRooms() {
  const rooms = await apiFetch('/rooms')
  return rooms.map(fromApi)
}

export async function getRoomById(id) {
  return fromApi(await apiFetch(`/rooms/${id}`))
}

export async function createRoom(data) {
  return fromApi(await apiFetch('/rooms', { method: 'POST', body: toApi(data) }))
}

export async function updateRoom(id, data) {
  await apiFetch(`/rooms/${id}`, { method: 'PUT', body: toApi(data) })
  return getRoomById(id)
}

export async function deleteRoom(id) {
  await apiFetch(`/rooms/${id}`, { method: 'DELETE' })
}

export async function getAvailableRoomsForPeriod(checkInDate, checkOutDate) {
  const rooms = await apiFetch(
    `/rooms/available?check_in=${checkInDate}&check_out=${checkOutDate}`
  )
  return rooms.map(fromApi)
}