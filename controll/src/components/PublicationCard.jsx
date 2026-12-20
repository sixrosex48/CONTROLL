import { ProfileAvatar } from './ProfileAvatar'

const TYPE_LABELS = { moto: 'Moto', rodada: 'Rodada', venta: 'Venta', general: 'General' }

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible'
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function PublicationCard({ publication, onOpen, onProfile, onUnauthorized }) {
  return (
    <article className="forum-post-card">
      <div className="forum-post-meta">
        <ProfileAvatar userId={publication.autor.id} nombre={publication.autor.nombre} onUnauthorized={onUnauthorized} className="avatar-small" />
        <a className="forum-author-link" href={`#/perfil/${publication.autor.id}`} onClick={(event) => { event.preventDefault(); onProfile(publication.autor.id) }}>
          {publication.autor.nombre}
        </a>
        <span className="forum-type">{TYPE_LABELS[publication.tipo] || publication.tipo}</span>
        <time dateTime={publication.fecha}>{formatDate(publication.fecha)}</time>
      </div>
      <h2 className="forum-card-title">
        <a href={`#/publicacion/${publication.id}`} onClick={(event) => { event.preventDefault(); onOpen(publication.id) }}>{publication.titulo}</a>
      </h2>
      <p className="forum-card-excerpt">{publication.extracto}</p>
    </article>
  )
}
