import { useEffect, useState } from 'react'
import { fetchConAuth } from '../api/fetchConAuth'
import { reducirFoto } from '../api/reducirFoto'

// Con `editable` deja poner o cambiar la foto. Sin foto y sin `editable` no ocupa espacio.
export function FotoMoto({ moto, editable = false, onUnauthorized }) {
  const [url, setUrl] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [version, setVersion] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const nombre = `${moto.marca} ${moto.modelo}`

  useEffect(() => {
    let active = true
    let objectUrl
    async function load() {
      try {
        const response = await fetchConAuth(`/motos/${moto.id}/foto`, {}, onUnauthorized)
        if (response.ok) {
          objectUrl = URL.createObjectURL(await response.blob())
          if (active) setUrl(objectUrl)
        }
      } catch {
        // Sin conexión se muestra el espacio vacío.
      } finally {
        if (active) setLoaded(true)
      }
    }
    load()
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [moto.id, version, onUnauthorized])

  async function handleChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    setSaving(true)
    try {
      const data = new FormData()
      data.append('foto', await reducirFoto(file))
      const response = await fetchConAuth(`/motos/${moto.id}/foto`, { method: 'PUT', body: data }, onUnauthorized)
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error || 'No se pudo guardar la foto.')
      setVersion((current) => current + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  if (!editable) return url ? <img className="foto-moto-fondo" src={url} alt={`Tu ${nombre}`} /> : null

  return (
    <div className="foto-moto-wrap">
      <label className={`foto-moto${url ? ' has-foto' : ''}${saving ? ' is-saving' : ''}`}>
        {url && <img src={url} alt={`Tu ${nombre}`} />}
        <span className="foto-moto-texto">
          {saving ? 'Subiendo…' : url ? 'Cambiar foto' : loaded ? 'Poner una foto' : ''}
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label={`${url ? 'Cambiar' : 'Poner'} foto de la ${nombre}`}
          disabled={saving}
          onChange={handleChange}
        />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}
