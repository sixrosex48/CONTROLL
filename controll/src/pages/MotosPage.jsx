import { useEffect, useState } from 'react'
import { BrandMark } from '../components/BrandMark'
import { fetchConAuth } from '../api/fetchConAuth'
import motoImage from '../assets/moto.png'
import { GastosMotoPage } from './GastosMotoPage'
import { SessionNav } from '../components/SessionNav'

const EMPTY_FORM = { marca: '', modelo: '', anio: '', km_por_dia: '', precio_galon: '', km_por_galon: '', dias_por_semana: '' }
const FIELDS = [
  { name: 'marca', label: 'Marca', type: 'text', required: true, maxLength: 50, placeholder: 'Honda' },
  { name: 'modelo', label: 'Modelo', type: 'text', required: true, maxLength: 50, placeholder: 'CB 125F' },
  { name: 'anio', label: 'Año', type: 'number', min: 1950, max: new Date().getFullYear() + 1, placeholder: '2024' },
  { name: 'km_por_dia', label: 'Kilómetros recorridos al día (aprox.)', help: 'Cuántos km haces en un día normal. No es el kilometraje total de la moto', type: 'number', min: 0.01, max: 1000, step: 'any', required: true, placeholder: '35' },
  { name: 'precio_galon', label: 'Precio del galón', type: 'number', min: 0.01, step: 'any', required: true, placeholder: '16000' },
  { name: 'km_por_galon', label: 'Kilómetros por galón', type: 'number', min: 0.01, max: 400, step: 'any', required: true, placeholder: '120' },
  { name: 'dias_por_semana', label: 'Días que usas la moto por semana', type: 'number', min: 1, max: 7, step: 1, required: true, placeholder: '5' },
]

const formatNumber = (value) => Number(value).toLocaleString('es-CO', { maximumFractionDigits: 2 })

function getError(result, fallback) {
  return result?.error || fallback
}

export function MotosPage({ onBack, onLogout, onUnauthorized, onGoForum, onGoMyProfile, onGoAccount, onGoAdmin }) {
  const [motos, setMotos] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [motoSeleccionada, setMotoSeleccionada] = useState(null)

  useEffect(() => {
    let active = true
    async function loadMotos() {
      try {
        const response = await fetchConAuth('/motos', {}, onUnauthorized)
        const result = await response.json().catch(() => null)
        if (!response.ok) throw new Error(getError(result, 'No se pudieron cargar tus motos.'))
        if (active) setMotos(Array.isArray(result) ? result : [])
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setIsLoading(false)
      }
    }
    loadMotos()
    return () => { active = false }
  }, [onUnauthorized])

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)
    try {
      const response = await fetchConAuth(editingId ? `/motos/${editingId}` : '/motos', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, anio: form.anio || null }),
      }, onUnauthorized)
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(getError(result, 'No se pudo guardar la moto.'))
      setMotos((current) => editingId
        ? current.map((moto) => moto.id === editingId ? result : moto)
        : [result, ...current])
      resetForm()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  function startEditing(moto) {
    setEditingId(moto.id)
    setForm(Object.fromEntries(Object.keys(EMPTY_FORM).map((key) => [key, moto[key] ?? ''])))
    setError('')
    document.getElementById('moto-form-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function deleteMoto(moto) {
    if (!window.confirm(`¿Quieres borrar la ${moto.marca} ${moto.modelo}?`)) return
    setError('')
    try {
      const response = await fetchConAuth(`/motos/${moto.id}`, { method: 'DELETE' }, onUnauthorized)
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(getError(result, 'No se pudo borrar la moto.'))
      setMotos((current) => current.filter((item) => item.id !== moto.id))
      if (editingId === moto.id) resetForm()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  if (motoSeleccionada) {
    return <GastosMotoPage moto={motoSeleccionada} onBack={() => setMotoSeleccionada(null)} onLogout={onLogout} onUnauthorized={onUnauthorized} onGoForum={onGoForum} onGoMyProfile={onGoMyProfile} onGoMotos={() => setMotoSeleccionada(null)} onGoAccount={onGoAccount} onGoAdmin={onGoAdmin} />
  }

  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container account-header">
          <BrandMark />
          <SessionNav active="motos" onGoForum={onGoForum} onGoProfile={onGoMyProfile} onGoMotos={onBack} onGoAccount={onBack} onGoAdmin={onGoAdmin} onLogout={onLogout} />
        </div>
      </header>

      <main className="container motos-main">
        <div className="motos-heading">
          <div>
            <h1 className="section-title">Mis motos</h1>
            <p className="section-lead">Guarda los datos de consumo de cada moto que usas.</p>
          </div>
          <span className="motos-count">{motos.length} de 5 motos</span>
        </div>

        {error && <p className="form-error motos-error" role="alert">{error}</p>}

        <section className="motos-content" aria-label="Tus motos y formulario">
          <div className="motos-list">
            {isLoading && <p className="section-lead" role="status">Cargando motos…</p>}
            {!isLoading && motos.length === 0 && (
              <div className="motos-empty">
                <img src={motoImage} alt="" />
                <h2>Tu primera moto empieza aquí</h2>
                <p>Agrega sus datos para tener a mano su consumo y costo diario.</p>
              </div>
            )}
            {motos.map((moto) => (
              <article className="moto-row" key={moto.id}>
                <div className="moto-row-heading">
                  <div>
                    <h2>{moto.marca} <span>{moto.modelo}</span></h2>
                    <p>{moto.anio || 'Año no registrado'}</p>
                  </div>
                  <div className="moto-row-actions">
                    <button type="button" className="moto-action" onClick={() => setMotoSeleccionada(moto)}>Gastos de mi moto</button>
                    <button type="button" className="moto-action" onClick={() => startEditing(moto)}>Editar</button>
                    <button type="button" className="moto-action moto-delete" onClick={() => deleteMoto(moto)}>Borrar</button>
                  </div>
                </div>
                <dl className="moto-specs">
                  <div><dt>Recorrido diario</dt><dd>{formatNumber(moto.km_por_dia)} km/día</dd></div>
                  <div><dt>Precio del galón</dt><dd>${formatNumber(moto.precio_galon)}</dd></div>
                  <div><dt>Rendimiento</dt><dd>{formatNumber(moto.km_por_galon)} km/gal</dd></div>
                  <div><dt>Días de uso por semana</dt><dd>{moto.dias_por_semana ?? '—'}</dd></div>
                </dl>
              </article>
            ))}
          </div>

          <form className="moto-form" onSubmit={handleSubmit}>
            <h2 id="moto-form-heading">{editingId ? 'Editar moto' : 'Agregar moto'}</h2>
            <div className="moto-fields">
              {FIELDS.map((field) => (
                <label className={`field moto-field moto-field-${field.name}`} key={field.name}>
                  <span className="field-label">{field.label}{field.required && <span aria-hidden="true"> *</span>}</span>
                  <input
                    className="field-input"
                    name={field.name}
                    type={field.type}
                    value={form[field.name]}
                    onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
                    placeholder={field.placeholder}
                    required={field.required}
                    maxLength={field.maxLength}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                  />
                  {field.help && <span className="moto-field-help">{field.help}</span>}
                </label>
              ))}
            </div>
            <div className="moto-form-actions">
              <button className="submit-btn" type="submit" disabled={isSaving}>
                {isSaving ? 'Guardando…' : editingId ? 'Guardar cambios' : 'Guardar moto'}
              </button>
              {editingId && <button className="moto-cancel" type="button" onClick={resetForm}>Cancelar edición</button>}
            </div>
          </form>
        </section>
      </main>
    </div>
  )
}
