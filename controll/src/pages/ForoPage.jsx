import { useEffect, useState } from 'react'
import { fetchConAuth } from '../api/fetchConAuth'
import { BrandMark } from '../components/BrandMark'
import { PublicationCard } from '../components/PublicationCard'
import { SessionNav } from '../components/SessionNav'

const TYPES = [
  { value: '', label: 'Todos los temas' },
  { value: 'moto', label: 'Moto' },
  { value: 'rodada', label: 'Rodada' },
  { value: 'venta', label: 'Venta' },
  { value: 'general', label: 'General' },
]

async function readResponse(response, fallback) {
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.error || fallback)
  return result
}

export function ForoPage({ onOpenPost, onGoProfile, onGoForum, onGoMyProfile, onGoMotos, onGoAccount, onGoAdmin, onLogout, onUnauthorized }) {
  const [page, setPage] = useState(1)
  const [type, setType] = useState('')
  const [feed, setFeed] = useState({ publicaciones: [], total: 0, total_paginas: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ titulo: '', tipo: 'general', contenido: '' })

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      setIsLoading(true)
      try {
        const query = new URLSearchParams({ pagina: String(page) })
        if (type) query.set('tipo', type)
        const response = await fetchConAuth(`/publicaciones?${query.toString()}`, {}, onUnauthorized)
        const result = await readResponse(response, 'No se pudo cargar el foro.')
        if (active) {
          setFeed(result)
          setError('')
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setIsLoading(false)
      }
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [page, type, refresh, onUnauthorized])

  async function createPublication(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)
    try {
      const response = await fetchConAuth('/publicaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      }, onUnauthorized)
      await readResponse(response, 'No se pudo crear la publicación.')
      setForm({ titulo: '', tipo: 'general', contenido: '' })
      setIsCreating(false)
      setPage(1)
      setRefresh((current) => current + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  const totalPages = feed.total_paginas || 1

  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container account-header">
          <BrandMark />
          <SessionNav active="forum" onGoForum={onGoForum} onGoProfile={onGoMyProfile} onGoMotos={onGoMotos} onGoAccount={onGoAccount} onGoAdmin={onGoAdmin} onLogout={onLogout} />
        </div>
      </header>
      <main className="container forum-main">
        <div className="forum-heading">
          <div>
            <h1 className="section-title">Foro Controll</h1>
            <p className="section-lead">Comparte lo que aprendes sobre tu moto y encuentra gente para rodar.</p>
          </div>
          <button className="submit-btn forum-new-button" type="button" onClick={() => { setIsCreating((current) => !current); setError('') }}>
            {isCreating ? 'Cerrar formulario' : 'Nueva publicación'}
          </button>
        </div>

        {isCreating && (
          <form className="forum-create-form" onSubmit={createPublication}>
            <h2>Nueva publicación</h2>
            <label className="field">
              <span className="field-label">Título</span>
              <input className="field-input" required maxLength={150} value={form.titulo} onChange={(event) => setForm({ ...form, titulo: event.target.value })} placeholder="¿Qué quieres compartir?" />
            </label>
            <label className="field">
              <span className="field-label">Tema</span>
              <select className="field-input" value={form.tipo} onChange={(event) => setForm({ ...form, tipo: event.target.value })}>
                {TYPES.slice(1).map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Contenido</span>
              <textarea className="field-input forum-textarea" required maxLength={5000} value={form.contenido} onChange={(event) => setForm({ ...form, contenido: event.target.value })} placeholder="Escribe los detalles…" />
              <span className="forum-counter">{form.contenido.length}/5000</span>
            </label>
            <button className="submit-btn forum-save-button" type="submit" disabled={isSaving}>{isSaving ? 'Publicando…' : 'Publicar'}</button>
          </form>
        )}

        <div className="forum-tools">
          <label className="forum-filter-label" htmlFor="forum-filter">Filtrar por tema</label>
          <select id="forum-filter" className="field-input forum-filter" value={type} onChange={(event) => { setType(event.target.value); setPage(1) }}>
            {TYPES.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
          </select>
          <span className="forum-result-count">{feed.total} publicaciones</span>
        </div>

        {error && <p className="form-error forum-error" role="alert">{error}</p>}
        {isLoading && <p className="section-lead" role="status">Cargando publicaciones…</p>}
        {!isLoading && !error && feed.publicaciones.length === 0 && (
          <div className="forum-empty"><h2>Aún no hay publicaciones</h2><p>Inicia la conversación con algo de tu experiencia.</p></div>
        )}
        <div className="forum-feed">
          {feed.publicaciones.map((publication) => (
            <PublicationCard key={publication.id} publication={publication} onOpen={onOpenPost} onProfile={onGoProfile} onUnauthorized={onUnauthorized} />
          ))}
        </div>
        {feed.total_paginas > 1 && (
          <nav className="forum-pagination" aria-label="Paginación del foro">
            <button type="button" className="secondary-btn" disabled={page <= 1 || isLoading} onClick={() => setPage((current) => current - 1)}>Anterior</button>
            <span>Página {page} de {feed.total_paginas}</span>
            <button type="button" className="secondary-btn" disabled={page >= totalPages || isLoading} onClick={() => setPage((current) => current + 1)}>Siguiente</button>
          </nav>
        )}
      </main>
    </div>
  )
}
