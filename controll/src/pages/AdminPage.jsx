import { useEffect, useState } from 'react'
import { BrandMark } from '../components/BrandMark'
import { fetchConAuth } from '../api/fetchConAuth'

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible'
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(date)
}

export function AdminPage({ onBack, onLogout, onUnauthorized }) {
  const [usuarios, setUsuarios] = useState([])
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)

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

  return (
    <div className="home-page">
      <header className="site-header">
        <div className="container account-header">
          <BrandMark />
          <div className="account-actions">
            <button type="button" className="account-admin-link" onClick={onBack}>
              Mi cuenta
            </button>
            <button type="button" className="header-login-btn" onClick={onLogout}>
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="container admin-main">
        <h1 className="section-title">Usuarios</h1>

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
                {usuarios.map((usuario) => (
                  <tr key={usuario.id}>
                    <td>{usuario.nombre}</td>
                    <td>{usuario.correo}</td>
                    <td>{usuario.rol}</td>
                    <td>{formatDate(usuario.creado_en)}</td>
                  </tr>
                ))}
                {usuarios.length === 0 && (
                  <tr>
                    <td colSpan="4">No hay usuarios registrados.</td>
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
