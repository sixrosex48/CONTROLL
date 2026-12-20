import { useEffect, useState } from 'react'
import { fetchConAuth } from '../api/fetchConAuth'

export function ProfileAvatar({ userId, nombre, onUnauthorized, className = '' }) {
  const [imageUrl, setImageUrl] = useState(null)
  const initial = nombre?.trim().charAt(0).toLocaleUpperCase('es-CO') || '?'

  useEffect(() => {
    let active = true
    let objectUrl

    async function loadPhoto() {
      try {
        const response = await fetchConAuth(`/usuarios/${userId}/foto`, {}, onUnauthorized)
        if (!response.ok) return
        const blob = await response.blob()
        objectUrl = URL.createObjectURL(blob)
        if (active) setImageUrl(objectUrl)
        else URL.revokeObjectURL(objectUrl)
      } catch {
        // El avatar con inicial queda visible si no hay foto o la red no responde.
      }
    }

    if (userId != null) loadPhoto()
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [userId, onUnauthorized])

  return (
    <span className={`profile-avatar ${className}`} role="img" aria-label={`Foto de ${nombre || 'usuario'}`}>
      {imageUrl
        ? <img src={imageUrl} alt="" />
        : <span aria-hidden="true">{initial}</span>}
    </span>
  )
}
