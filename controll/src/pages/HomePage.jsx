import { useEffect, useRef, useState } from 'react'
import motoImg from '../assets/moto.png'
import { BrandMark } from '../components/BrandMark'
import './HomePage.css'

const NAV_ITEMS = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'caracteristicas', label: 'Características' },
  { id: 'planes', label: 'Planes' },
  { id: 'contacto', label: 'Contacto' },
]

// All shards share the exact same moto.png source and glide together in coherent depth planes
// (same direction, graduated intensity) so diagonal cuts never collide or tear the motorcycle.
const HERO_SHARDS = [
  {
    id: 'whisper',
    clipClass: 'ch-shard-whisper-clip',
    toneClass: 'ch-shard--whisper',
    dx: 9,
    dy: 6,
  },
  {
    id: 'sunset',
    clipClass: 'ch-shard-sunset-clip',
    toneClass: 'ch-shard--sunset',
    dx: 7.5,
    dy: 5,
  },
  {
    id: 'strip',
    clipClass: 'ch-shard-strip-clip',
    toneClass: 'ch-shard--strip',
    dx: 6,
    dy: 4,
  },
  {
    id: 'main',
    clipClass: 'ch-shard-main-clip',
    toneClass: 'ch-shard--main',
    dx: 3.5,
    dy: 2.5,
  },
  {
    id: 'edge',
    clipClass: 'ch-shard-edge-clip',
    toneClass: 'ch-shard--edge',
    dx: 5.5,
    dy: 3.5,
  },
]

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

export function HomePage({ onGoToLogin, onGoToRegister }) {
  const [activeSection, setActiveSection] = useState('inicio')
  const heroRef = useRef(null)
  const hitRef = useRef(null)
  const stageRef = useRef(null)
  const shardRefs = useRef([])
  const imgRefs = useRef([])

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(Boolean)
    if (!sections.length || typeof IntersectionObserver === 'undefined') return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id)
          }
        }
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 },
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  // Coherent pointer-driven parallax strictly over the motorcycle composition (zero React re-renders)
  useEffect(() => {
    const hitEl = hitRef.current
    const stageEl = stageRef.current
    if (!hitEl || !stageEl) return undefined

    const canHover = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!canHover || reduceMotion) return undefined

    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let rafId = 0

    const applyTransforms = () => {
      currentX += (targetX - currentX) * 0.08
      currentY += (targetY - currentY) * 0.08

      // Keep the photograph optically locked across all shards with a subtle opposite drift
      const imgPx = (-currentX * 5).toFixed(2)
      const imgPy = (-currentY * 3.5).toFixed(2)

      for (let i = 0; i < HERO_SHARDS.length; i += 1) {
        const el = shardRefs.current[i]
        if (el) {
          const shard = HERO_SHARDS[i]
          const tx = currentX * shard.dx
          const ty = currentY * shard.dy
          el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`
        }
        const img = imgRefs.current[i]
        if (img) {
          img.style.transform = `translate3d(${imgPx}px, ${imgPy}px, 0) scale(1.04)`
        }
      }

      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        rafId = window.requestAnimationFrame(applyTransforms)
      } else {
        rafId = 0
        if (targetX === 0 && targetY === 0) {
          for (let i = 0; i < HERO_SHARDS.length; i += 1) {
            const el = shardRefs.current[i]
            if (el) el.style.transform = 'translate3d(0, 0, 0)'
            const img = imgRefs.current[i]
            if (img) img.style.transform = 'translate3d(0, 0, 0) scale(1.04)'
          }
        }
      }
    }

    const scheduleFrame = () => {
      if (!rafId) rafId = window.requestAnimationFrame(applyTransforms)
    }

    const handlePointerMove = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return
      const rect = hitEl.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      const normX = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const normY = ((event.clientY - rect.top) / rect.height) * 2 - 1
      targetX = Math.max(-1, Math.min(1, normX))
      targetY = Math.max(-1, Math.min(1, normY))

      const glowX = (((event.clientX - rect.left) / rect.width) * 100).toFixed(1)
      const glowY = (((event.clientY - rect.top) / rect.height) * 100).toFixed(1)
      stageEl.style.setProperty('--glow-x', `${glowX}%`)
      stageEl.style.setProperty('--glow-y', `${glowY}%`)
      stageEl.classList.add('is-hovering')
      scheduleFrame()
    }

    const handlePointerLeave = () => {
      targetX = 0
      targetY = 0
      stageEl.classList.remove('is-hovering')
      scheduleFrame()
    }

    hitEl.addEventListener('pointermove', handlePointerMove, { passive: true })
    hitEl.addEventListener('pointerleave', handlePointerLeave)

    return () => {
      hitEl.removeEventListener('pointermove', handlePointerMove)
      hitEl.removeEventListener('pointerleave', handlePointerLeave)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  function scrollToSection(event, sectionId) {
    event.preventDefault()
    setActiveSection(sectionId)
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (sectionId === 'inicio') {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
      return
    }

    document.getElementById(sectionId)?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <div className="ch-page">
      {/* 1) Hero principal con composición geométrica diagonal interactiva */}
      <section
        id="inicio"
        className="ch-hero"
        ref={heroRef}
        aria-labelledby="hero-heading"
      >
        <header className="ch-header">
          <div className="ch-container ch-header-inner">
            <a
              href="#inicio"
              className="ch-brand-link"
              aria-label="Controll, ir al inicio"
              onClick={(e) => scrollToSection(e, 'inicio')}
            >
              <BrandMark />
            </a>

            <nav className="ch-nav" aria-label="Navegación principal">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`ch-nav-link${activeSection === item.id ? ' is-active' : ''}`}
                  aria-current={activeSection === item.id ? 'location' : undefined}
                  onClick={(e) => scrollToSection(e, item.id)}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <button
              type="button"
              className="ch-login-btn"
              onClick={onGoToLogin}
            >
              <svg
                className="ch-login-icon"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <circle cx="10" cy="6.5" r="3.4" />
                <path d="M3.6 17C4.2 13.4 6.8 11.4 10 11.4C13.2 11.4 15.8 13.4 16.4 17H3.6Z" />
              </svg>
              <span>Iniciar&nbsp;sesión</span>
            </button>
          </div>
        </header>

        {/* Facetas diagonales de fondo y brillos discretos */}
        <div className="ch-bg-facets" aria-hidden="true">
          <div className="ch-facet-band" />
          <div className="ch-facet-bottom-right" />
          <div className="ch-facet-glow-left" />
          <div className="ch-facet-edge-left" />
        </div>

        {/* Triángulos geométricos lineales de la referencia */}
        <svg
          className="ch-deco-triangle ch-deco-triangle--top"
          viewBox="0 0 120 104"
          fill="none"
          aria-hidden="true"
        >
          <polygon points="4,4 116,4 60,100" stroke="currentColor" strokeWidth="1.2" />
        </svg>
        <svg
          className="ch-deco-triangle ch-deco-triangle--mid"
          viewBox="0 0 80 70"
          fill="none"
          aria-hidden="true"
        >
          <polygon points="4,66 40,4 76,66" stroke="currentColor" strokeWidth="1.2" />
        </svg>
        <svg
          className="ch-deco-triangle ch-deco-triangle--right"
          viewBox="0 0 100 88"
          fill="none"
          aria-hidden="true"
        >
          <polygon points="4,84 50,4 96,84" stroke="currentColor" strokeWidth="1.2" />
        </svg>

        {/* Lado izquierdo: contenido */}
        <div className="ch-container ch-hero-inner">
          <div className="ch-hero-content">
            <p className="ch-eyebrow">
              <span className="ch-eyebrow-bar" aria-hidden="true" />
              <span>TU MOTO, EN TUS MANOS</span>
            </p>

            <h1 id="hero-heading" className="ch-hero-title">
              <span className="ch-title-line">Controla lo que</span>
              <span className="ch-title-line">cuesta</span>
              <span className="ch-title-accent">rodar tu moto.</span>
            </h1>

            <p className="ch-hero-copy">
              Anota la gasolina, el aceite, los repuestos y la fecha de tus
              papeles. Así sabes cuánto te cuesta cada kilómetro y cuánto te
              deja libre la&nbsp;moto.
            </p>

            <div className="ch-hero-actions">
              <button
                type="button"
                className="ch-cta-primary"
                onClick={onGoToRegister}
              >
                <span>Entrar a Controll</span>
                <svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path
                    d="M3 9H15M15 9L10.5 4.5M15 9L10.5 13.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              <button
                type="button"
                className="ch-cta-secondary"
                onClick={(e) => scrollToSection(e, 'caracteristicas')}
              >
                <span className="ch-play-ring" aria-hidden="true">
                  <svg viewBox="0 0 14 16" fill="currentColor">
                    <path d="M2 1.5L13 8L2 14.5V1.5Z" />
                  </svg>
                </span>
                <span>Conoce más</span>
              </button>
            </div>
          </div>
        </div>

        {/* Lado derecho: fotografía única dividida en segmentos diagonales */}
        <div
          className="ch-stage"
          ref={stageRef}
          role="img"
          aria-label="Motocicleta negra al atardecer dividida en segmentos geométricos diagonales"
        >
          <div className="ch-stage-glow" aria-hidden="true" />
          {HERO_SHARDS.map((shard, index) => (
            <div
              key={shard.id}
              className={`ch-shard ${shard.toneClass}`}
              ref={(node) => {
                shardRefs.current[index] = node
              }}
              aria-hidden="true"
            >
              <div className={`ch-shard-clip ${shard.clipClass}`}>
                <img
                  src={motoImg}
                  alt=""
                  className="ch-shard-img"
                  ref={(node) => {
                    imgRefs.current[index] = node
                  }}
                  draggable="false"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Zona interactiva exclusiva sobre la motocicleta */}
        <div className="ch-stage-hit" ref={hitRef} aria-hidden="true" />

        {/* Indicador inferior de scroll */}
        <div className="ch-scroll-cue">
          <span className="ch-scroll-line" aria-hidden="true" />
          <button
            type="button"
            className="ch-scroll-btn"
            aria-label="Desplazar a características"
            onClick={(e) => scrollToSection(e, 'caracteristicas')}
          >
            <svg viewBox="0 0 12 16" fill="none" aria-hidden="true">
              <path
                d="M6 2V13.5M6 13.5L2.2 9.7M6 13.5L9.8 9.7"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <span className="ch-scroll-line ch-scroll-line--right" aria-hidden="true" />
        </div>
      </section>

      <main>
        {/* Características */}
        <section
          id="caracteristicas"
          className="ch-section ch-section--alt"
          aria-labelledby="capabilities-heading"
        >
          <div className="ch-container">
            <div className="ch-section-head">
              <h2 id="capabilities-heading" className="ch-section-title">
                Qué puedes hacer en&nbsp;Controll
              </h2>
              <p className="ch-section-lead">
                Todo lo que necesitas anotar sobre tu moto, sin&nbsp;vueltas.
              </p>
            </div>

            <ol className="ch-feature-rows">
              {CAPABILITIES.map((item) => (
                <li key={item.number} className="ch-feature-row">
                  <span className="ch-row-num">{item.number}</span>
                  <h3 className="ch-row-title">{item.title}</h3>
                  <p className="ch-row-copy">{item.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Cómo funciona */}
        <section className="ch-section" aria-labelledby="steps-heading">
          <div className="ch-container">
            <div className="ch-section-head">
              <h2 id="steps-heading" className="ch-section-title">
                Cómo&nbsp;funciona
              </h2>
              <p className="ch-section-lead">
                Tres pasos cortos para empezar&nbsp;hoy.
              </p>
            </div>

            <ol className="ch-steps-grid">
              {STEPS.map((step) => (
                <li key={step.number} className="ch-step-item">
                  <span className="ch-row-num">{step.number}</span>
                  <h3 className="ch-row-title">{step.title}</h3>
                  <p className="ch-row-copy">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Para quién es */}
        <section
          className="ch-section ch-section--alt"
          aria-labelledby="audience-heading"
        >
          <div className="ch-container">
            <div className="ch-section-head">
              <h2 id="audience-heading" className="ch-section-title">
                Para quién&nbsp;es
              </h2>
            </div>

            <div className="ch-audience-grid">
              {AUDIENCE.map((group) => (
                <article key={group.title} className="ch-audience-item">
                  <h3 className="ch-row-title">{group.title}</h3>
                  <p className="ch-row-copy">{group.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Planes */}
        <section
          id="planes"
          className="ch-section"
          aria-labelledby="plans-heading"
        >
          <div className="ch-container">
            <div className="ch-plan-block">
              <div className="ch-plan-copy">
                <h2 id="plans-heading" className="ch-section-title">
                  Planes y acceso
                </h2>
                <p className="ch-section-lead">
                  Crea tu cuenta para registrar tus motos, gastos y vencimientos
                  de papeles, y participar en el foro de la&nbsp;comunidad.
                </p>
              </div>
              <button
                type="button"
                className="ch-cta-primary"
                onClick={onGoToRegister}
              >
                <span>Registrarse</span>
                <svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path
                    d="M3 9H15M15 9L10.5 4.5M15 9L10.5 13.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        </section>

        {/* Contacto */}
        <section
          id="contacto"
          className="ch-section ch-section--alt"
          aria-labelledby="contact-heading"
        >
          <div className="ch-container">
            <div className="ch-plan-block">
              <div className="ch-plan-copy">
                <h2 id="contact-heading" className="ch-section-title">
                  Contacto y comunidad
                </h2>
                <p className="ch-section-lead">
                  Inicia sesión para entrar al foro, compartir tus dudas sobre
                  mantenimiento o escribir mensajes a otros&nbsp;motociclistas.
                </p>
              </div>
              <button
                type="button"
                className="ch-login-btn"
                onClick={onGoToLogin}
              >
                <span>Iniciar&nbsp;sesión</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="ch-footer">
        <div className="ch-container ch-footer-inner">
          <p className="ch-footer-copy">
            Controll. Control real de tu&nbsp;moto.
          </p>
          <div className="ch-footer-actions">
            <button
              type="button"
              className="ch-footer-btn"
              onClick={onGoToLogin}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              className="ch-footer-btn"
              onClick={onGoToRegister}
            >
              Registrarse
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
