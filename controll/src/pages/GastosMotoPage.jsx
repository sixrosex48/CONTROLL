import { useCallback, useEffect, useState } from 'react'
import { BrandMark } from '../components/BrandMark'
import { fetchConAuth } from '../api/fetchConAuth'
import { SessionNav } from '../components/SessionNav'

const SUGGESTIONS = ['Aceite', 'Filtro de aceite', 'Llanta delantera', 'Llanta trasera', 'Pastillas', 'Kit de arrastre', 'Bujía', 'Batería', 'Mantenimiento']
const EMPTY_PART = { nombre: '', precio: '', vida_util_km: '' }
const EMPTY_FIXED = { nombre: '', valor_anual: '', fecha_vencimiento: '' }
const formatMoney = (value) => value == null ? '—' : `$${Number(value).toLocaleString('es-CO', { maximumFractionDigits: 2 })}`
const formatNumber = (value) => value == null ? '—' : Number(value).toLocaleString('es-CO', { maximumFractionDigits: 2 })

async function apiRequest(path, options, onUnauthorized) {
  const response = await fetchConAuth(path, options, onUnauthorized)
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.error || 'No se pudo completar la solicitud.')
  return result
}

export function GastosMotoPage({ moto, onBack, onLogout, onUnauthorized, onGoForum, onGoMyProfile, onGoMotos, onGoAccount, onGoAdmin }) {
  const [repuestos, setRepuestos] = useState([])
  const [gastosFijos, setGastosFijos] = useState([])
  const [informe, setInforme] = useState(null)
  const [partForm, setPartForm] = useState(EMPTY_PART)
  const [fixedForm, setFixedForm] = useState(EMPTY_FIXED)
  const [editingPart, setEditingPart] = useState(null)
  const [editingFixed, setEditingFixed] = useState(null)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const loadData = useCallback(async (activeCheck = () => true) => {
    try {
      const [parts, fixed, report] = await Promise.all([
        apiRequest(`/motos/${moto.id}/repuestos`, {}, onUnauthorized),
        apiRequest(`/motos/${moto.id}/gastos-fijos`, {}, onUnauthorized),
        apiRequest(`/motos/${moto.id}/informe`, {}, onUnauthorized),
      ])
      if (!activeCheck()) return
      setRepuestos(parts)
      setGastosFijos(fixed)
      setInforme(report)
      setError('')
    } catch (requestError) {
      if (activeCheck()) setError(requestError.message)
    } finally {
      if (activeCheck()) setIsLoading(false)
    }
  }, [moto.id, onUnauthorized])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => loadData(() => active), 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [loadData])

  async function savePart(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)
    try {
      await apiRequest(editingPart ? `/repuestos/${editingPart}` : `/motos/${moto.id}/repuestos`, {
        method: editingPart ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(partForm),
      }, onUnauthorized)
      setPartForm(EMPTY_PART)
      setEditingPart(null)
      await loadData()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function saveFixed(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)
    try {
      await apiRequest(editingFixed ? `/gastos-fijos/${editingFixed}` : `/motos/${moto.id}/gastos-fijos`, {
        method: editingFixed ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fixedForm),
      }, onUnauthorized)
      setFixedForm(EMPTY_FIXED)
      setEditingFixed(null)
      await loadData()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function deleteItem(path, label) {
    if (!window.confirm(`¿Quieres borrar ${label}?`)) return
    setError('')
    try {
      await apiRequest(path, { method: 'DELETE' }, onUnauthorized)
      await loadData()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container account-header">
          <BrandMark />
          <div className="account-actions">
            <SessionNav active="motos" onGoForum={onGoForum} onGoProfile={onGoMyProfile} onGoMotos={onGoMotos || onBack} onGoAccount={onGoAccount || onBack} onGoAdmin={onGoAdmin} onLogout={onLogout} />
            <button type="button" className="account-admin-link" onClick={onBack}>Volver a mis motos</button>
          </div>
        </div>
      </header>

      <main className="container expenses-main">
        <div className="expenses-heading">
          <div>
            <p className="expenses-bike-name">{moto.marca} {moto.modelo}{moto.anio ? ` · ${moto.anio}` : ''}</p>
            <h1 className="section-title">Gastos de mi moto</h1>
          </div>
        </div>
        {error && <p className="form-error expenses-error" role="alert">{error}</p>}
        {isLoading && <p className="section-lead" role="status">Cargando gastos e informe…</p>}

        <section className="expense-section" aria-labelledby="parts-heading">
          <div className="expense-section-heading">
            <div>
              <h2 id="parts-heading">Repuestos</h2>
              <p>Registra lo que cambias y cada cuántos kilómetros.</p>
            </div>
            <span>{repuestos.length} de 30</span>
          </div>
          <div className="suggestion-list" aria-label="Sugerencias de repuestos">
            {SUGGESTIONS.map((name) => (
              <button className="suggestion-button" type="button" key={name} onClick={() => { setPartForm((current) => ({ ...current, nombre: name })); document.getElementById('part-price')?.focus() }}>
                {name}
              </button>
            ))}
          </div>
          <form className="expense-form" onSubmit={savePart}>
            <label className="field">
              <span className="field-label">Nombre del repuesto</span>
              <input className="field-input" required maxLength={80} value={partForm.nombre} onChange={(event) => setPartForm({ ...partForm, nombre: event.target.value })} placeholder="Por ejemplo, aceite" />
              <span className="expense-help">Elige una sugerencia o escribe otro repuesto.</span>
            </label>
            <label className="field">
              <span className="field-label">Precio</span>
              <input id="part-price" className="field-input" type="number" min="0.01" step="any" required value={partForm.precio} onChange={(event) => setPartForm({ ...partForm, precio: event.target.value })} placeholder="17000" />
              <span className="expense-help">Cuánto pagas al comprarlo, en pesos.</span>
            </label>
            <label className="field">
              <span className="field-label">Cada cuántos km se cambia</span>
              <input className="field-input" type="number" min="1" step="1" required value={partForm.vida_util_km} onChange={(event) => setPartForm({ ...partForm, vida_util_km: event.target.value })} placeholder="3000" />
              <span className="expense-help">Kilómetros que dura antes del próximo cambio.</span>
            </label>
            <div className="expense-form-actions">
              <button className="submit-btn" type="submit" disabled={isSaving}>{isSaving ? 'Guardando…' : editingPart ? 'Guardar cambios' : 'Agregar repuesto'}</button>
              {editingPart && <button className="moto-cancel" type="button" onClick={() => { setEditingPart(null); setPartForm(EMPTY_PART) }}>Cancelar</button>}
            </div>
          </form>
          <div className="expense-list">
            {repuestos.map((item) => (
              <article className="expense-row" key={item.id}>
                <div><h3>{item.nombre}</h3><p>{formatMoney(item.precio)} · cada {formatNumber(item.vida_util_km)} km</p></div>
                <div className="moto-row-actions">
                  <button className="moto-action" type="button" onClick={() => { setEditingPart(item.id); setPartForm({ nombre: item.nombre, precio: item.precio, vida_util_km: item.vida_util_km }) }}>Editar</button>
                  <button className="moto-action moto-delete" type="button" onClick={() => deleteItem(`/repuestos/${item.id}`, `el repuesto ${item.nombre}`)}>Borrar</button>
                </div>
              </article>
            ))}
            {!isLoading && repuestos.length === 0 && <p className="expense-empty">Aún no registras repuestos.</p>}
          </div>
        </section>

        <section className="expense-section" aria-labelledby="fixed-heading">
          <div className="expense-section-heading">
            <div>
              <h2 id="fixed-heading">Gastos fijos</h2>
              <p>Incluye pagos que haces una vez al año.</p>
            </div>
            <span>{gastosFijos.length} de 10</span>
          </div>
          <form className="expense-form fixed-form" onSubmit={saveFixed}>
            <label className="field">
              <span className="field-label">Nombre del gasto</span>
              <input className="field-input" required maxLength={80} value={fixedForm.nombre} onChange={(event) => setFixedForm({ ...fixedForm, nombre: event.target.value })} placeholder="SOAT, tecnomecánica…" />
              <span className="expense-help">Un gasto anual asociado a esta moto.</span>
            </label>
            <label className="field">
              <span className="field-label">Valor anual</span>
              <input className="field-input" type="number" min="0.01" step="any" required value={fixedForm.valor_anual} onChange={(event) => setFixedForm({ ...fixedForm, valor_anual: event.target.value })} placeholder="350000" />
              <span className="expense-help">Total que pagas en un año, en pesos.</span>
            </label>
            <label className="field">
              <span className="field-label">Fecha de vencimiento</span>
              <input className="field-input" type="date" required value={fixedForm.fecha_vencimiento} onChange={(event) => setFixedForm({ ...fixedForm, fecha_vencimiento: event.target.value })} />
              <span className="expense-help">La próxima fecha en que debes renovarlo.</span>
            </label>
            <div className="expense-form-actions">
              <button className="submit-btn" type="submit" disabled={isSaving}>{isSaving ? 'Guardando…' : editingFixed ? 'Guardar cambios' : 'Agregar gasto fijo'}</button>
              {editingFixed && <button className="moto-cancel" type="button" onClick={() => { setEditingFixed(null); setFixedForm(EMPTY_FIXED) }}>Cancelar</button>}
            </div>
          </form>
          <div className="expense-list">
            {gastosFijos.map((item) => (
              <article className="expense-row" key={item.id}>
                <div><h3>{item.nombre}</h3><p>{formatMoney(item.valor_anual)} al año · vence {new Date(`${item.fecha_vencimiento}T00:00:00`).toLocaleDateString('es-CO')}</p></div>
                <div className="moto-row-actions">
                  <button className="moto-action" type="button" onClick={() => { setEditingFixed(item.id); setFixedForm({ nombre: item.nombre, valor_anual: item.valor_anual, fecha_vencimiento: String(item.fecha_vencimiento).slice(0, 10) }) }}>Editar</button>
                  <button className="moto-action moto-delete" type="button" onClick={() => deleteItem(`/gastos-fijos/${item.id}`, `el gasto ${item.nombre}`)}>Borrar</button>
                </div>
              </article>
            ))}
            {!isLoading && gastosFijos.length === 0 && <p className="expense-empty">Aún no registras gastos fijos.</p>}
          </div>
        </section>

        <section className="expense-section report-section" aria-labelledby="report-heading">
          <div className="expense-section-heading">
            <div><h2 id="report-heading">Informe</h2><p>El costo estimado de usar esta moto.</p></div>
            <button className="moto-action" type="button" onClick={() => loadData()}>Actualizar</button>
          </div>
          {informe?.costo_por_km != null ? (
            <>
              <p className="report-cost">Cada kilómetro te cuesta <strong>{formatMoney(informe.costo_por_km)}</strong></p>
              <div className="report-breakdown">
                <div><span>Gasolina</span><strong>{formatMoney(informe.gasolina_por_km)} / km</strong></div>
                {informe.repuestos.map((item) => <div key={item.id}><span>{item.nombre}</span><strong>{formatMoney(item.por_km)} / km</strong></div>)}
                {informe.gastos_fijos.map((item) => <div key={item.id}><span>{item.nombre}</span><strong>{formatMoney(item.por_km)} / km</strong></div>)}
              </div>
              <dl className="report-totals">
                <div><dt>Gasto diario</dt><dd>{formatMoney(informe.gasto_diario)}</dd></div>
                <div><dt>Gasto mensual</dt><dd>{formatMoney(informe.gasto_mensual)}</dd></div>
                <div><dt>Gasto anual</dt><dd>{formatMoney(informe.gasto_anual)}</dd></div>
              </dl>
            </>
          ) : (
            <div className="report-missing">
              <h3>Completa estos datos para calcular el costo</h3>
              {informe?.faltantes?.length
                ? <p>{informe.faltantes.join(', ')}.</p>
                : <p>Faltan los datos de uso, combustible o repuestos de la moto.</p>}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
