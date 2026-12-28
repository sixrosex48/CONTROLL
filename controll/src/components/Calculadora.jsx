import { useState } from 'react'
import { EJEMPLO, numero, pesos } from '../ejemploCosto'

const DIAS_AL_MES = (6 * 52) / 12
const REPUESTOS_POR_KM = EJEMPLO
  .filter((item) => !['Gasolina', 'SOAT'].includes(item.nombre))
  .reduce((sum, item) => sum + item.precio / item.km, 0)
const SOAT_POR_DIA = EJEMPLO.find((item) => item.nombre === 'SOAT').precio / (6 * 52)

function Control({ id, label, value, display, onChange, className = '', ...range }) {
  const fill = ((value - range.min) / (range.max - range.min)) * 100
  return (
    <div className={`control ${className}`}>
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{display}</output>
      <input
        id={id}
        type="range"
        value={value}
        style={{ '--fill': `${fill}%` }}
        aria-valuetext={display}
        onChange={(event) => onChange(Number(event.target.value))}
        {...range}
      />
    </div>
  )
}

export function Calculadora() {
  const [km, setKm] = useState(80)
  const [galon, setGalon] = useState(17000)
  const [rinde, setRinde] = useState(120)

  const gasolina = (galon / rinde) * km
  const resto = REPUESTOS_POR_KM * km + SOAT_POR_DIA
  const dia = gasolina + resto
  const redondear = (value) => pesos(Math.round(value / 100) * 100)

  return (
    <div className="calc">
      <Control
        id="calc-km" className="control--road" label="Kilómetros que haces en un día"
        value={km} display={`${km} km`} onChange={setKm} min={10} max={300} step={5}
      />

      <div className="calc-more">
        <Control
          id="calc-galon" label="A cómo pagas el galón"
          value={galon} display={pesos(galon)} onChange={setGalon} min={10000} max={25000} step={100}
        />
        <Control
          id="calc-rinde" label="Cuánto te rinde un galón"
          value={rinde} display={`${numero(rinde)} km`} onChange={setRinde} min={40} max={220} step={5}
        />
      </div>

      <div className="calc-result">
        <p className="calc-day"><strong>{redondear(dia)}</strong> te cuesta el día</p>
        <div className="calc-split">
          <div className="calc-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${gasolina / dia})` }} />
          </div>
          <p><b>{redondear(gasolina)}</b> de gasolina</p>
          <p><b>{redondear(resto)}</b> de repuestos y SOAT</p>
        </div>
        <p className="calc-month"><strong>{redondear(dia * DIAS_AL_MES)}</strong> al mes</p>
      </div>
      <p className="calc-note">Con los repuestos y el SOAT del ejemplo, trabajando 6 días a la semana. En tu cuenta pones los tuyos.</p>
    </div>
  )
}
