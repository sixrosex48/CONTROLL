// Sin la barra final: así la dirección sirve escrita con o sin ella.
export const API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')

export async function fetchConAuth(path, options = {}, onUnauthorized) {
  const headers = new Headers(options.headers)
  const token = sessionStorage.getItem('controll_token')

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers })

  if (response.status === 401) {
    sessionStorage.removeItem('controll_token')
    if (onUnauthorized) {
      onUnauthorized()
    } else {
      window.location.hash = '#/login'
    }
  }

  return response
}
