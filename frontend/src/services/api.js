const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

export const TOKEN_KEY = 'hotel_auth_token'
export const USER_KEY = 'hotel_auth_user'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

// Appel HTTP vers l'API : ajoute le token JWT et renvoie le JSON ou une Error avec le message du serveur
export async function apiFetch(path, { method = 'GET', body } = {}) {
  const token = getToken()
  let response

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Serveur injoignable. Vérifiez que le backend est démarré.')
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    // réponse sans corps
  }

  if (!response.ok) {
    // Token expiré ou invalide : on déconnecte et on revient à la page de connexion
    if (response.status === 401 && token) {
      clearToken()
      localStorage.removeItem(USER_KEY)
      window.location.assign('/login')
    }
    throw new Error((data && data.message) || `Erreur ${response.status}`)
  }

  return data
}