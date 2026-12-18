import { BrandMark } from '../components/BrandMark'

export function AccountPage({ usuario, onGoToAdmin, onLogout }) {
  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container account-header">
          <BrandMark />
          <div className="account-actions">
            {usuario.rol === 'admin' && (
              <button type="button" className="account-admin-link" onClick={onGoToAdmin}>
                Administración
              </button>
            )}
            <button type="button" className="header-login-btn" onClick={onLogout}>
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="container account-main">
        <h1 className="home-hero-title">
          Hola, <span className="hero-title-accent">{usuario.nombre}</span>
        </h1>
        <p className="home-hero-copy">
          Iniciaste sesión con {usuario.correo}.
        </p>
      </main>
    </div>
  )
}
