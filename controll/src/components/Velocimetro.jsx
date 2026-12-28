import { useEffect, useRef } from 'react'

const MARCAS = Array.from({ length: 41 }, (_, index) => index / 40)
const INICIO = -128
const RECORRIDO = 256

// El logo de Controll convertido en velocímetro. `avance` va de 0 a 1.
// Cada tecla (`pulso`) da un pequeño acelerón.
export function Velocimetro({ avance, pulso, acelerando, mensaje }) {
  const rootRef = useRef(null)
  const needleRef = useRef(null)
  const numberRef = useRef(null)
  const ticksRef = useRef([])
  const state = useRef({ value: 0, speed: 0, target: 0, kick: 0, frame: 0, run: null })

  useEffect(() => {
    const s = state.current
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const draw = () => {
      const value = Math.min(1, Math.max(0, s.value))
      needleRef.current.style.transform = `rotate(${INICIO + RECORRIDO * value}deg)`
      numberRef.current.textContent = Math.round(value * 180)
      ticksRef.current.forEach((tick, index) => tick.classList.toggle('is-on', value > 0.004 && MARCAS[index] <= value))
    }

    let last = 0
    const step = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016)
      last = now
      const goal = Math.min(1, s.target + s.kick)
      // Resorte: la aguja tiene inercia y se pasa un poco, como una real.
      s.speed += ((goal - s.value) * 90 - s.speed * 13) * dt
      s.value += s.speed * dt
      s.kick *= Math.exp(-dt * 7)
      draw()
      const quiet = Math.abs(goal - s.value) < 0.0008 && Math.abs(s.speed) < 0.002 && s.kick < 0.001
      s.frame = quiet ? 0 : requestAnimationFrame(step)
    }

    s.run = () => {
      if (reduce) {
        s.value = s.target
        draw()
      } else if (!s.frame) {
        last = performance.now()
        s.frame = requestAnimationFrame(step)
      }
    }
    // Barrido de encendido, como al girar la llave.
    if (!reduce) s.kick = 0.9
    s.run()
    return () => { cancelAnimationFrame(s.frame); s.frame = 0 }
  }, [])

  useEffect(() => {
    const s = state.current
    s.target = acelerando ? 1 : avance * 0.62
    s.run?.()
  }, [avance, acelerando])

  useEffect(() => {
    if (!pulso) return
    const s = state.current
    s.kick = Math.min(0.2, s.kick + 0.07)
    s.run?.()
  }, [pulso])

  return (
    <div className={`velocimetro${acelerando ? ' is-acelerando' : ''}`} ref={rootRef}>
      <svg viewBox="0 0 400 400" aria-hidden="true">
        {MARCAS.map((mark, index) => (
          <line
            key={mark}
            ref={(node) => { ticksRef.current[index] = node }}
            className={`marca${index % 5 === 0 ? ' marca--larga' : ''}${mark > 0.8 ? ' marca--roja' : ''}`}
            x1="200" y1={index % 5 === 0 ? 20 : 28} x2="200" y2="44"
            transform={`rotate(${INICIO + RECORRIDO * mark} 200 200)`}
          />
        ))}
        {/* El hexágono abierto del logo */}
        <path className="velocimetro-hex" d="M262 134 200 98 112 149v102l88 51 88-51v-46" />
        <g ref={needleRef} className="velocimetro-aguja">
          <path d="M194 200 199 66h2l5 134z" />
        </g>
        <circle className="velocimetro-eje" cx="200" cy="200" r="17" />
      </svg>
      <p className="velocimetro-lectura" aria-hidden="true"><strong ref={numberRef}>0</strong> km/h</p>
      <p className="velocimetro-mensaje" role="status">{mensaje}</p>
    </div>
  )
}
