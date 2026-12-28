import { useEffect, useState } from 'react'
import { BrandMark } from '../components/BrandMark'
import { fetchConAuth } from '../api/fetchConAuth'

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible'
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(date)
}

export function AdminPage({ onExit, onUnauthorized }) {
  const [usuarios, setUsuarios] = useState([])
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')

  useEffect(() => {
    let active = true

    async function loadUsers() {
      try {
        const response = await fetchConAuth('/admin/usuarios', {}, onUnauthorized)
        const result = await response.json().catch(() => null)
        if (!response.ok) {
          throw new Error(result?.error || 'No se pudo cargar la lista de usuarios.')
        }
        if (active) setUsuarios(result)
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setIsLoading(false)
      }
    }

    loadUsers()
    return () => {
      active = false
    }
  }, [onUnauthorized])

  const texto = busqueda.trim().toLowerCase()
  const visibles = usuarios.filter((usuario) => `${usuario.nombre} ${usuario.correo}`.toLowerCase().includes(texto))

  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container account-header">
          <BrandMark />
          <div className="admin-salida">
            <p>Modo administrador</p>
            <button type="button" className="secondary-btn" onClick={onExit}>Salir de este modo</button>
          </div>
        </div>
      </header>

      <main className="container admin-main">
        <div className="cuentas-titulo">
          <div>
            <h1 className="section-title">Usuarios</h1>
            {!isLoading && !error && <p className="section-lead">{usuarios.length === 1 ? '1 persona registrada' : `${usuarios.length} personas registradas`}</p>}
          </div>
          <input className="field-input admin-buscar" type="search" value={busqueda} onChange={(event) => setBusqueda(event.target.value)} placeholder="Buscar por nombre o correo" aria-label="Buscar usuarios" />
        </div>

        {isLoading && <p className="section-lead" role="status">Cargando usuarios…</p>}
        {error && <p className="form-error" role="alert">{error}</p>}

        {!isLoading && !error && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Rol</th>
                  <th scope="col">Fecha de registro</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((usuario) => (
                  <tr key={usuario.id}>
                    <td>{usuario.nombre}</td>
                    <td>{usuario.correo}</td>
                    <td>{usuario.rol}</td>
                    <td>{formatDate(usuario.creado_en)}</td>
                  </tr>
                ))}
                {visibles.length === 0 && (
                  <tr>
                    <td colSpan="4">{texto ? 'Nadie coincide con esa búsqueda.' : 'No hay usuarios registrados.'}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  )
}
