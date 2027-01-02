import { flushSync } from 'react-dom'

const TIRAS = 12
const CURVA = 'cubic-bezier(0.22, 1, 0.36, 1)'
const DURACION = 300
const PASO = 14

export const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const espera = (ms) => new Promise((resolve) => { setTimeout(resolve, ms) })

// Mueve las tiras en cadena. El límite de tiempo evita que la página quede
// tapada si el navegador pausa las animaciones.
export function moverTiras(tiras, desde, hasta, origen) {
  const lista = [...tiras]
  const animaciones = lista.map((tira, index) => {
    tira.style.transformOrigin = origen
    return tira.animate(
      { transform: [`scaleY(${desde})`, `scaleY(${hasta})`] },
      { duration: DURACION, delay: index * PASO, easing: CURVA, fill: 'both' },
    ).finished
  })
  return Promise.race([
    Promise.all(animaciones).catch(() => {}),
    espera(DURACION + lista.length * PASO + 200),
  ])
}

let pendiente = null
let activa = false

async function correr() {
  activa = true
  while (pendiente) {
    const capa = document.createElement('div')
    capa.className = 'persianas'
    capa.setAttribute('aria-hidden', 'true')
    for (let i = 0; i < TIRAS; i += 1) capa.append(document.createElement('i'))
    document.body.append(capa)
    try {
      await moverTiras(capa.children, 0, 1.02, '50% 0')
      const cambio = pendiente
      pendiente = null
      flushSync(cambio)
      // Un respiro para que la página nueva alcance a pintarse debajo.
      await espera(60)
      await moverTiras(capa.children, 1.02, 0, '50% 100%')
    } finally {
      capa.remove()
    }
  }
}

// Cambia de página detrás de unas persianas. Si llega otro cambio a mitad de
// camino, se queda con el último.
export function conPersianas(cambio) {
  if (!activa && (document.hidden || sinMovimiento())) {
    cambio()
    return
  }
  pendiente = cambio
  if (!activa) correr().finally(() => { activa = false })
}
