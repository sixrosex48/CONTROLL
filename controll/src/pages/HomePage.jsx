import { useRef } from 'react'
import { BrandMark } from '../components/BrandMark'
import { Calculadora } from '../components/Calculadora'
import { CostoPorKm } from '../components/CostoPorKm'
import { MensajeCifrado } from '../components/MensajeCifrado'
import { Neblina } from '../components/Neblina'
import { EJEMPLO, TOTAL, numero, pesos } from '../ejemploCosto'
import llantasImg from '../assets/llantas.webp'
import './HomePage.css'

const PASOS = [
  {
    titulo: 'Agrega tu moto',
    texto: 'Cuántos kilómetros haces al día, cuánto rinde el galón y a cómo lo pagas.',
  },
  {
    titulo: 'Anota lo que le cambias',
    texto: 'El precio de cada repuesto y cada cuántos kilómetros toca cambiarlo. También el SOAT y la tecnomecánica.',
  },
  {
    titulo: 'Lee tu informe',
    texto: 'Lo que te cuesta un kilómetro, un día, un mes y un año de moto.',
  },
]

const TEMAS = [
  { nombre: 'Moto', texto: 'Fallas, repuestos y arreglos.' },
  { nombre: 'Rodada', texto: 'Punto de salida, hora y ruta.' },
  { nombre: 'Venta', texto: 'Lo que ya no usas.' },
  { nombre: 'General', texto: 'Todo lo demás.' },
]

function goTo(event, id) {
  event.preventDefault()
  document.getElementById(id)?.scrollIntoView({ block: 'start' })
}

export function HomePage({ onGoToLogin, onGoToRegister }) {
  const trackRef = useRef(null)
  const copyRef = useRef(null)

  return (
    <div className="landing">
      <header className="landing-header">
        <div className="container">
          <BrandMark />
          <nav className="landing-nav" aria-label="Secciones">
            <a href="#cuenta" onClick={(event) => goTo(event, 'cuenta')}>Cómo se calcula</a>
            <a href="#foro" onClick={(event) => goTo(event, 'foro')}>El foro</a>
            <a href="#datos" onClick={(event) => goTo(event, 'datos')}>Tus datos</a>
          </nav>
          <button type="button" className="secondary-btn" onClick={onGoToLogin}>Iniciar sesión</button>
        </div>
      </header>

      <section className="hero-track" ref={trackRef} aria-labelledby="hero-heading">
        <div className="hero-pin">
          <div className="sky sky--corner" aria-hidden="true" />
          <div className="sky sky--floor" aria-hidden="true" />
          <Neblina className="neblina--hero" />
          <div className="container landing-hero">
            <div className="landing-copy" ref={copyRef}>
              <h1 id="hero-heading">
                <span>Tu moto cuesta</span> <span>más que</span> <span>la gasolina.</span>
              </h1>
              <p>
                Aceite, llantas, frenos, SOAT. Controll lo suma todo y te dice
                cuánto te sale de verdad cada kilómetro.
              </p>
              <div className="landing-actions">
                <button type="button" className="primary-cta" onClick={onGoToRegister}>Crear cuenta</button>
                <a className="text-link" href="#cuenta" onClick={(event) => goTo(event, 'cuenta')}>Ver cómo se calcula</a>
              </div>
            </div>
            <CostoPorKm trackRef={trackRef} copyRef={copyRef} />
          </div>
        </div>
      </section>

      <main>
        <section id="cuenta" className="container landing-section landing-math" aria-labelledby="math-heading">
          <div>
            <h2 id="math-heading">Precio, dividido por lo que dura.</h2>
            <ol className="landing-steps">
              {PASOS.map((paso) => (
                <li key={paso.titulo}>
                  <h3>{paso.titulo}</h3>
                  <p>{paso.texto}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="ledger-wrap">
            <table className="ledger">
              <caption>Ejemplo con una moto de 125 cc que hace 80 km al día, 6 días a la semana.</caption>
              <thead>
                <tr><th scope="col">Gasto</th><th scope="col">Precio</th><th scope="col">Dura</th><th scope="col">Por km</th></tr>
              </thead>
              <tbody>
                {EJEMPLO.map((item) => (
                  <tr key={item.nombre}>
                    <th scope="row">{item.nombre}</th>
                    <td>{pesos(item.precio)}</td>
                    <td>{numero(item.km)} km</td>
                    <td>{pesos(item.porKm)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><th scope="row" colSpan="3">Cada kilómetro</th><td>{pesos(TOTAL)}</td></tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section className="landing-calc" aria-labelledby="calc-heading">
          <div className="container">
            <h2 id="calc-heading">Ponle los kilómetros de tu día.</h2>
            <Calculadora />
          </div>
        </section>

        <section id="foro" className="landing-forum" aria-labelledby="forum-heading">
          <img src={llantasImg} alt="" loading="lazy" />
          <Neblina className="neblina--foro" />
          <div className="container">
            <div className="landing-forum-copy">
              <h2 id="forum-heading">Pregúntale a quien ya le pasó.</h2>
              <p>
                Cada publicación va en su tema. Y si prefieres hablarlo aparte,
                le escribes un mensaje directo a la persona.
              </p>
              <dl className="temas">
                {TEMAS.map((tema) => (
                  <div key={tema.nombre}><dt>{tema.nombre}</dt><dd>{tema.texto}</dd></div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section id="datos" className="container landing-section landing-data" aria-labelledby="data-heading">
          <div>
            <h2 id="data-heading">Tus cuentas son tuyas.</h2>
            <ul className="datos">
              <li>Tus motos y tus gastos solo los ves tú.</li>
              <li>Tu contraseña no se guarda: se guarda un hash que no se puede leer.</li>
              <li>El texto de los mensajes y las publicaciones se guarda cifrado.</li>
            </ul>
          </div>
          <MensajeCifrado />
        </section>

        <section className="landing-close" aria-labelledby="close-heading">
          <div className="sky sky--close" aria-hidden="true" />
          <div className="container">
            <h2 id="close-heading">¿Cuánto te cuesta la tuya?</h2>
            <div className="landing-actions">
              <button type="button" className="primary-cta" onClick={onGoToRegister}>Crear cuenta</button>
              <button type="button" className="text-link" onClick={onGoToLogin}>Ya tengo cuenta</button>
            </div>
          </div>
        </section>
      </main>

      <footer className="container landing-footer">
        <BrandMark />
        <p>Hecho para quienes viven en la moto.</p>
      </footer>
    </div>
  )
}
