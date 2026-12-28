import { useState } from 'react'
import { API_URL } from '../api/fetchConAuth'
import { AccesoVisual } from '../components/AccesoVisual'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function RegisterPage({ onBackToHome, onRegistered }) {
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pulso, setPulso] = useState(0)

  const pasos = [
    { listo: Boolean(nombre.trim()), mensaje: 'Escribe tu nombre para arrancar' },
    { listo: EMAIL_PATTERN.test(correo.trim()), mensaje: 'Ahora tu correo' },
    { listo: contrasena.length >= 8, mensaje: 'Una contraseña de 8 caracteres o más' },
    { listo: Boolean(confirmacion) && contrasena === confirmacion, mensaje: 'Repite la contraseña' },
  ]
  const avance = pasos.filter((paso) => paso.listo).length / pasos.length
  const mensaje = isSubmitting ? 'Creando tu cuenta…' : pasos.find((paso) => !paso.listo)?.mensaje || 'Todo listo, dale'

  const confirmationMessage = error?.field === 'confirmacion'
    ? error.message
    : confirmacion && contrasena !== confirmacion
      ? 'Las contraseñas no coinciden'
      : null

  async function handleSubmit(event) {
    event.preventDefault()

    const nombreLimpio = nombre.trim()
    const correoLimpio = correo.trim()

    if (!nombreLimpio) {
      setError({ field: 'nombre', message: 'Escribe tu nombre.' })
      return
    }
    if (!correoLimpio) {
      setError({ field: 'correo', message: 'Escribe tu correo electrónico.' })
      return
    }
    if (!EMAIL_PATTERN.test(correoLimpio)) {
      setError({ field: 'correo', message: 'Escribe un correo válido.' })
      return
    }
    if (!contrasena) {
      setError({ field: 'contrasena', message: 'Escribe una contraseña.' })
      return
    }
    if (contrasena.length < 8) {
      setError({ field: 'contrasena', message: 'Usa al menos 8 caracteres.' })
      return
    }
    if (!confirmacion) {
      setError({ field: 'confirmacion', message: 'Confirma tu contraseña.' })
      return
    }
    if (contrasena !== confirmacion) {
      setError({ field: 'confirmacion', message: 'Las contraseñas no coinciden.' })
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      const response = await fetch(`${API_URL}/registro`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombreLimpio,
          correo: correoLimpio,
          contrasena,
        }),
      })
      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.error || 'No se pudo crear la cuenta. Inténtalo de nuevo.')
      }

      // Deja que la aguja llegue al fondo antes de cambiar de página.
      await new Promise((resolve) => { window.setTimeout(resolve, 700) })
      onRegistered()
    } catch (requestError) {
      setError({
        field: null,
        message: requestError.message || 'No se pudo conectar con el servidor.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  function updateField(setter) {
    return (event) => {
      setter(event.target.value)
      setPulso((value) => value + 1)
      if (error) setError(null)
    }
  }

  return (
    <main className="login-page">
      <AccesoVisual titulo="Empieza a llevar la cuenta." onBackToHome={onBackToHome} avance={avance} pulso={pulso} acelerando={isSubmitting} mensaje={mensaje} />

      <div className="acceso-form">
        <section className="form-col" aria-label="Crear una cuenta">
          <h2 className="form-heading">Crear cuenta</h2>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label className="field-label" htmlFor="register-name">Nombre</label>
              <input
                id="register-name"
                name="nombre"
                type="text"
                className="field-input"
                placeholder="Tu nombre"
                autoComplete="name"
                value={nombre}
                onChange={updateField(setNombre)}
                aria-invalid={error?.field === 'nombre'}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="register-email">Correo electrónico</label>
              <input
                id="register-email"
                name="correo"
                type="email"
                className="field-input"
                placeholder="nombre@correo.com"
                autoComplete="email"
                value={correo}
                onChange={updateField(setCorreo)}
                aria-invalid={error?.field === 'correo'}
                required
              />
            </div>

            <div className="field">
              <div className="field-head">
                <label className="field-label" htmlFor="register-password">Contraseña</label>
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
                id="register-password"
                name="contrasena"
                type={showPassword ? 'text' : 'password'}
                className="field-input"
                autoComplete="new-password"
                value={contrasena}
                onChange={updateField(setContrasena)}
                aria-invalid={error?.field === 'contrasena'}
                required
              />
            </div>

            <div className="field">
              <div className="field-head">
                <label className="field-label" htmlFor="register-confirmation">Confirmar contraseña</label>
                <button
                  type="button"
                  className="field-toggle"
                  onClick={() => setShowConfirmation((visible) => !visible)}
                  aria-pressed={showConfirmation}
                >
                  {showConfirmation ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              <input
                id="register-confirmation"
                name="confirmacion"
                type={showConfirmation ? 'text' : 'password'}
                className="field-input"
                autoComplete="new-password"
                value={confirmacion}
                onChange={updateField(setConfirmacion)}
                aria-invalid={Boolean(confirmationMessage)}
                aria-describedby={confirmationMessage ? 'confirmation-error' : undefined}
                required
              />
              {confirmationMessage && (
                <p id="confirmation-error" className="form-error" role="alert">
                  {confirmationMessage}
                </p>
              )}
            </div>

            {error && error.field !== 'confirmacion' && (
              <p className="form-error" role="alert">{error.message}</p>
            )}

            <button type="submit" className="submit-btn" disabled={isSubmitting}>
              {isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}
            </button>
          </form>

          <p className="register-login-link">
            ¿Ya tienes cuenta? <a href="#/login">Inicia sesión</a>
          </p>
        </section>
      </div>
    </main>
  )
}
