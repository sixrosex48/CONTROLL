import { useCallback, useEffect, useRef, useState } from 'react'
import { BrandMark } from '../components/BrandMark'
import { FotoMoto } from '../components/FotoMoto'
import { Numero } from '../components/Numero'
import { SessionNav } from '../components/SessionNav'
import { fetchConAuth } from '../api/fetchConAuth'

const SUGERENCIAS = ['Aceite', 'Filtro de aceite', 'Llanta delantera', 'Llanta trasera', 'Pastillas', 'Kit de arrastre', 'Bujía', 'Batería', 'Mantenimiento']
const dinero = (value) => (value == null ? '—' : `$${Math.round(Number(value)).toLocaleString('es-CO')}`)
const numero = (value) => Number(value).toLocaleString('es-CO', { maximumFractionDigits: 1 })
const soloFecha = (value) => String(value).slice(0, 10)

function vencimiento(value) {
  const fecha = new Date(`${soloFecha(value)}T00:00:00`)
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const dias = Math.round((fecha - hoy) / 86400000)
  if (dias < 0) return { texto: dias === -1 ? 'venció ayer' : `venció hace ${-dias} días`, urgente: true }
  if (dias === 0) return { texto: 'vence hoy', urgente: true }
  if (dias <= 30) return { texto: dias === 1 ? 'vence mañana' : `vence en ${dias} días`, urgente: true }
  return { texto: `vence el ${fecha.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })}`, urgente: false }
}

const CAMPOS = {
  gasolina: [
    { name: 'precio_galon', label: 'Nuevo precio del galón', min: 0.01, step: 'any' },
    { name: 'km_por_galon', label: 'Kilómetros que rinde', min: 0.01, max: 400, step: 'any' },
  ],
  repuesto: [
    { name: 'nombre', label: 'Repuesto', type: 'text', maxLength: 80 },
    { name: 'precio', label: '¿Cuánto te costó?', min: 0.01, step: 'any' },
    { name: 'vida_util_km', label: '¿Cada cuántos km se cambia?', min: 1, step: 1 },
  ],
  fijo: [
    { name: 'nombre', label: 'Gasto', type: 'text', maxLength: 80 },
    { name: 'valor_anual', label: '¿Cuánto pagas al año?', min: 0.01, step: 'any' },
    { name: 'fecha_vencimiento', label: '¿Cuándo vence?', type: 'date' },
  ],
}

// El primer campo que casi siempre cambia es el precio: ahí empieza el cursor.
const FOCO = { gasolina: 'precio_galon', repuesto: 'precio', fijo: 'valor_anual' }

function Formulario({ tipo, inicial, guardando, textoGuardar, onGuardar, onCancelar, onBorrar, sugerencias }) {
  const [form, setForm] = useState(inicial)
  const formRef = useRef(null)
  const nuevo = !onBorrar && tipo !== 'gasolina'

  useEffect(() => {
    const input = formRef.current.elements[nuevo ? 'nombre' : FOCO[tipo]]
    input?.focus({ preventScroll: true })
    if (!nuevo) input?.select?.()
  }, [nuevo, tipo])

  return (
    <form ref={formRef} className="gasto-form" onSubmit={(event) => { event.preventDefault(); onGuardar(form) }}>
      {sugerencias && (
        <div className="suggestion-list" aria-label="Sugerencias">
          {sugerencias.map((nombre) => (
            <button
              key={nombre} type="button"
              className={`suggestion-button${form.nombre === nombre ? ' is-on' : ''}`}
              onClick={() => { setForm({ ...form, nombre }); formRef.current.elements.precio.focus() }}
            >
              {nombre}
            </button>
          ))}
        </div>
      )}
      <div className="gasto-campos">
        {CAMPOS[tipo].map(({ name, label, type = 'number', ...rest }) => (
          <label className="field" key={name}>
            <span className="field-label">{label}</span>
            <input
              className="field-input" name={name} type={type} required value={form[name]} {...rest}
              onChange={(event) => setForm({ ...form, [name]: event.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="gasto-form-acciones">
        <button className="submit-btn" type="submit" disabled={guardando}>{guardando ? 'Guardando…' : textoGuardar}</button>
        <button className="moto-cancel" type="button" onClick={onCancelar}>Cancelar</button>
        {onBorrar && <button className="moto-action moto-delete" type="button" onClick={onBorrar}>Borrar</button>}
      </div>
    </form>
  )
}

function Fila({ nombre, detalle, urgente, porKm, total, abierta, onAbrir, textoBoton, children }) {
  const parte = Number(total) > 0 ? Math.min(1, Number(porKm) / Number(total)) : 0
  return (
    <li className={`gasto${abierta ? ' is-abierta' : ''}`}>
      <div className="gasto-fila">
        <div>
          <h3>{nombre}</h3>
          <p className={urgente ? 'is-urgente' : undefined}>{detalle}</p>
        </div>
        <p className="gasto-km"><strong>{porKm == null ? '—' : <Numero value={porKm} />}</strong> por km</p>
        <button type="button" className="moto-action" aria-expanded={abierta} onClick={onAbrir}>{textoBoton}</button>
        <span className="gasto-barra" style={{ '--parte': parte }} aria-hidden="true" />
      </div>
      {abierta && children}
    </li>
  )
}

function Cuentas({ moto, onMotoChange, onUnauthorized }) {
  const [repuestos, setRepuestos] = useState([])
  const [fijos, setFijos] = useState([])
  const [informe, setInforme] = useState(null)
  const [abierto, setAbierto] = useState(null)
  const [cambio, setCambio] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)

  const pedir = useCallback(async (path, options = {}) => {
    const response = await fetchConAuth(path, options.body
      ? { ...options, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(options.body) }
      : options, onUnauthorized)
    const result = await response.json().catch(() => null)
    if (!response.ok) throw new Error(result?.error || 'No se pudo completar la solicitud.')
    return result
  }, [onUnauthorized])

  const cargar = useCallback(async () => {
    const [parts, fixed, report] = await Promise.all([
      pedir(`/motos/${moto.id}/repuestos`),
      pedir(`/motos/${moto.id}/gastos-fijos`),
      pedir(`/motos/${moto.id}/informe`),
    ])
    return { parts, fixed, report }
  }, [moto.id, pedir])

  const mostrar = ({ parts, fixed, report }) => {
    setRepuestos(parts)
    setFijos(fixed)
    setInforme(report)
  }

  useEffect(() => {
    let active = true
    cargar()
      .then((data) => { if (active) mostrar(data) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setCargando(false) })
    return () => { active = false }
  }, [cargar])

  async function guardar(accion, nombre) {
    setError('')
    setGuardando(true)
    const antes = informe?.costo_por_km
    try {
      await accion()
      const data = await cargar()
      mostrar(data)
      setAbierto(null)
      // Sube a la cifra grande para que se vea cómo cambia.
      window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      const ahora = data.report?.costo_por_km
      if (antes != null && ahora != null) {
        const diferencia = Math.round(ahora) - Math.round(antes)
        setCambio((previo) => ({ id: (previo?.id || 0) + 1, nombre, antes, diferencia }))
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setGuardando(false)
    }
  }

  const abrir = (id) => { setError(''); setAbierto((actual) => (actual === id ? null : id)) }
  const porKmDe = (lista, id) => informe?.[lista]?.find((item) => item.id === id)?.por_km
  const total = informe?.costo_por_km
  const comunes = { guardando, onCancelar: () => setAbierto(null) }

  function borrar(path, nombre) {
    if (!window.confirm(`¿Quieres borrar ${nombre}?`)) return
    guardar(() => pedir(path, { method: 'DELETE' }), nombre)
  }

  return (
    <>
      <section className="tablero" aria-label="Costo por kilómetro">
        <div className="tablero-cifra">
          {total != null
            ? <p><strong><Numero value={total} /></strong> <span>te cuesta cada kilómetro</span></p>
            : <p className="tablero-falta">{cargando ? 'Calculando…' : `Falta: ${informe?.faltantes?.join(', ') || 'datos de la moto'}.`}</p>}
          {cambio && (
            <p className="tablero-cambio" role="status" key={cambio.id}>
              {cambio.diferencia === 0
                ? `${cambio.nombre}: el kilómetro te sigue costando lo mismo.`
                : `${cambio.nombre}: ahora pagas ${dinero(Math.abs(cambio.diferencia))} ${cambio.diferencia > 0 ? 'más' : 'menos'} por kilómetro. Antes eran ${dinero(cambio.antes)}.`}
            </p>
          )}
        </div>
        <FotoMoto moto={moto} onUnauthorized={onUnauthorized} />
        {total != null && (
          <dl className="ficha tablero-totales">
            <div><dt>Al día</dt><dd><Numero value={informe.gasto_diario} /></dd></div>
            <div><dt>Al mes</dt><dd><Numero value={informe.gasto_mensual} /></dd></div>
            <div><dt>Al año</dt><dd><Numero value={informe.gasto_anual} /></dd></div>
          </dl>
        )}
      </section>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="cuentas-listas">
        <section className="grupo" aria-labelledby="rodando">
          <div className="grupo-titulo">
            <h2 id="rodando">Lo que gastas rodando</h2>
            <button type="button" className="secondary-btn" aria-expanded={abierto === 'nuevo-repuesto'} onClick={() => abrir('nuevo-repuesto')}>Agregar repuesto</button>
          </div>
          {abierto === 'nuevo-repuesto' && (
            <Formulario
              tipo="repuesto" inicial={{ nombre: '', precio: '', vida_util_km: '' }} textoGuardar="Agregar repuesto" {...comunes}
              sugerencias={SUGERENCIAS.filter((nombre) => !repuestos.some((item) => item.nombre === nombre))}
              onGuardar={(form) => guardar(() => pedir(`/motos/${moto.id}/repuestos`, { method: 'POST', body: form }), form.nombre)}
            />
          )}
          <ul className="gastos">
            <Fila
              nombre="Gasolina" detalle={`${dinero(moto.precio_galon)} el galón, rinde ${numero(moto.km_por_galon)} km`}
              porKm={informe?.gasolina_por_km} total={total}
              abierta={abierto === 'gasolina'} onAbrir={() => abrir('gasolina')} textoBoton="Nuevo precio"
            >
              <Formulario
                tipo="gasolina" textoGuardar="Actualizar" {...comunes}
                inicial={{ precio_galon: Number(moto.precio_galon), km_por_galon: Number(moto.km_por_galon) }}
                onGuardar={(form) => guardar(async () => {
                  onMotoChange(await pedir(`/motos/${moto.id}`, { method: 'PUT', body: { ...moto, ...form } }))
                }, 'Gasolina')}
              />
            </Fila>
            {repuestos.map((item) => (
              <Fila
                key={item.id} nombre={item.nombre} detalle={`${dinero(item.precio)}, dura ${numero(item.vida_util_km)} km`}
                porKm={porKmDe('repuestos', item.id)} total={total}
                abierta={abierto === `r${item.id}`} onAbrir={() => abrir(`r${item.id}`)} textoBoton="Nuevo precio"
              >
                <Formulario
                  tipo="repuesto" textoGuardar="Actualizar" {...comunes}
                  inicial={{ nombre: item.nombre, precio: Number(item.precio), vida_util_km: item.vida_util_km }}
                  onGuardar={(form) => guardar(() => pedir(`/repuestos/${item.id}`, { method: 'PUT', body: form }), form.nombre)}
                  onBorrar={() => borrar(`/repuestos/${item.id}`, item.nombre)}
                />
              </Fila>
            ))}
          </ul>
          {!cargando && repuestos.length === 0 && <p className="gastos-vacio">Todavía solo cuentas la gasolina. Agrega el aceite o las llantas para ver lo que de verdad te cuesta.</p>}
        </section>

        <section className="grupo" aria-labelledby="anual">
          <div className="grupo-titulo">
            <h2 id="anual">Lo que pagas una vez al año</h2>
            <button type="button" className="secondary-btn" aria-expanded={abierto === 'nuevo-fijo'} onClick={() => abrir('nuevo-fijo')}>Agregar pago anual</button>
          </div>
          {abierto === 'nuevo-fijo' && (
            <Formulario
              tipo="fijo" inicial={{ nombre: '', valor_anual: '', fecha_vencimiento: '' }} textoGuardar="Agregar pago" {...comunes}
              onGuardar={(form) => guardar(() => pedir(`/motos/${moto.id}/gastos-fijos`, { method: 'POST', body: form }), form.nombre)}
            />
          )}
          <ul className="gastos">
            {fijos.map((item) => {
              const vence = vencimiento(item.fecha_vencimiento)
              return (
                <Fila
                  key={item.id} nombre={item.nombre} detalle={`${dinero(item.valor_anual)}, ${vence.texto}`} urgente={vence.urgente}
                  porKm={porKmDe('gastos_fijos', item.id)} total={total}
                  abierta={abierto === `f${item.id}`} onAbrir={() => abrir(`f${item.id}`)} textoBoton="Lo renové"
                >
                  <Formulario
                    tipo="fijo" textoGuardar="Actualizar" {...comunes}
                    inicial={{ nombre: item.nombre, valor_anual: Number(item.valor_anual), fecha_vencimiento: soloFecha(item.fecha_vencimiento) }}
                    onGuardar={(form) => guardar(() => pedir(`/gastos-fijos/${item.id}`, { method: 'PUT', body: form }), form.nombre)}
                    onBorrar={() => borrar(`/gastos-fijos/${item.id}`, item.nombre)}
                  />
                </Fila>
              )
            })}
          </ul>
          {!cargando && fijos.length === 0 && <p className="gastos-vacio">Agrega el SOAT, la tecnomecánica o el impuesto.</p>}
        </section>
      </div>
    </>
  )
}

export function GastosMotoPage({ motoId, onSelectMoto, onLogout, onUnauthorized, onGoForum, onGoMyProfile, onGoMotos, onGoAccount, onGoAdmin }) {
  const [motos, setMotos] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const response = await fetchConAuth('/motos', {}, onUnauthorized)
        const result = await response.json().catch(() => null)
        if (!response.ok) throw new Error(result?.error || 'No se pudieron cargar tus motos.')
        if (active) setMotos(result)
      } catch (requestError) {
        if (active) setError(requestError.message)
      }
    }
    load()
    return () => { active = false }
  }, [onUnauthorized])

  const moto = motos?.find((item) => String(item.id) === String(motoId)) || motos?.[0]

  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container account-header">
          <BrandMark />
          <SessionNav active="expenses" onGoForum={onGoForum} onGoProfile={onGoMyProfile} onGoMotos={onGoMotos} onGoAccount={onGoAccount} onGoAdmin={onGoAdmin} onLogout={onLogout} />
        </div>
      </header>
      <main className="container cuentas-main">
        <div className="titulo-pagina">
          <h1 className="section-title">Gastos</h1>
          {motos?.length > 1 && (
            <div className="elegir-moto" role="group" aria-label="Moto">
              {motos.map((item) => (
                <button key={item.id} type="button" aria-pressed={item.id === moto.id} onClick={() => onSelectMoto(item.id)}>
                  {item.marca} {item.modelo}
                </button>
              ))}
            </div>
          )}
          {motos?.length === 1 && <p className="section-lead">{moto.marca} {moto.modelo}</p>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {!motos && !error && <p className="section-lead" role="status">Cargando…</p>}
        {motos?.length === 0 && (
          <div className="cuentas-sin-moto">
            <h2>Primero agrega tu moto</h2>
            <p>Con sus datos calculamos cuánto te cuesta cada kilómetro.</p>
            <button type="button" className="primary-cta" onClick={onGoMotos}>Agregar mi moto</button>
          </div>
        )}
        {moto && (
          <Cuentas
            key={moto.id} moto={moto} onUnauthorized={onUnauthorized}
            onMotoChange={(updated) => setMotos((current) => current.map((item) => (item.id === updated.id ? updated : item)))}
          />
        )}
      </main>
    </div>
  )
}
