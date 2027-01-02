import { useRef } from 'react'
import { espera, sinMovimiento } from '../persianas'

const CURVA = 'cubic-bezier(0.22, 1, 0.36, 1)'

// Acelera: la tuerca da una vuelta, la aguja sube hasta el tope y el nombre se inclina.
function acelerar(boton) {
  if (sinMovimiento()) return
  boton.getAnimations({ subtree: true }).forEach((animacion) => animacion.cancel())
  boton.querySelector('.brand-tuerca').animate(
    { transform: ['rotate(0deg)', 'rotate(360deg)'] },
    { duration: 800, easing: CURVA },
  )
  boton.querySelector('.brand-aguja').animate(
    [
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(-110deg)', offset: 0.2 },
      { transform: 'rotate(80deg)', offset: 0.55 },
      { transform: 'rotate(66deg)', offset: 0.63 },
      { transform: 'rotate(80deg)', offset: 0.71 },
      { transform: 'rotate(0deg)' },
    ],
    { duration: 950, easing: 'ease-in-out' },
  )
  boton.querySelector('.brand-name').animate(
    [
      { transform: 'none' },
      { transform: 'translateX(-3px) skewX(6deg)', offset: 0.18 },
      { transform: 'translateX(8px) skewX(-16deg)', offset: 0.5 },
      { transform: 'none' },
    ],
    { duration: 800, easing: 'ease-out' },
  )
}

export function BrandMark({ onClick, label }) {
  const saliendo = useRef(false)
  const conSesion = Boolean(sessionStorage.getItem('controll_token'))

  const alTocar = async (event) => {
    if (saliendo.current) return
    acelerar(event.currentTarget)
    const irAlInicio = onClick
      || (conSesion && window.location.hash !== '#/app' ? () => { window.location.hash = '#/app' } : null)
    if (!irAlInicio) {
      window.scrollTo({ top: 0, behavior: sinMovimiento() ? 'auto' : 'smooth' })
      return
    }
    // Las persianas tapan el logo primero: se espera a que el movimiento se vea.
    saliendo.current = true
    if (!sinMovimiento()) await espera(480)
    saliendo.current = false
    irAlInicio()
  }

  return (
    <button type="button" className="brand" onClick={alTocar} aria-label={label || (conSesion ? 'Controll, ir al inicio' : 'Controll, volver arriba')}>
      <svg
        className="brand-mark"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
      >
        <path
          className="brand-tuerca"
          d="M25.8 11.4L18 6.8L8.4 12.3V23.7L18 29.2L27.6 23.7V18.8"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="18" r="3.4" stroke="currentColor" strokeWidth="2.8" />
        <path
          className="brand-aguja"
          d="M20.5 15.8L26.8 10.6"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className="brand-name">CONTROLL</span>
    </button>
  )
}
