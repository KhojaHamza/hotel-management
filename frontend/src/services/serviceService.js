import { RESERVATION_STATUS } from '../utils/reservationConstants'
import { SERVICE_CATEGORY } from '../utils/serviceConstants'
import { getReservationById } from './reservationService'

const CATALOG_KEY = 'hotel_services'
const ORDERS_KEY = 'hotel_service_orders'

// Catalogue de départ TEMPORAIRE : remplacé par l'API quand le backend sera branché
const SEED_SERVICES = [
  { id: 1, name: 'Petit-déjeuner', category: SERVICE_CATEGORY.RESTAURANT, price: 25 },
  { id: 2, name: 'Dîner', category: SERVICE_CATEGORY.RESTAURANT, price: 45 },
  { id: 3, name: 'Blanchisserie (lot)', category: SERVICE_CATEGORY.LAUNDRY, price: 20 },
  { id: 4, name: 'Massage 1h', category: SERVICE_CATEGORY.SPA, price: 90 },
  { id: 5, name: 'Plateau en chambre', category: SERVICE_CATEGORY.ROOM_SERVICE, price: 35 },
]

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function readServices() {
  try {
    const raw = localStorage.getItem(CATALOG_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // données corrompues : on repart des données de départ
  }
  localStorage.setItem(CATALOG_KEY, JSON.stringify(SEED_SERVICES))
  return [...SEED_SERVICES]
}

function readOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // données corrompues : on repart de zéro
  }
  return []
}

function writeOrders(orders) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))
}

export async function getServices() {
  await delay(300)
  return readServices()
}

export async function getServiceOrders(reservationId) {
  await delay(300)
  const orders = readOrders()
  if (reservationId === undefined) return orders
  return orders.filter((o) => o.reservationId === Number(reservationId))
}

// Utilisé plus tard par les paiements : total des frais de services d'un séjour
export async function getServicesTotal(reservationId) {
  const orders = await getServiceOrders(reservationId)
  return orders.reduce((sum, o) => sum + o.unitPrice * o.quantity, 0)
}

export async function createServiceOrder({ reservationId, serviceId, quantity }) {
  await delay(300)

  const qty = Number(quantity)
  if (!Number.isInteger(qty) || qty < 1) {
    throw new Error('La quantité doit être un entier supérieur ou égal à 1')
  }

  const reservation = await getReservationById(reservationId)
  if (reservation.status !== RESERVATION_STATUS.CHECKED_IN) {
    throw new Error("Une commande ne peut être rattachée qu'à un séjour en cours")
  }

  const service = readServices().find((s) => s.id === Number(serviceId))
  if (!service) throw new Error('Service introuvable')

  const orders = readOrders()
  const newOrder = {
    id: Math.max(0, ...orders.map((o) => o.id)) + 1,
    reservationId: reservation.id,
    serviceId: service.id,
    quantity: qty,
    unitPrice: service.price,
    orderedAt: new Date().toISOString(),
  }
  writeOrders([...orders, newOrder])
  return newOrder
}