import { useState } from 'react'
import { API_URL } from '../api/fetchConAuth'
import { AccesoVisual } from '../components/AccesoVisual'

export function LoginPage({ onBackToHome, onGoToRegister, onLoginSuccess }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pulso, setPulso] = useState(0)

  const correoListo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const avance = (correoListo ? 0.5 : 0) + (password ? 0.5 : 0)
  const mensaje = isSubmitting ? 'Entrando…'
    : !correoListo ? 'Escribe tu correo para arrancar'
      : !password ? 'Ahora tu contraseña' : 'Todo listo, dale'

  async function handleSubmit(event) {
    event.preventDefault()

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError({ field: 'email', message: 'Escribe tu correo electrónico.' })
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError({ field: 'email', message: 'Escribe un correo válido.' })
      return
    }
    if (!password) {
      setError({ field: 'password', message: 'Escribe tu contraseña.' })
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: trimmedEmail, contrasena: password }),
      })
      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.error || 'No se pudo iniciar sesión. Inténtalo de nuevo.')
      }
      if (!result?.token || !result?.usuario) {
        throw new Error('La respuesta del servidor no es válida. Inténtalo de nuevo.')
      }

      sessionStorage.setItem('controll_token', result.token)
      // Deja que la aguja llegue al fondo antes de cambiar de página.
      await new Promise((resolve) => { window.setTimeout(resolve, 700) })
      onLoginSuccess(result.usuario)
    } catch (requestError) {
      setError({
        field: null,
        message: requestError.message || 'No se pudo conectar con el servidor.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <AccesoVisual titulo="Ten todo bajo control." onBackToHome={onBackToHome} avance={avance} pulso={pulso} acelerando={isSubmitting} mensaje={mensaje} />

      <div className="acceso-form">
        <section className="form-col" aria-label="Acceso a tu cuenta">
          <h2 className="form-heading">Iniciar sesión</h2>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label className="field-label" htmlFor="email">
                Correo electrónico
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className="field-input"
                placeholder="nombre@correo.com"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setPulso((value) => value + 1)
                  if (error) setError(null)
                }}
                aria-invalid={error?.field === 'email'}
                required
              />
            </div>

            <div className="field">
              <div className="field-head">
                <label className="field-label" htmlFor="password">
                  Contraseña
                </label>
                <button
                  type="button"
                  className="field-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-pressed={showPassword}
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="field-input"
                placeholder="••••••••"
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setPulso((value) => value + 1)
                  if (error) setError(null)
                }}
                aria-invalid={error?.field === 'password'}
                required
              />
            </div>

            {error && <p className="form-error" role="alert">{error.message}</p>}

            <button type="submit" className="submit-btn" disabled={isSubmitting}>
              {isSubmitting ? 'Verificando…' : 'Iniciar sesión'}
            </button>
          </form>

          <p className="register-login-link">
            ¿No tienes cuenta?{' '}
            <button type="button" onClick={onGoToRegister}>Crear una cuenta</button>
          </p>
        </section>
      </div>
    </main>
  )
}
