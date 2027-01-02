import { BrandMark } from '../components/BrandMark'
import { SessionNav } from '../components/SessionNav'
import cascoImg from '../assets/fotos/casco.webp'

export function AccountPage({ usuario, onGoToAdmin, onGoToExpenses, onGoToMotos, onGoToForum, onGoToProfile, onLogout }) {
  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container account-header">
          <BrandMark />
          <SessionNav active="account" onGoForum={onGoToForum} onGoProfile={onGoToProfile} onGoMotos={onGoToMotos} onGoAdmin={usuario.rol === 'admin' ? onGoToAdmin : undefined} onLogout={onLogout} />
        </div>
      </header>

      <main className="container account-main">
        <div className="titulo-pagina">
          <h1 className="section-title">Hola, {usuario.nombre}</h1>
          <p className="section-lead">Iniciaste sesión con {usuario.correo}.</p>
        </div>
        <div className="account-cuerpo">
        <ul className="account-links">
          <li><button type="button" onClick={onGoToExpenses}><strong>Gastos</strong><span>Mira cuánto te cuesta cada kilómetro y actualiza tus precios.</span></button></li>
          <li><button type="button" onClick={onGoToMotos}><strong>Mis motos</strong><span>Sus datos y sus fotos.</span></button></li>
          <li><button type="button" onClick={onGoToForum}><strong>Foro</strong><span>Rodadas, ventas y preguntas de otros motociclistas.</span></button></li>
          <li><button type="button" onClick={() => { window.location.hash = '#/mensajes' }}><strong>Mensajes</strong><span>Tus conversaciones con otras personas.</span></button></li>
          <li><button type="button" onClick={onGoToProfile}><strong>Mi perfil</strong><span>Tu foto, tu descripción y lo que has publicado.</span></button></li>
        </ul>
        <img className="account-foto" src={cascoImg} alt="" />
        </div>
      </main>
    </div>
  )
}
