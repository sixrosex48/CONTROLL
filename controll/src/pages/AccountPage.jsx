import { BrandMark } from '../components/BrandMark'
import { SessionNav } from '../components/SessionNav'

export function AccountPage({ usuario, onGoToAdmin, onGoToMotos, onGoToForum, onGoToProfile, onLogout }) {
  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container account-header">
          <BrandMark />
          <SessionNav active="account" onGoForum={onGoToForum} onGoProfile={onGoToProfile} onGoMotos={onGoToMotos} onGoAdmin={usuario.rol === 'admin' ? onGoToAdmin : undefined} onLogout={onLogout} />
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
