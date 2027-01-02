import { BrandMark } from '../components/BrandMark'
import { Calculadora } from '../components/Calculadora'
import { MensajeCifrado } from '../components/MensajeCifrado'
import { PanelGastos } from '../components/PanelGastos'
import { EJEMPLO, numero, pesos } from '../ejemploCosto'
import cadenaImg from '../assets/fotos/cadena.webp'
import cascoImg from '../assets/fotos/casco.webp'
import carreraImg from '../assets/fotos/carrera.webp'
import frenoImg from '../assets/fotos/freno.webp'
import llantaImg from '../assets/fotos/llanta.webp'
import motocrossImg from '../assets/fotos/motocross.webp'
import motorImg from '../assets/fotos/motor.webp'
import nocheImg from '../assets/fotos/noche.webp'
import repartoImg from '../assets/fotos/reparto.webp'
import velocidadImg from '../assets/fotos/velocidad.webp'
import ventaImg from '../assets/fotos/venta.webp'
import './HomePage.css'

const PIEZAS = [
  { nombre: 'Llanta trasera', img: llantaImg },
  { nombre: 'Pastillas de freno', img: frenoImg },
  { nombre: 'Aceite', img: motorImg },
  { nombre: 'Kit de arrastre', img: cadenaImg },
].map((pieza) => ({ ...pieza, ...EJEMPLO.find((item) => item.nombre === pieza.nombre) }))

const PASOS = [
  { titulo: 'Agrega tu moto', texto: 'Cuántos kilómetros haces al día, cuánto rinde el galón y a cómo lo pagas.' },
  { titulo: 'Anota lo que le cambias', texto: 'El precio de cada repuesto y cada cuántos kilómetros toca cambiarlo.' },
  { titulo: 'Suma los papeles', texto: 'El SOAT y la tecnomecánica, con la fecha en que se vencen.' },
  { titulo: 'Lee tu informe', texto: 'Lo que te cuesta un kilómetro, un día, un mes y un año de moto.' },
]

const TEMAS = [
  { nombre: 'Moto', texto: 'Fallas, repuestos y arreglos.', img: nocheImg },
  { nombre: 'Rodada', texto: 'Punto de salida, hora y ruta.', img: carreraImg },
  { nombre: 'Venta', texto: 'Lo que ya no usas.', img: ventaImg },
  { nombre: 'General', texto: 'Todo lo demás.', img: repartoImg },
]

const DATOS = [
  'Tus motos y tus gastos solo los ves tú.',
  'Tu contraseña no se guarda: se guarda un hash que no se puede leer.',
  'El texto de los mensajes y las publicaciones se guarda cifrado.',
]

const PREGUNTAS = [
  { pregunta: '¿Cómo sale el costo por kilómetro?', respuesta: 'Se divide el precio de cada cosa por los kilómetros que dura y se suma todo. La gasolina se calcula con lo que rinde un galón en tu moto.' },
  { pregunta: '¿Qué gastos puedo anotar?', respuesta: 'Los repuestos que cambias rodando, como aceite, llantas o pastillas, y los pagos de una vez al año, como el SOAT y la tecnomecánica.' },
  { pregunta: '¿Y si no sé cuánto dura un repuesto?', respuesta: 'Pon un estimado. Cuando lo cambies de verdad, corriges el dato y la cuenta se actualiza.' },
  { pregunta: '¿Puedo tener más de una moto?', respuesta: 'Sí, hasta cinco. Cada una lleva su propia cuenta y su foto.' },
  { pregunta: '¿Quién ve lo que anoto?', respuesta: 'Solo tú. En el foro se ve tu perfil y lo que publiques, no tus motos ni tus gastos.' },
]

const FOTOS = [
  ['sippakorn', 'jj01o0roOEY'], ['rowanfreeman', 'clYlmCaQbzY'], ['adhitya_2505', 'Y39OIa_ILT8'],
  ['gabrielsanchez', 'jqlXLIj3aS8'], ['nick_vandervegt', '4ldc6lB9oBw'], ['ronnzymoto', '0raP_TffG04'],
  ['karan_suthar_', '_ssyufaEVQc'], ['arstyy', '88p3FaJp9gY'], ['heyndraa13', 'HfVg8WeUVS0'],
  ['snow_mvn', 'IVmBPN_QxE'], ['staschann', null], ['samuelcarter', '_SSfiKypuYQ'],
]

const SECCIONES = [
  { id: 'cuenta', nombre: 'La cuenta' },
  { id: 'tu-dia', nombre: 'Tu día' },
  { id: 'foro', nombre: 'El foro' },
  { id: 'preguntas', nombre: 'Preguntas' },
]

function goTo(event, id) {
  event.preventDefault()
  document.getElementById(id)?.scrollIntoView({ block: 'start' })
}

const enlaces = () => SECCIONES.map(({ id, nombre }) => (
  <a key={id} href={`#${id}`} onClick={(event) => goTo(event, id)}>{nombre}</a>
))

export function HomePage({ onGoToLogin, onGoToRegister }) {
  return (
    <div className="landing">
      <header className="barra landing-header">
        <BrandMark />
        <nav className="barra-nav" aria-label="Secciones">{enlaces()}</nav>
        <button type="button" className="submit-btn con-punto" onClick={onGoToLogin}>Iniciar sesión</button>
      </header>

      <main>
        <section className="portada" aria-labelledby="hero-heading">
          <div className="portada-fotos" aria-hidden="true">
            <img src={motocrossImg} alt="" fetchPriority="high" />
            <img src={repartoImg} alt="" />
            <img src={velocidadImg} alt="" />
          </div>
          <h1 id="hero-heading">Tu moto cuesta más que la gasolina.</h1>
          <div className="portada-pie">
            <p>Controll suma el aceite, las llantas, los frenos y el SOAT, y te dice cuánto te sale de verdad cada kilómetro.</p>
            <div className="acciones">
              <button type="button" className="primary-cta con-punto" onClick={onGoToRegister}>Crear cuenta</button>
              <a className="secondary-btn portada-ver" href="#cuenta" onClick={(event) => goTo(event, 'cuenta')}>Ver un ejemplo</a>
            </div>
          </div>
        </section>

        <section className="bloque papel intro" aria-labelledby="intro-heading">
          <h2 id="intro-heading" className="sube">Lo que no ves también lo pagas.</h2>
          <div className="intro-texto sube">
            <p>Todos saben cuánto le echan de gasolina a la moto. Casi nadie suma lo demás.</p>
            <p>Una llanta dura meses y el SOAT se paga una vez al año. Por eso parecen gastos sueltos, hasta que los divides por kilómetro.</p>
          </div>
          <ul className="intro-gastos">
            {['Aceite', 'Llantas', 'Frenos', 'Arrastre', 'SOAT'].map((nombre) => <li key={nombre}>{nombre}</li>)}
          </ul>
        </section>

        <section id="cuenta" className="bloque papel cuenta" aria-labelledby="math-heading">
          <div className="bloque-titulo">
            <h2 id="math-heading">El precio, dividido por lo que dura.</h2>
            <p>Escoge un gasto, quítalo de la cuenta y mira cómo cambia el kilómetro.</p>
          </div>
          <PanelGastos />
          <ul className="piezas">
            {PIEZAS.map((pieza) => (
              <li key={pieza.nombre} className="sube">
                <img src={pieza.img} alt="" loading="lazy" />
                <div>
                  <p>{pesos(pieza.precio)}, dura {numero(pieza.km)} km</p>
                  <h3>{pieza.nombre}</h3>
                </div>
                <strong>{pesos(pieza.porKm)}<span> por km</span></strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="bloque papel lema" aria-labelledby="steps-heading">
          <h2 id="steps-heading">La gasolina se siente. Lo demás se acumula.</h2>
          <ol className="pasos">
            {PASOS.map((paso) => (
              <li key={paso.titulo} className="sube">
                <h3>{paso.titulo}</h3>
                <p>{paso.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="tu-dia" className="bloque dia" aria-labelledby="calc-heading">
          <div className="dia-titulo">
            <h2 id="calc-heading">Ponle los kilómetros de tu día.</h2>
            <p>Mueve la carretera y mira cuánto se te va en moto antes de llegar a la casa.</p>
          </div>
          <div className="dia-foto"><img src={cascoImg} alt="Motociclista de perfil con casco negro y visera naranja" loading="lazy" /></div>
          <Calculadora />
        </section>

        <section id="foro" className="bloque naranja" aria-labelledby="forum-heading">
          <div className="bloque-titulo">
            <h2 id="forum-heading">Pregúntale a quien ya le pasó.</h2>
            <p>Cada publicación va en su tema. Y si prefieres hablarlo aparte, le escribes un mensaje directo a la persona.</p>
          </div>
          <ul className="temas">
            {TEMAS.map((tema) => (
              <li key={tema.nombre} className="sube">
                <img src={tema.img} alt="" loading="lazy" />
                <h3>{tema.nombre}</h3>
                <p>{tema.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bloque datos" aria-labelledby="data-heading">
          <h2 id="data-heading">Tus cuentas son tuyas.</h2>
          <ul className="datos-lista">
            {DATOS.map((dato) => <li key={dato} className="sube">{dato}</li>)}
          </ul>
          <MensajeCifrado />
        </section>

        <section id="preguntas" className="bloque papel preguntas" aria-labelledby="faq-heading">
          <div>
            <h2 id="faq-heading">Preguntas, con respuesta.</h2>
            <p>Lo que conviene saber antes de empezar.</p>
          </div>
          <div>
            {PREGUNTAS.map(({ pregunta, respuesta }) => (
              <details key={pregunta} name="preguntas">
                <summary>{pregunta}</summary>
                <p>{respuesta}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bloque naranja cierre" aria-labelledby="close-heading">
          <h2 id="close-heading">¿Cuánto te cuesta la tuya?</h2>
          <div>
            <p>Agrega tu moto y mira el primer resultado con la gasolina. Lo demás lo sumas cuando lo tengas a mano.</p>
            <div className="acciones">
              <button type="button" className="primary-cta con-punto" onClick={onGoToRegister}>Crear cuenta</button>
              <button type="button" className="text-link" onClick={onGoToLogin}>Ya tengo cuenta</button>
            </div>
          </div>
        </section>
      </main>

      <footer className="pie">
        <div className="pie-columnas">
          <p className="pie-frase">Hecho para quienes viven en la moto.</p>
          <nav aria-label="Pie de página">{enlaces()}</nav>
        </div>
        <p className="pie-marca" aria-hidden="true">Controll</p>
        <p className="pie-fotos">
          Fotos de Unsplash:{' '}
          {FOTOS.map(([autor, id], index) => (
            <span key={autor}>{index > 0 && ', '}<a href={`https://unsplash.com/${id ? `photos/${id}` : `@${autor}`}`} target="_blank" rel="noreferrer">{autor}</a></span>
          ))}.
        </p>
      </footer>
    </div>
  )
}
