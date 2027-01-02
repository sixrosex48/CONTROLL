import { useEffect, useRef, useState } from 'react'
import motoImg from '../assets/fotos/piezas.webp'
import { EJEMPLO, KM_AL_MES, numero, pesos } from '../ejemploCosto'
import { Numero } from './Numero'

const sinTildes = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// La foto se acerca 1,35 veces y se corre hacia la pieza sin dejar ver el borde.
const ZOOM = 1.35
const TOPE = (ZOOM - 1) * 50
const correr = (punto) => Math.max(-TOPE, Math.min(TOPE, (50 - punto) * ZOOM))

// Qué tanto se ha recorrido, de 0 a 1. Con el panel fijo cuenta el recorrido
// completo; si no cabe en la pantalla, cuenta el paso de la foto.
function avance(recorrido, panel, foto) {
  const sobra = recorrido.offsetHeight - panel.offsetHeight
  if (sobra > 1) {
    return (parseFloat(getComputedStyle(panel).top) - recorrido.getBoundingClientRect().top) / sobra
  }
  const caja = foto.getBoundingClientRect()
  const centro = (caja.top + caja.height / 2) / window.innerHeight
  return (0.9 - centro) / 0.65
}

export function PanelGastos() {
  const recorridoRef = useRef(null)
  const panelRef = useRef(null)
  const fotoRef = useRef(null)
  const aMano = useRef(false)
  const [busqueda, setBusqueda] = useState('')
  const [elegido, setElegido] = useState(EJEMPLO[0].nombre)
  const [fuera, setFuera] = useState([])

  const visibles = EJEMPLO.filter((item) => sinTildes(item.nombre).includes(sinTildes(busqueda.trim())))
  const actual = visibles.find((item) => item.nombre === elegido) || visibles[0]
  const sumados = EJEMPLO.filter((item) => !fuera.includes(item.nombre))
  const total = sumados.reduce((sum, item) => sum + item.porKm, 0)
  const quitado = actual && fuera.includes(actual.nombre)

  // Al bajar la página, la luz va pasando de una pieza a la siguiente.
  useEffect(() => {
    if (busqueda) return undefined
    const alBajar = () => {
      if (aMano.current || !fotoRef.current) return
      const parte = avance(recorridoRef.current, panelRef.current, fotoRef.current)
      const index = Math.floor(parte * EJEMPLO.length)
      setElegido(EJEMPLO[Math.max(0, Math.min(EJEMPLO.length - 1, index))].nombre)
    }
    window.addEventListener('scroll', alBajar, { passive: true })
    return () => window.removeEventListener('scroll', alBajar)
  }, [busqueda])

  const elegir = (nombre) => {
    setElegido(nombre)
    if (busqueda) return
    const sobra = recorridoRef.current.offsetHeight - panelRef.current.offsetHeight
    if (sobra <= 1) {
      // Sin panel fijo manda lo que la persona escogió.
      aMano.current = true
      return
    }
    // Con el panel fijo se mueve la página al punto de esa pieza; no se nota.
    const index = EJEMPLO.findIndex((item) => item.nombre === nombre)
    const inicio = recorridoRef.current.getBoundingClientRect().top + window.scrollY
      - parseFloat(getComputedStyle(panelRef.current).top)
    window.scrollTo({ top: inicio + ((index + 0.5) / EJEMPLO.length) * sobra, behavior: 'instant' })
  }

  const alternar = () => {
    if (!actual) return
    setFuera((lista) => (lista.includes(actual.nombre)
      ? lista.filter((nombre) => nombre !== actual.nombre)
      : [...lista, actual.nombre]))
  }

  const onKeyDown = (event) => {
    if (!actual) return
    if (event.key === 'Enter') {
      event.preventDefault()
      alternar()
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const salto = event.key === 'ArrowDown' ? 1 : -1
      const index = visibles.indexOf(actual) + salto
      elegir(visibles[(index + visibles.length) % visibles.length].nombre)
    }
  }

  return (
    <div className="panel-recorrido" ref={recorridoRef}>
      <div className="panel" ref={panelRef}>
        <div className="panel-top">
          <input
            type="text"
            role="combobox"
            aria-label="Buscar un gasto"
            aria-expanded="true"
            aria-controls="panel-lista"
            aria-activedescendant={actual ? `gasto-${EJEMPLO.indexOf(actual)}` : undefined}
            autoComplete="off"
            placeholder="Busca un gasto…"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            onKeyDown={onKeyDown}
          />
          <span>Moto de 125 cc, 80 km al día</span>
        </div>

        <div className="panel-body">
          <ul className="panel-lista" id="panel-lista" role="listbox" aria-label="Gastos del ejemplo">
            {visibles.map((item) => (
              <li
                key={item.nombre}
                id={`gasto-${EJEMPLO.indexOf(item)}`}
                role="option"
                aria-selected={item === actual}
                className={fuera.includes(item.nombre) ? 'is-out' : undefined}
                onClick={() => elegir(item.nombre)}
              >
                <i aria-hidden="true">{String(EJEMPLO.indexOf(item) + 1).padStart(2, '0')}</i>
                <span>{item.nombre}</span>
                <em>{pesos(item.precio)} ÷ {numero(item.km)} km</em>
                <b>{pesos(item.porKm)}</b>
              </li>
            ))}
          </ul>

          {actual ? (
            <div className="panel-detalle">
              <div className="panel-foto" ref={fotoRef}>
                <div style={{ transform: `translate(${correr(actual.x)}%, ${correr(actual.y)}%) scale(${ZOOM})` }}>
                  <img src={motoImg} alt="" draggable="false" />
                  <span style={{ left: `${actual.x}%`, top: `${actual.y}%`, width: `${actual.radio * 2}%` }} />
                </div>
              </div>
              <dl>
                <div className="panel-km"><dt>{actual.nombre}, por kilómetro</dt><dd>{pesos(actual.porKm)}</dd></div>
                <div><dt>Cada mes</dt><dd>{pesos(Math.round((actual.precio / actual.km) * KM_AL_MES / 100) * 100)}</dd></div>
              </dl>
            </div>
          ) : (
            <p className="panel-vacio">
              Ese gasto no está en el ejemplo. En tu cuenta puedes agregar el que quieras.
            </p>
          )}
        </div>

        <div className="panel-pie">
          <p><strong><Numero value={total} /></strong> total por km</p>
          <button type="button" onClick={alternar} disabled={!actual}>
            {quitado ? 'Volver a sumar' : 'Quitar de la cuenta'}
            <kbd>Enter</kbd>
          </button>
        </div>
      </div>
    </div>
  )
}
