import { useEffect, useState } from 'react'
import { fetchConAuth } from '../api/fetchConAuth'
import { BrandMark } from '../components/BrandMark'
import { ProfileAvatar } from '../components/ProfileAvatar'
import { PublicationCard } from '../components/PublicationCard'
import { SessionNav } from '../components/SessionNav'

async function readResponse(response, fallback) {
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.error || fallback)
  return result
}

export function PerfilPage({ profileId, usuario, onGoForum, onGoProfile, onGoMyProfile, onGoMotos, onGoAccount, onGoAdmin, onOpenPost, onGoMessages, onLogout, onUnauthorized }) {
  const [profile, setProfile] = useState(null)
  const [feed, setFeed] = useState({ publicaciones: [], total: 0, total_paginas: 0 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [savingDescription, setSavingDescription] = useState(false)
  const [savingPhoto, setSavingPhoto] = useState(false)
  const [description, setDescription] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoVersion, setPhotoVersion] = useState(0)
  const [error, setError] = useState('')

  const isOwnProfile = String(usuario.id) === String(profileId)

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
  }, [photoPreview])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const [profileResponse, feedResponse] = await Promise.all([
          fetchConAuth(`/perfil/${profileId}`, {}, onUnauthorized),
          fetchConAuth(`/publicaciones?usuario_id=${encodeURIComponent(profileId)}&pagina=${page}`, {}, onUnauthorized),
        ])
        const [profileResult, feedResult] = await Promise.all([
          readResponse(profileResponse, 'No se pudo cargar el perfil.'),
          readResponse(feedResponse, 'No se pudieron cargar las publicaciones.'),
        ])
        if (active) {
          setProfile(profileResult)
          setDescription(profileResult.descripcion || '')
          setFeed(feedResult)
          setError('')
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }, 0)
    return () => { active = false; window.clearTimeout(timer) }
  }, [profileId, page, onUnauthorized])

  function handlePhotoChange(event) {
    const file = event.target.files?.[0]
    setError('')
    if (!file) return
    if (file.size > 200 * 1024) {
      setPhotoFile(null)
      setPhotoPreview('')
      setError('La foto supera 200 KB. Elige una imagen más pequeña.')
      event.target.value = ''
      return
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoFile(null)
      setPhotoPreview('')
      setError('Elige una imagen JPG, PNG o WebP. SVG no está permitido.')
      event.target.value = ''
      return
    }
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  async function uploadPhoto(event) {
    event.preventDefault()
    if (!photoFile) return
    setError('')
    setSavingPhoto(true)
    const data = new FormData()
    data.append('foto', photoFile)
    try {
      const response = await fetchConAuth('/perfil/foto', { method: 'PUT', body: data }, onUnauthorized)
      await readResponse(response, 'No se pudo guardar la foto.')
      setPhotoFile(null)
      setPhotoPreview('')
      setPhotoVersion((current) => current + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingPhoto(false)
    }
  }

  async function saveDescription(event) {
    event.preventDefault()
    setError('')
    setSavingDescription(true)
    try {
      const response = await fetchConAuth('/perfil', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ descripcion: description }),
      }, onUnauthorized)
      const result = await readResponse(response, 'No se pudo guardar la descripción.')
      setProfile((current) => ({ ...current, descripcion: result.descripcion }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingDescription(false)
    }
  }

  const totalPages = feed.total_paginas || 1

  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container account-header">
          <BrandMark />
          <SessionNav active={isOwnProfile ? 'profile' : 'profile-public'} onGoForum={onGoForum} onGoProfile={onGoMyProfile} onGoMotos={onGoMotos} onGoAccount={onGoAccount} onGoAdmin={onGoAdmin} onLogout={onLogout} />
        </div>
      </header>
      <main className="container profile-main">
        {error && <p className="form-error profile-error" role="alert">{error}</p>}
        {loading && <p className="section-lead" role="status">Cargando perfil…</p>}
        {!loading && profile && (
          <>
            <section className="profile-header" aria-labelledby="profile-name">
              <div className="profile-identity">
                <div className="profile-photo-wrap">
                  {photoPreview
                    ? <span className="profile-avatar profile-avatar-large"><img src={photoPreview} alt="Vista previa de la foto de perfil" /></span>
                    : <ProfileAvatar key={`${profile.id}-${photoVersion}`} userId={profile.id} nombre={profile.nombre} onUnauthorized={onUnauthorized} className="profile-avatar-large" />}
                </div>
                <div>
                  <h1 className="section-title" id="profile-name">{profile.nombre}</h1>
                  <p className="profile-description">{profile.descripcion || (isOwnProfile ? 'Aún no has agregado una descripción.' : 'Sin descripción.')}</p>
                  <p className="profile-post-count">{profile.publicaciones} publicaciones</p>
                  {!isOwnProfile && <button className="primary-cta profile-message-cta" type="button" onClick={() => onGoMessages(profile.id)}>Enviar mensaje</button>}
                </div>
              </div>
              {isOwnProfile && (
                <div className="profile-edit-tools">
                  <form className="profile-photo-form" onSubmit={uploadPhoto}>
                    <label className="profile-file-label">
                      <span>Cambiar foto</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
                    </label>
                    {photoFile && <><span className="profile-file-name">{photoFile.name}</span><button className="profile-save-small" type="submit" disabled={savingPhoto}>{savingPhoto ? 'Subiendo…' : 'Guardar foto'}</button></>}
                    <p className="profile-help">JPG, PNG o WebP · máximo 200 KB.</p>
                  </form>
                  <form className="profile-description-form" onSubmit={saveDescription}>
                    <label className="field">
                      <span className="field-label">Tu descripción</span>
                      <textarea className="field-input profile-description-input" maxLength={300} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Cuéntale algo a la comunidad…" />
                    </label>
                    <div className="profile-description-footer"><span>{description.length}/300</span><button className="profile-save-small" type="submit" disabled={savingDescription}>{savingDescription ? 'Guardando…' : 'Guardar descripción'}</button></div>
                  </form>
                </div>
              )}
            </section>

            <section className="profile-publications" aria-labelledby="profile-publications-heading">
              <div className="profile-publications-heading">
                <h2 id="profile-publications-heading">{isOwnProfile ? 'Mis publicaciones' : `Publicaciones de ${profile.nombre}`}</h2>
                <button className="account-admin-link" type="button" onClick={onGoForum}>Ir al foro</button>
              </div>
              {feed.publicaciones.length === 0
                ? <p className="forum-empty">Todavía no hay publicaciones.</p>
                : feed.publicaciones.map((publication) => <PublicationCard key={publication.id} publication={publication} onOpen={onOpenPost} onProfile={onGoProfile} onUnauthorized={onUnauthorized} />)}
              {feed.total_paginas > 1 && <nav className="forum-pagination" aria-label="Paginación de publicaciones">
                <button className="secondary-btn" type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Anterior</button>
                <span>Página {page} de {totalPages}</span>
                <button className="secondary-btn" type="button" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)}>Siguiente</button>
              </nav>}
            </section>
          </>
        )}
      </main>
    </div>
  )
}
