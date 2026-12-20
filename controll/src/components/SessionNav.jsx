export function SessionNav({ active, onGoForum, onGoProfile, onGoMotos, onGoAccount, onGoAdmin, onLogout }) {
  const link = (label, key, callback) => active === key
    ? <span className="account-admin-link is-current" aria-current="page" key={key}>{label}</span>
    : <button className="account-admin-link" type="button" onClick={callback} key={key}>{label}</button>

  return (
    <nav className="account-actions session-nav" aria-label="Navegación de cuenta">
      {link('Foro', 'forum', onGoForum)}
      {link('Mi perfil', 'profile', onGoProfile)}
      {link('Mis motos', 'motos', onGoMotos)}
      {(onGoAdmin || active === 'admin') && link('Administración', 'admin', onGoAdmin)}
      {active !== 'account' && onGoAccount && link('Mi cuenta', 'account', onGoAccount)}
      <button type="button" className="header-login-btn" onClick={onLogout}>Cerrar sesión</button>
    </nav>
  )
}
