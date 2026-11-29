import { apiFetch } from './api'

// L'API utilise first_name, last_name, created_at ; le frontend utilise le camelCase
// nationalId n'existe pas encore côté base : il n'est pas enregistré
function fromApi(customer) {
  return {
    id: customer.id,
    firstName: customer.first_name,
    lastName: customer.last_name,
    email: customer.email || '',
    phone: customer.phone || '',
    nationalId: customer.national_id || '',
    address: customer.address || '',
    createdAt: customer.created_at,
  }
}

function toApi(data) {
  return {
    first_name: data.firstName,
    last_name: data.lastName,
    email: data.email ? data.email.trim().toLowerCase() : null,
    phone: data.phone || null,
    address: data.address || null,
  }
}

export async function getCustomers() {
  const customers = await apiFetch('/customers')
  return customers.map(fromApi)
}

export async function getCustomerById(id) {
  return fromApi(await apiFetch(`/customers/${id}`))
}

export async function createCustomer(data) {
  return fromApi(await apiFetch('/customers', { method: 'POST', body: toApi(data) }))
}

export async function updateCustomer(id, data) {
  await apiFetch(`/customers/${id}`, { method: 'PUT', body: toApi(data) })
  return getCustomerById(id)
}

export async function deleteCustomer(id) {
  await apiFetch(`/customers/${id}`, { method: 'DELETE' })
}