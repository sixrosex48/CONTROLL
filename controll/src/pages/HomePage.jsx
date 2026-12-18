import { useEffect, useState } from 'react'
import motoImg from '../assets/moto.png'
import { BrandMark } from '../components/BrandMark'

const CAPABILITIES = [
  {
    number: '01',
    title: 'Registrar gastos',
    description:
      'Guarda lo que pagas en gasolina, cambios de aceite, llantas y taller apenas salgas de la estación o del\u00A0mecánico.',
  },
  {
    number: '02',
    title: 'Costo real por kilómetro',
    description:
      'Divide lo que gastaste entre los kilómetros recorridos para saber cuánto te cuesta mover la moto cada\u00A0kilómetro.',
  },
  {
    number: '03',
    title: 'Avisos de vencimiento de papeles',
    description:
      'Ten presente cuándo se vencen el SOAT, la tecnomecánica y la licencia antes de que te toque pagar\u00A0multa.',
  },
  {
    number: '04',
    title: 'Costo de trabajar con la moto',
    description:
      'Resta lo que gasta la moto de lo que cobras en entregas o viajes para ver cuánta plata te queda\u00A0libre.',
  },
]

const STEPS = [
  {
    number: '1.',
    title: 'Agrega tu moto',
    description:
      'Pon el modelo, el kilometraje actual y la fecha en que se vencen tus\u00A0papeles.',
  },
  {
    number: '2.',
    title: 'Anota lo que gastas',
    description:
      'Cada vez que tanquees o hagas un arreglo, escribe el monto y los kilómetros del\u00A0tablero.',
  },
  {
    number: '3.',
    title: 'Mira tus números',
    description:
      'Revisa cuánto te cuesta el kilómetro, qué papel está próximo a vencer y cuánto te queda\u00A0libre.',
  },
]

const AUDIENCE = [
  {
    title: 'Si trabajas en la moto',
    description:
      'Para quienes hacen domicilios, mensajería o viajes y necesitan descontar gasolina y repuestos antes de contar su\u00A0ganancia.',
  },
  {
    title: 'Si la usas todos los días',
    description:
      'Para quienes van al trabajo o a estudiar en moto y no quieren olvidarse de un cambio de aceite ni de renovar el\u00A0SOAT.',
  },
]

const HERO_GRID = [
  { y: 0, x: [0, 14, 50, 76, 100] },
  { y: 22, x: [0, 34, 43, 80, 100] },
  { y: 69, x: [0, 13, 64, 72, 100] },
  { y: 100, x: [0, 38, 49, 83, 100] },
]

const HERO_FRAGMENTS = HERO_GRID.slice(0, -1).flatMap((row, rowIndex) => {
  const nextRow = HERO_GRID[rowIndex + 1]

  return row.x.slice(0, -1).flatMap((left, columnIndex) => {
    const right = row.x[columnIndex + 1]
    const nextLeft = nextRow.x[columnIndex]
    const nextRight = nextRow.x[columnIndex + 1]
    const topLeft = `${left}% ${row.y}%`
    const topRight = `${right}% ${row.y}%`
    const bottomLeft = `${nextLeft}% ${nextRow.y}%`
    const bottomRight = `${nextRight}% ${nextRow.y}%`
    const first = (rowIndex + columnIndex) % 2 === 0

    return first
      ? [`${topLeft}, ${topRight}, ${bottomRight}`, `${topLeft}, ${bottomRight}, ${bottomLeft}`]
      : [`${topLeft}, ${topRight}, ${bottomLeft}`, `${topRight}, ${bottomRight}, ${bottomLeft}`]
  })
})

export function HomePage({ onGoToLogin, onGoToRegister }) {
  const [activeSection, setActiveSection] = useState('inicio')

  useEffect(() => {
    const heroEl = document.getElementById('inicio')
    const featuresEl = document.getElementById('caracteristicas')
    if (!heroEl || !featuresEl || typeof IntersectionObserver === 'undefined') {
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id)
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0 },
    )

    observer.observe(heroEl)
    observer.observe(featuresEl)

    return () => observer.disconnect()
  }, [])

  function scrollToSection(event, sectionId) {
    event.preventDefault()
    setActiveSection(sectionId)

    if (sectionId === 'inicio') {
      window.scrollTo({ top: 0 })
      return
    }

    document.getElementById(sectionId)?.scrollIntoView({ block: 'start' })
  }

  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container header-inner">
          <a
            href="#inicio"
            className="brand-link"
            aria-label="Controll, ir al inicio"
            onClick={(e) => scrollToSection(e, 'inicio')}
          >
            <BrandMark />
          </a>

          <nav className="header-nav" aria-label="Navegación principal">
            <a
              href="#inicio"
              className={`nav-link${activeSection === 'inicio' ? ' is-active' : ''}`}
              aria-current={activeSection === 'inicio' ? 'location' : undefined}
              onClick={(e) => scrollToSection(e, 'inicio')}
            >
              Inicio
            </a>
            <a
              href="#caracteristicas"
              className={`nav-link${activeSection === 'caracteristicas' ? ' is-active' : ''}`}
              aria-current={
                activeSection === 'caracteristicas' ? 'location' : undefined
              }
              onClick={(e) => scrollToSection(e, 'caracteristicas')}
            >
              Características
            </a>
          </nav>

          <button
            type="button"
            className="header-login-btn"
            onClick={onGoToLogin}
          >
            <svg
              className="btn-user-icon"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="10"
                cy="6.5"
                r="3"
                stroke="currentColor"
                strokeWidth="1.75"
              />
              <path
                d="M4.2 16.5C4.8 13.7 7.1 12 10 12C12.9 12 15.2 13.7 15.8 16.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
            <span>Iniciar&nbsp;sesión</span>
          </button>
        </div>
      </header>

      <main className="home-main">
        {/* 1) Hero cinematográfico con fotografía revelada en triángulos fragmentados */}
        <section
          id="inicio"
          className="home-section hero-section"
          aria-labelledby="hero-heading"
        >

          <div
            className="hero-photo-stage"
            role="img"
            aria-label="Motocicleta negra sobre carretera al atardecer"
          >
            {HERO_FRAGMENTS.map((points, index) => (
              <img
                key={points}
                src={motoImg}
                alt=""
                aria-hidden="true"
                className="hero-fragment"
                style={{ clipPath: `polygon(${points})`, '--fragment-index': index }}
              />
            ))}
            <svg
              className="hero-fragment-seams"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {HERO_FRAGMENTS.map((points) => (
                <polygon
                  key={points}
                  points={points.replaceAll('%', '')}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
          </div>

          <div className="container hero-container">
            <div className="hero-content">
              <h1 id="hero-heading" className="home-hero-title">
                <span className="hero-title-main">
                  Controla{'\u00A0'}lo que{'\u00A0'}cuesta
                </span>
                <span className="hero-title-accent">
                  rodar tu{'\u00A0'}moto.
                </span>
              </h1>

              <p className="home-hero-copy">
                Anota la gasolina, el aceite, los repuestos y la fecha de tus
                papeles. Así sabes cuánto te cuesta cada kilómetro y cuánto te
                deja libre la&nbsp;moto.
              </p>

              <button
                type="button"
                className="primary-cta"
                onClick={onGoToRegister}
              >
                Registrarse
              </button>
              <p className="hero-login-prompt">
                ¿Ya tienes cuenta?{' '}
                <button type="button" onClick={onGoToLogin}>Inicia sesión</button>
              </p>
            </div>
          </div>
        </section>

        {/* 2) Características */}
        <section
          id="caracteristicas"
          className="home-section"
          aria-labelledby="capabilities-heading"
        >
          <div className="container">
            <div className="section-head">
              <h2 id="capabilities-heading" className="section-title">
                Qué puedes hacer en&nbsp;Controll
              </h2>
              <p className="section-lead">
                Todo lo que necesitas anotar sobre tu moto, sin&nbsp;vueltas.
              </p>
            </div>

            <ol className="feature-rows">
              {CAPABILITIES.map((item) => (
                <li key={item.number} className="feature-row">
                  <span className="row-number">{item.number}</span>
                  <h3 className="row-title">{item.title}</h3>
                  <p className="row-copy">{item.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 3) Cómo funciona en tres pasos */}
        <section className="home-section" aria-labelledby="steps-heading">
          <div className="container">
            <div className="section-head">
              <h2 id="steps-heading" className="section-title">
                Cómo&nbsp;funciona
              </h2>
              <p className="section-lead">
                Tres pasos cortos para empezar&nbsp;hoy.
              </p>
            </div>

            <ol className="steps-grid">
              {STEPS.map((step) => (
                <li key={step.number} className="step-item">
                  <span className="step-number">{step.number}</span>
                  <h3 className="row-title">{step.title}</h3>
                  <p className="row-copy">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 4) Para quién es */}
        <section className="home-section" aria-labelledby="audience-heading">
          <div className="container">
            <div className="section-head">
              <h2 id="audience-heading" className="section-title">
                Para quién&nbsp;es
              </h2>
            </div>

            <div className="audience-grid">
              {AUDIENCE.map((group) => (
                <article key={group.title} className="audience-item">
                  <h3 className="row-title">{group.title}</h3>
                  <p className="row-copy">{group.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
