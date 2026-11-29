import { apiFetch } from './api'

// L'API utilise full_name / created_at, le frontend utilise fullName / createdAt
function fromApi(user) {
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
    createdAt: user.created_at,
  }
}

function toApi(data) {
  const body = {}
  if (data.fullName !== undefined) body.full_name = data.fullName
  if (data.email !== undefined) body.email = data.email
  if (data.role !== undefined) body.role = data.role
  // Le mot de passe n'est envoyé que s'il est renseigné
  if (data.password) body.password = data.password
  return body
}

export async function getUsers() {
  const users = await apiFetch('/users')
  return users.map(fromApi)
}

export async function createUser(data) {
  return fromApi(await apiFetch('/users', { method: 'POST', body: toApi(data) }))
}

export async function updateUser(id, data) {
  return fromApi(await apiFetch(`/users/${id}`, { method: 'PUT', body: toApi(data) }))
}

export async function deleteUser(id) {
  await apiFetch(`/users/${id}`, { method: 'DELETE' })
}