import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchConAuth } from '../api/fetchConAuth'
import { BrandMark } from '../components/BrandMark'
import { ProfileAvatar } from '../components/ProfileAvatar'
import { SessionNav } from '../components/SessionNav'

async function read(response, fallback) {
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error || fallback)
  return data
}

export function MensajesPage({ usuario, initialUserId, onGoForum, onGoProfile, onGoMotos, onGoAccount, onGoAdmin, onLogout, onUnauthorized }) {
  const [conversations, setConversations] = useState([])
  const [selected, setSelected] = useState(initialUserId || '')
  const [messages, setMessages] = useState([])
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const endRef = useRef(null)

  const load = useCallback(async (withMessages = true) => {
    try {
      const result = await read(await fetchConAuth('/conversaciones', {}, onUnauthorized), 'No se pudieron cargar las conversaciones.')
      const rows = Array.isArray(result) ? result : result.conversaciones || []
      setConversations(rows)
      if (withMessages && selected) {
        const data = await read(await fetchConAuth(`/mensajes/${encodeURIComponent(selected)}?pagina=${page}`, {}, onUnauthorized), 'No se pudo cargar la conversación.')
        setMessages(data.mensajes || [])
        setTotalPages(data.total_paginas || 1)
        setError('')
      }
    } catch (requestError) { setError(requestError.message) }
  }, [onUnauthorized, page, selected])

  useEffect(() => { const first = window.setTimeout(() => load(), 0); const timer = window.setInterval(() => load(), 10000); return () => { window.clearTimeout(first); window.clearInterval(timer) } }, [load])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages])

  async function send(event) {
    event.preventDefault()
    if (!content.trim() || !selected || busy) return
    setBusy(true); setError('')
    try {
      await read(await fetchConAuth('/mensajes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destinatario_id: selected, contenido: content }) }, onUnauthorized), 'No se pudo enviar el mensaje.')
      setContent(''); setPage(1); await load()
    } catch (requestError) { setError(requestError.message) } finally { setBusy(false) }
  }

  const person = conversations.find((item) => String(item.id ?? item.usuario_id) === String(selected)) || (selected ? { id: selected, nombre: 'Nueva conversación' } : null)
  const ordered = [...messages].reverse()

  return <div className="home-page"><header className="site-header"><div className="container account-header"><BrandMark /><SessionNav active="messages" onGoForum={onGoForum} onGoProfile={onGoProfile} onGoMotos={onGoMotos} onGoAccount={onGoAccount} onGoAdmin={onGoAdmin} onLogout={onLogout} /></div></header>
    <main className="container messages-main"><div className="messages-heading"><div><h1 className="section-title">Mensajes</h1><p className="section-lead">Tus conversaciones, en un solo lugar.</p></div><span className="messages-live">Actualiza cada 10 segundos</span></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="messages-layout" aria-label="Mensajes directos"><aside className="conversation-panel"><h2>Conversaciones</h2>{conversations.length === 0 ? <p className="messages-empty">Aún no tienes conversaciones.</p> : conversations.map((item) => { const id = item.id ?? item.usuario_id; return <button type="button" key={id} className={`conversation-row ${String(id) === String(selected) ? 'is-selected' : ''}`} onClick={() => { setPage(1); setMessages([]); setSelected(String(id)); window.history.replaceState(null, '', `#/mensajes/${id}`) }}><ProfileAvatar userId={id} nombre={item.nombre} onUnauthorized={onUnauthorized} /><span className="conversation-copy"><strong>{item.nombre}</strong><span>{item.ultimo_mensaje || item.ultimo_contenido || 'Sin mensajes'}</span></span>{Number(item.no_leidos) > 0 && <span className="unread-badge">{item.no_leidos}</span>}</button> })}</aside>
        <section className="chat-panel" aria-label={person ? `Conversación con ${person.nombre}` : 'Conversación'}>{person ? <><header className="chat-header"><ProfileAvatar userId={person.id ?? person.usuario_id} nombre={person.nombre} onUnauthorized={onUnauthorized} /><div><h2>{person.nombre}</h2>{person.nombre !== 'Nueva conversación' && <button type="button" className="chat-profile-link" onClick={() => onGoProfile(person.id ?? person.usuario_id)}>Ver perfil</button>}</div></header>
          <div className="chat-messages">{page < totalPages && <button className="load-older" type="button" onClick={() => setPage((value) => value + 1)}>Cargar mensajes anteriores</button>}{ordered.length === 0 ? <p className="messages-empty">Inicia la conversación con un mensaje.</p> : ordered.map((item) => <article key={item.id} className={`chat-bubble ${String(item.remitente_id) === String(usuario.id) ? 'is-mine' : 'is-theirs'}`}><p>{item.contenido}</p><time dateTime={item.creado_en}>{new Date(item.creado_en).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}</time></article>)}<div ref={endRef} /></div>
          <form className="message-compose" onSubmit={send}><label className="sr-only" htmlFor="message-content">Escribe un mensaje</label><textarea id="message-content" maxLength={2000} value={content} onChange={(event) => setContent(event.target.value)} placeholder="Escribe un mensaje…"/><div className="compose-footer"><span>{content.length}/2000</span><button className="profile-save-small" type="submit" disabled={busy || !content.trim()}>{busy ? 'Enviando…' : 'Enviar'}</button></div></form>
        </> : <div className="chat-empty"><svg aria-hidden="true" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 5.5h18v13H3z"/><path d="m4 7 8 6 8-6"/></svg><h2>Elige una conversación</h2><p>Selecciona una persona para ver los mensajes.</p></div>}</section>
      </section>
    </main></div>
}
