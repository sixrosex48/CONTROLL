import { useEffect, useRef } from 'react'
import motoImg from '../assets/moto-panel.webp'
import motoFriaImg from '../assets/moto-fria.webp'
import { EJEMPLO, GASOLINA, pesos } from '../ejemploCosto'

const SOLO_GASOLINA = 'Esto es solo gasolina. Baja y suma lo demás.'
const PARTES = EJEMPLO.filter((item) => item.x != null)

// Malla de triángulos sobre la foto (puntos en porcentaje).
const A = [12, 0], B = [56, 0], C = [100, 0], D = [100, 46], E = [100, 84], F = [86, 100]
const G = [40, 100], H = [0, 100], I = [0, 62], J = [0, 24]
const P = [38, 38], Q = [64, 50], R = [28, 68]

// Cada triángulo pertenece a un gasto y encaja cuando ese gasto se suma.
const TRIANGULOS = [
  { gasto: 'Gasolina', puntos: [A, B, P] },
  { gasto: 'Gasolina', puntos: [B, Q, P] },
  { gasto: 'Aceite', puntos: [P, Q, R] },
  { gasto: 'Llanta trasera', puntos: [I, R, H] },
  { gasto: 'Llanta trasera', puntos: [R, G, H] },
  { gasto: 'Kit de arrastre', puntos: [I, P, R] },
  { gasto: 'SOAT', puntos: [A, P, J] },
  { gasto: 'SOAT', puntos: [J, P, I] },
  { gasto: 'Pastillas de freno', puntos: [R, Q, G] },
  { gasto: 'Pastillas de freno', puntos: [Q, F, G] },
  { gasto: 'Llanta delantera', puntos: [B, C, Q] },
  { gasto: 'Llanta delantera', puntos: [C, D, Q] },
  { gasto: 'Llanta delantera', puntos: [D, E, Q] },
  { gasto: 'Llanta delantera', puntos: [E, F, Q] },
].map((item, index) => {
  const cx = (item.puntos[0][0] + item.puntos[1][0] + item.puntos[2][0]) / 3
  const cy = (item.puntos[0][1] + item.puntos[1][1] + item.puntos[2][1]) / 3
  return {
    ...item,
    orden: PARTES.findIndex((parte) => parte.nombre === item.gasto),
    clip: `polygon(${item.puntos.map(([x, y]) => `${x}% ${y}%`).join(', ')})`,
    origen: `${cx}% ${cy}%`,
    // Se alejan del centro; el giro alterna para que no parezca una cuadrícula.
    dx: (cx - 50) * 0.3,
    dy: (cy - 50) * 0.26,
    giro: (index % 2 ? 1 : -1) * (5 + (index % 3) * 4),
  }
})

const limitar = (value) => Math.min(1, Math.max(0, value))
const suavizar = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const avanceDe = (orden, p) => (orden < 0 ? 1 : suavizar(limitar((p - 0.03 - orden * 0.135) / 0.2)))

export function CostoPorKm({ trackRef, copyRef }) {
  const figureRef = useRef(null)
  const stageRef = useRef(null)
  const detailRef = useRef(null)
  const numberRef = useRef(null)
  const pieceRefs = useRef([])
  const colorRefs = useRef([])
  const tagRefs = useRef([])

  useEffect(() => {
    const track = trackRef.current
    const stage = stageRef.current
    const corner = track.querySelector('.sky--corner')
    const floor = track.querySelector('.sky--floor')
    const fog = track.querySelector('.neblina')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const wide = window.matchMedia('(min-width: 961px)')
    let frame = 0
    let current = null
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }

    const target = () => {
      if (reduce.matches) return 1
      const box = track.getBoundingClientRect()
      if (wide.matches) return limitar(-box.top / Math.max(1, box.height - window.innerHeight))
      // En celular la foto se queda fija sola, después del texto.
      const start = copyRef.current.getBoundingClientRect().bottom + 48 - parseFloat(getComputedStyle(figureRef.current).top)
      return limitar(-start / (window.innerHeight * 1.1))
    }

    const draw = (p) => {
      const size = stage.offsetWidth / 100
      let total = GASOLINA
      PARTES.forEach((parte, index) => {
        const t = avanceDe(index, p)
        total += parte.porKm * t
        tagRefs.current[index]?.classList.toggle('is-on', t > 0.8)
      })
      TRIANGULOS.forEach((tri, index) => {
        const t = avanceDe(tri.orden, p)
        const loose = 1 - t
        const x = tri.dx * size * loose + pointer.x * (4 + 14 * loose)
        const y = tri.dy * size * loose + pointer.y * (3 + 10 * loose)
        pieceRefs.current[index].style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tri.giro * loose}deg) scale(${1 - 0.1 * loose})`
        colorRefs.current[index].style.opacity = t
      })
      const extra = Math.round(total) - GASOLINA
      numberRef.current.textContent = pesos(GASOLINA + extra)
      detailRef.current.textContent = extra > 0
        ? `${pesos(GASOLINA)} de gasolina y ${pesos(extra)} de lo que casi nadie suma.`
        : SOLO_GASOLINA
      corner.style.transform = `translate3d(${p * -40}px, ${p * 30}px, 0)`
      floor.style.transform = `scale(${1 + p * 0.12})`
      floor.style.opacity = 0.35 + p * 0.65
      fog.style.opacity = 1 - p * 0.45
    }

    const tick = () => {
      const goal = target()
      current = current == null || reduce.matches ? goal : current + (goal - current) * 0.12
      pointer.x += (pointer.tx - pointer.x) * 0.08
      pointer.y += (pointer.ty - pointer.y) * 0.08
      const moving = Math.abs(goal - current) > 0.0005
        || Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.004
      if (!moving) current = goal
      draw(current)
      frame = moving ? requestAnimationFrame(tick) : 0
    }
    const wake = () => { if (!frame) frame = requestAnimationFrame(tick) }

    const onPointer = (event) => {
      if (event.pointerType !== 'mouse' || reduce.matches) return
      pointer.tx = (event.clientX / window.innerWidth) * 2 - 1
      pointer.ty = (event.clientY / window.innerHeight) * 2 - 1
      wake()
    }

    wake()
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)
    track.addEventListener('pointermove', onPointer, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
      track.removeEventListener('pointermove', onPointer)
    }
  }, [trackRef, copyRef])

  return (
    <figure className="piezas" ref={figureRef}>
      <div className="piezas-stage" ref={stageRef} role="img" aria-label="Moto negra al atardecer, armada con piezas que representan cada gasto">
        {TRIANGULOS.map((tri, index) => (
          <div
            key={tri.clip}
            className="pieza"
            style={{ transformOrigin: tri.origen }}
            ref={(node) => { pieceRefs.current[index] = node }}
          >
            <div className="pieza-corte" style={{ clipPath: tri.clip, '--i': index }}>
              <img src={motoFriaImg} alt="" draggable="false" />
              <img src={motoImg} alt="" draggable="false" ref={(node) => { colorRefs.current[index] = node }} />
            </div>
          </div>
        ))}
        {PARTES.map((item, index) => (
          <span
            key={item.nombre}
            className={`pieza-tag${item.haciaIzquierda ? ' pieza-tag--left' : ''}`}
            style={{ left: `${item.x}%`, top: `${item.y}%` }}
            ref={(node) => { tagRefs.current[index] = node }}
          >
            {item.corto || item.nombre} <b>{pesos(item.porKm)}</b>
          </span>
        ))}
      </div>

      <figcaption className="piezas-total glass">
        <p className="piezas-number"><strong ref={numberRef}>{pesos(GASOLINA)}</strong> por kilómetro</p>
        <p className="piezas-detail" ref={detailRef}>{SOLO_GASOLINA}</p>
      </figcaption>
    </figure>
  )
}
