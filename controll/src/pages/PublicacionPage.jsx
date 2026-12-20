import { useEffect, useState } from 'react'
import { fetchConAuth } from '../api/fetchConAuth'
import { BrandMark } from '../components/BrandMark'
import { ProfileAvatar } from '../components/ProfileAvatar'
import { SessionNav } from '../components/SessionNav'

const TYPES = [
  { value: 'moto', label: 'Moto' },
  { value: 'rodada', label: 'Rodada' },
  { value: 'venta', label: 'Venta' },
  { value: 'general', label: 'General' },
]

async function readResponse(response, fallback) {
  const result = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.error || fallback)
  return result
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible'
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeStyle: 'short' }).format(date)
}

export function PublicacionPage({ postId, usuario, onGoForum, onGoProfile, onGoMyProfile, onGoMotos, onGoAccount, onGoAdmin, onLogout, onUnauthorized }) {
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reply, setReply] = useState('')
  const [replying, setReplying] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editForm, setEditForm] = useState({ titulo: '', tipo: 'general', contenido: '' })
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetchConAuth(`/publicaciones/${postId}`, {}, onUnauthorized)
        const result = await readResponse(response, 'No se pudo cargar la publicación.')
        if (active) {
          setPost(result)
          setEditForm({ titulo: result.titulo, tipo: result.tipo, contenido: result.contenido })
          setError('')
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }, 0)
    return () => { active = false; window.clearTimeout(timer) }
  }, [postId, refresh, onUnauthorized])

  const isAuthor = post && String(usuario.id) === String(post.autor.id)
  const canDelete = isAuthor || usuario.rol === 'admin'

  async function submitReply(event) {
    event.preventDefault()
    setError('')
    setReplying(true)
    try {
      const response = await fetchConAuth(`/publicaciones/${postId}/respuestas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contenido: reply }),
      }, onUnauthorized)
      await readResponse(response, 'No se pudo guardar la respuesta.')
      setReply('')
      setRefresh((current) => current + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setReplying(false)
    }
  }

  async function saveEdit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const response = await fetchConAuth(`/publicaciones/${postId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      }, onUnauthorized)
      await readResponse(response, 'No se pudo editar la publicación.')
      setEditing(false)
      setRefresh((current) => current + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function deletePost() {
    if (!window.confirm('¿Quieres borrar esta publicación y sus respuestas?')) return
    setError('')
    try {
      const response = await fetchConAuth(`/publicaciones/${postId}`, { method: 'DELETE' }, onUnauthorized)
      await readResponse(response, 'No se pudo borrar la publicación.')
      onGoForum()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function deleteReply(id) {
    if (!window.confirm('¿Quieres borrar esta respuesta?')) return
    setError('')
    try {
      const response = await fetchConAuth(`/respuestas/${id}`, { method: 'DELETE' }, onUnauthorized)
      await readResponse(response, 'No se pudo borrar la respuesta.')
      setRefresh((current) => current + 1)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container account-header">
          <BrandMark />
          <SessionNav active="forum" onGoForum={onGoForum} onGoProfile={onGoMyProfile} onGoMotos={onGoMotos} onGoAccount={onGoAccount} onGoAdmin={onGoAdmin} onLogout={onLogout} />
        </div>
      </header>
      <main className="container thread-main">
        <button className="back-link" type="button" onClick={onGoForum}>Volver al foro</button>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading && <p className="section-lead" role="status">Cargando publicación…</p>}
        {!loading && post && (
          <>
            <article className="thread-post">
              <div className="forum-post-meta">
                <ProfileAvatar userId={post.autor.id} nombre={post.autor.nombre} onUnauthorized={onUnauthorized} className="avatar-medium" />
                <a className="forum-author-link" href={`#/perfil/${post.autor.id}`} onClick={(event) => { event.preventDefault(); onGoProfile(post.autor.id) }}>{post.autor.nombre}</a>
                <span className="forum-type">{post.tipo}</span>
                <time dateTime={post.fecha}>{formatDate(post.fecha)}</time>
              </div>
              {editing ? (
                <form className="thread-edit-form" onSubmit={saveEdit}>
                  <label className="field"><span className="field-label">Título</span><input className="field-input" required maxLength={150} value={editForm.titulo} onChange={(event) => setEditForm({ ...editForm, titulo: event.target.value })} /></label>
                  <label className="field"><span className="field-label">Tema</span><select className="field-input" value={editForm.tipo} onChange={(event) => setEditForm({ ...editForm, tipo: event.target.value })}>{TYPES.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
                  <label className="field"><span className="field-label">Contenido</span><textarea className="field-input forum-textarea" required maxLength={5000} value={editForm.contenido} onChange={(event) => setEditForm({ ...editForm, contenido: event.target.value })} /></label>
                  <div className="thread-actions"><button className="submit-btn" disabled={saving}>{saving ? 'Guardando…' : 'Guardar cambios'}</button><button className="moto-cancel" type="button" onClick={() => setEditing(false)}>Cancelar</button></div>
                </form>
              ) : (
                <>
                  <h1 className="thread-title">{post.titulo}</h1>
                  <p className="thread-content">{post.contenido}</p>
                  {(isAuthor || canDelete) && <div className="thread-actions">
                    {isAuthor && <button className="moto-action" type="button" onClick={() => setEditing(true)}>Editar</button>}
                    {canDelete && <button className="moto-action moto-delete" type="button" onClick={deletePost}>Borrar</button>}
                  </div>}
                </>
              )}
            </article>

            <section className="thread-replies" aria-labelledby="replies-heading">
              <h2 id="replies-heading">Respuestas <span>{post.respuestas.length}</span></h2>
              {post.respuestas.map((item) => {
                const canDeleteReply = String(usuario.id) === String(item.autor.id) || usuario.rol === 'admin'
                return (
                  <article className="thread-reply" key={item.id}>
                    <div className="thread-reply-heading">
                      <ProfileAvatar userId={item.autor.id} nombre={item.autor.nombre} onUnauthorized={onUnauthorized} className="avatar-small" />
                      <a className="forum-author-link" href={`#/perfil/${item.autor.id}`} onClick={(event) => { event.preventDefault(); onGoProfile(item.autor.id) }}>{item.autor.nombre}</a>
                      <time dateTime={item.fecha}>{formatDate(item.fecha)}</time>
                    </div>
                    <p className="thread-content">{item.contenido}</p>
                    {canDeleteReply && <button className="moto-action moto-delete" type="button" onClick={() => deleteReply(item.id)}>Borrar respuesta</button>}
                  </article>
                )
              })}
              <form className="reply-form" onSubmit={submitReply}>
                <label className="field"><span className="field-label">Tu respuesta</span><textarea className="field-input forum-textarea" required maxLength={1000} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Suma algo útil a la conversación…" /></label>
                <div className="reply-form-footer"><span>{reply.length}/1000</span><button className="submit-btn" disabled={replying}>{replying ? 'Enviando…' : 'Responder'}</button></div>
              </form>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
