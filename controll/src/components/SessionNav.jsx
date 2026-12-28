import { useEffect, useState } from 'react'
import { fetchConAuth } from '../api/fetchConAuth'

export function SessionNav({ active, onGoForum, onGoProfile, onGoMotos, onGoAccount, onGoAdmin, onLogout }) {
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    let live = true
    const update = async () => {
      try {
        const response = await fetchConAuth('/mensajes-no-leidos')
        if (response.ok) {
          const data = await response.json()
          if (live) setUnread(Number(data.total ?? data.no_leidos ?? data.count ?? 0))
        }
      } catch { /* La navegación permanece disponible sin conexión. */ }
    }
    update()
    const timer = window.setInterval(update, 10000)
    return () => { live = false; window.clearInterval(timer) }
  }, [])
  const link = (label, key, callback) => active === key
    ? <span className="account-admin-link is-current" aria-current="page" key={key}>{label}</span>
    : <button className="account-admin-link" type="button" onClick={callback} key={key}>{label}</button>

  return (
    <nav className="account-actions session-nav" aria-label="Navegación de cuenta">
      {link('Inicio', 'account', onGoAccount)}
      {link('Gastos', 'expenses', () => window.location.assign('#/gastos'))}
      {link('Mis motos', 'motos', onGoMotos)}
      {link('Foro', 'forum', onGoForum)}
      {active === 'messages' ? <span className="account-admin-link is-current" aria-current="page">Mensajes{unread > 0 && <span className="message-nav-count">{unread}</span>}</span> : <button className="account-admin-link" type="button" onClick={() => { window.location.hash = '#/mensajes' }}>Mensajes{unread > 0 && <span className="message-nav-count">{unread}</span>}</button>}
      {link('Mi perfil', 'profile', onGoProfile)}
      {onGoAdmin && link('Administración', 'admin', onGoAdmin)}
      <button type="button" className="header-login-btn" onClick={onLogout}>Cerrar sesión</button>
    </nav>
  )
}
