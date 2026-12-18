import { useState } from 'react'
import llantasImg from '../assets/llantas.png'
import { BrandMark } from '../components/BrandMark'

export function LoginPage({ onBackToHome, onGoToRegister, onLoginSuccess }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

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
      const response = await fetch(`${import.meta.env.VITE_API_URL}/login`, {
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
      setPassword('')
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
      <div className="moto-texture" aria-hidden="true">
        <img src={llantasImg} alt="" className="moto-texture-img" />
      </div>

      <div className="login-layout">
        <section className="intro-col" aria-label="Presentación de Controll">
          <button type="button" className="back-link" onClick={onBackToHome}>
            Volver al inicio
          </button>

          <div className="login-brand-wrap">
            <BrandMark />
          </div>

          <h1 className="hero-title">
            Ten todo bajo <span className="hero-title-accent">control.</span>
          </h1>

          <p className="hero-copy">
            Registra mantenimientos, controla tus gastos y anticipa lo que
            necesita cada uno de tus vehículos.
          </p>
        </section>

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
