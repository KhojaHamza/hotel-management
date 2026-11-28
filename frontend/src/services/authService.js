import { apiFetch, setToken, clearToken, USER_KEY } from './api'

export async function login(email, password) {
  const data = await apiFetch('/auth/login', {
    method: 'POST',
    body: { email: email.trim().toLowerCase(), password },
  })

  // L'API renvoie full_name, le frontend utilise name
  const user = {
    id: data.user.id,
    name: data.user.full_name,
    email: data.user.email,
    role: data.user.role,
  }

  setToken(data.token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
  return user
}

export function logout() {
  clearToken()
  localStorage.removeItem(USER_KEY)
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}