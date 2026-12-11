import { useCallback, useEffect, useRef, useState } from 'react'
import {
  loginWithGoogle,
  loginWithPassword,
  registerWithGoogle,
  registerWithPassword,
} from '../../services/auth.js'

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

function MandalaMark() {
  const petals = Array.from({ length: 8 }, (_, index) => index * 45)

  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="11.5" />
      {petals.map((angle) => (
        <g key={angle} transform={`rotate(${angle} 16 16)`}>
          <path d="M16 3.5c3 3.2 3 6.4 0 9.5-3-3.1-3-6.3 0-9.5Z" />
        </g>
      ))}
      <circle cx="16" cy="16" r="2" />
    </svg>
  )
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18">
      <path fill="#4285F4" d="M17.64 9.2c0-.63-.06-1.24-.16-1.82H9v3.44h4.84a4.14 4.14 0 0 1-1.8 2.71v2.23h2.92c1.71-1.58 2.68-3.9 2.68-6.56Z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.81 5.96-2.2l-2.92-2.27c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18Z" />
      <path fill="#FBBC05" d="M3.97 10.68A5.4 5.4 0 0 1 3.69 9c0-.58.1-1.15.28-1.68V4.99H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.01l3.01-2.33Z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.43 1.35L15 2.36A8.6 8.6 0 0 0 9 0 9 9 0 0 0 .96 4.99l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z" />
    </svg>
  )
}

function FormField({
  autoComplete,
  className = '',
  id,
  label,
  max,
  maxLength,
  minLength,
  name,
  onChange,
  readOnly = false,
  required = true,
  type = 'text',
  value,
}) {
  return (
    <div className={`mb-3 ${className}`}>
      <label className="form-label" htmlFor={id}>{label}</label>
      <input
        autoComplete={autoComplete}
        className="form-control"
        id={id}
        max={max}
        maxLength={maxLength}
        minLength={minLength}
        name={name}
        onChange={onChange}
        readOnly={readOnly}
        required={required}
        type={type}
        value={value}
      />
    </div>
  )
}

function LoginPage({ initialMode = 'login' }) {
  const googleButton = useRef(null)
  const [mode, setMode] = useState(initialMode)
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    document_number: '',
    address: '',
    birth_date: '',
    username: '',
    password: '',
    passwordConfirmation: '',
  })
  const [googleCredential, setGoogleCredential] = useState('')
  const [error, setError] = useState('')
  const [googleError, setGoogleError] = useState('')
  const [loading, setLoading] = useState(false)
  const [signedInUser, setSignedInUser] = useState('')

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const changeMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setGoogleError('')
    setGoogleCredential('')
  }

  const finishLogin = useCallback((result) => {
    window.sessionStorage.setItem('essence.accessToken', result.accessToken)
    window.sessionStorage.setItem('essence.userType', result.user.person_type || '')
    window.sessionStorage.setItem('essence.groupName', result.user.group_name || '')
    window.sessionStorage.setItem('essence.displayName', result.user.displayName || result.user.username)
    setSignedInUser(result.user.displayName || result.user.username)
    setError('')
    setGoogleError('')
    const specialtyId = Number(new URLSearchParams(window.location.search).get('specialty'))
    const bookingTarget = result.user.person_type === 'patient' &&
      Number.isSafeInteger(specialtyId) &&
      specialtyId > 0
      ? `/home?bookSpecialty=${specialtyId}`
      : '/home'
    window.location.assign(bookingTarget)
  }, [])

  const handleGoogleCredential = useCallback(async (credential) => {
    setLoading(true)
    setError('')
    setGoogleError('')

    try {
      const result = await loginWithGoogle(credential)

      if (result.registrationRequired) {
        setGoogleCredential(credential)
        setForm((current) => ({
          ...current,
          first_name: result.profile.first_name,
          last_name: result.profile.last_name,
          email: result.profile.email,
        }))
        setMode('google-register')
        return
      }

      finishLogin(result)
    } catch (loginError) {
      setGoogleError(
        loginError instanceof TypeError
          ? 'No se pudo conectar con el servidor. Verificá que el backend esté en funcionamiento.'
          : loginError.message,
      )
    } finally {
      setLoading(false)
    }
  }, [finishLogin])

  useEffect(() => {
    if (!googleClientId) return undefined

    let active = true
    const buttonElement = googleButton.current
    let script = document.getElementById('google-identity-services')

    const renderGoogleButton = () => {
      if (!active || !window.google?.accounts?.id || !buttonElement) return

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (response) => {
          if (response.credential) {
            void handleGoogleCredential(response.credential)
          } else {
            setGoogleError('Google no devolvió una credencial válida.')
          }
        },
      })
      window.google.accounts.id.renderButton(buttonElement, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: Math.min(340, buttonElement.clientWidth || 340),
        locale: 'es',
      })
    }

    const handleScriptError = () => {
      if (active) setGoogleError('No se pudo cargar el servicio de acceso de Google.')
    }

    if (window.google?.accounts?.id) {
      renderGoogleButton()
    } else {
      if (!script) {
        script = document.createElement('script')
        script.id = 'google-identity-services'
        script.src = 'https://accounts.google.com/gsi/client'
        script.async = true
        script.defer = true
        document.head.appendChild(script)
      }

      script.addEventListener('load', renderGoogleButton)
      script.addEventListener('error', handleScriptError, { once: true })
    }

    return () => {
      active = false
      buttonElement?.replaceChildren()
      script?.removeEventListener('load', renderGoogleButton)
      script?.removeEventListener('error', handleScriptError)
    }
  }, [handleGoogleCredential])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setGoogleError('')

    try {
      if (mode === 'login') {
        finishLogin(await loginWithPassword(form.username, form.password))
      } else if (mode === 'google-register') {
        finishLogin(await registerWithGoogle(googleCredential, form))
      } else {
        if (form.password !== form.passwordConfirmation) {
          setError('Las contraseñas no coinciden.')
          return
        }

        const registration = { ...form }
        delete registration.passwordConfirmation
        finishLogin(await registerWithPassword(registration))
      }
    } catch (loginError) {
      setError(
        loginError instanceof TypeError
          ? 'No se pudo conectar con el servidor. Verificá que el backend esté en funcionamiento.'
          : loginError.message,
      )
    } finally {
      setLoading(false)
    }
  }

  const isRegistering = mode !== 'login'
  const isGoogleRegistration = mode === 'google-register'
  return (
    <main className="login-page">
      <div className="container login-container">
        <a className="login-back-link" href="/">
          <span aria-hidden="true">←</span> Volver al inicio
        </a>

        <div className="row g-0 login-card">
          <section className="col-lg-6 login-panel" aria-labelledby="login-title">
            <a className="login-brand" href="/" aria-label="Essence Beauty & Relax, inicio">
              <span className="login-brand-mark"><MandalaMark /></span>
              <span>
                <span className="login-brand-name">essence</span>
                <span className="login-brand-caption">BEAUTY &amp; RELAX</span>
              </span>
            </a>

            {signedInUser ? (
              <div className="login-success" role="status">
                <span className="login-success-mark"><MandalaMark /></span>
                <p className="login-kicker">ACCESO CONFIRMADO</p>
                <h1 id="login-title">¡Qué bueno tenerte, {signedInUser}!</h1>
                <p>Tu sesión está iniciada. Ya podés continuar para descubrir y agendar tus tratamientos.</p>
                <a className="btn btn-spa-primary login-submit" href="/home">
                  Ir al inicio <span aria-hidden="true">→</span>
                </a>
              </div>
            ) : (
              <div className="auth-content">
                <div className="login-heading">
                  <p className="login-kicker">
                    {isGoogleRegistration ? 'UN ÚLTIMO PASO' : 'TU MOMENTO EMPIEZA AQUÍ'}
                  </p>
                  <h1 id="login-title">
                    {isGoogleRegistration
                      ? 'Completá tu perfil.'
                      : isRegistering
                        ? 'Creá tu cuenta.'
                        : 'Qué lindo verte.'}
                  </h1>
                  <p>
                    {isGoogleRegistration
                      ? 'Ya tenemos tu nombre y email de Google. Completá estos datos para crear tu cuenta de paciente.'
                      : isRegistering
                        ? 'Registrate para descubrir tratamientos y pedir tus turnos.'
                        : 'Iniciá sesión para agendar tus turnos.'}
                  </p>
                </div>

                <div className={isGoogleRegistration ? 'google-login-area d-none' : 'google-login-area'}>
                  {googleClientId ? (
                    <div className={loading ? 'google-button-slot is-loading' : 'google-button-slot'} ref={googleButton} />
                  ) : (
                    <button className="google-login-fallback" type="button" disabled>
                      <GoogleMark />
                      Continuar con Google
                    </button>
                  )}
                  {!googleClientId && (
                    <p className="login-config-hint">
                      El acceso Google estará disponible cuando se configure el cliente OAuth.
                    </p>
                  )}
                  {googleError && <p className="login-error mt-2" role="alert">{googleError}</p>}
                </div>

                <div className={isGoogleRegistration ? 'login-divider d-none' : 'login-divider'}>
                  <span>{mode === 'login' ? 'o ingresá con tu cuenta' : 'o registrate con tus datos'}</span>
                </div>

                {isGoogleRegistration && (
                  <button
                    className="login-change-mode"
                    onClick={() => changeMode(initialMode)}
                    type="button"
                  >
                    {initialMode === 'register' ? '← Volver al registro' : '← Volver al inicio de sesión'}
                  </button>
                )}

                <form className="login-form" onSubmit={handleSubmit}>
                  {isRegistering && (
                    <>
                      <div className="row gx-3">
                        <FormField
                          className="col-sm-6"
                          id="first_name"
                          label="Nombre"
                          name="first_name"
                          onChange={updateField}
                          readOnly={isGoogleRegistration}
                          value={form.first_name}
                        />
                        <FormField
                          className="col-sm-6"
                          id="last_name"
                          label="Apellido"
                          name="last_name"
                          onChange={updateField}
                          readOnly={isGoogleRegistration}
                          value={form.last_name}
                        />
                      </div>
                      <FormField
                        autoComplete="email"
                        id="email"
                        label="Email"
                        name="email"
                        onChange={updateField}
                        readOnly={isGoogleRegistration}
                        type="email"
                        value={form.email}
                      />
                      <div className="row gx-3">
                        <FormField
                          autoComplete="tel"
                          className="col-sm-6"
                          id="phone"
                          label="Teléfono"
                          name="phone"
                          onChange={updateField}
                          value={form.phone}
                        />
                        <FormField
                          className="col-sm-6"
                          id="document_number"
                          label="Documento"
                          name="document_number"
                          onChange={updateField}
                          value={form.document_number}
                        />
                      </div>
                      <FormField
                        autoComplete="street-address"
                        id="address"
                        label="Domicilio"
                        name="address"
                        onChange={updateField}
                        value={form.address}
                      />
                      <FormField
                        autoComplete="bday"
                        id="birth_date"
                        label="Fecha de nacimiento"
                        max={new Date().toISOString().slice(0, 10)}
                        name="birth_date"
                        onChange={updateField}
                        type="date"
                        value={form.birth_date}
                      />
                    </>
                  )}

                  {mode === 'login' && (
                    <FormField
                      autoComplete="username"
                      id="username"
                      label="Usuario"
                      name="username"
                      onChange={updateField}
                      value={form.username}
                    />
                  )}

                  {mode === 'register' && (
                    <FormField
                      autoComplete="username"
                      id="username"
                      label="Nombre de usuario"
                      name="username"
                      onChange={updateField}
                      value={form.username}
                    />
                  )}

                  {!isGoogleRegistration && (
                    <>
                      <FormField
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        id="password"
                        label="Contraseña"
                        maxLength={128}
                        minLength={mode === 'register' ? 8 : undefined}
                        name="password"
                        onChange={updateField}
                        type="password"
                        value={form.password}
                      />
                      {mode === 'register' && (
                        <FormField
                          autoComplete="new-password"
                          id="passwordConfirmation"
                          label="Repetí la contraseña"
                          name="passwordConfirmation"
                          onChange={updateField}
                          type="password"
                          value={form.passwordConfirmation}
                        />
                      )}
                    </>
                  )}

                  {error && <p className="login-error" role="alert">{error}</p>}

                  <button className="btn btn-spa-primary login-submit" disabled={loading} type="submit">
                    {loading
                      ? 'Procesando…'
                      : isGoogleRegistration
                        ? 'Crear cuenta con Google'
                        : isRegistering
                          ? 'Crear cuenta'
                          : 'Iniciar sesión'}
                    {!loading && <span aria-hidden="true">→</span>}
                  </button>
                </form>

                {!isGoogleRegistration && (
                  <p className="auth-switch">
                    {isRegistering ? (
                      <>¿Ya tienes cuenta? <a href="/login">Inicia sesión aquí</a></>
                    ) : (
                      <>¿No tienes cuenta? <a href="/register">Regístrate aquí</a></>
                    )}
                  </p>
                )}

                <p className="login-booking-note">
                  <span aria-hidden="true">✦</span>
                  Necesitás iniciar sesión para agendar turnos.
                </p>
              </div>
            )}
          </section>

          <aside className="col-lg-6 login-art-panel" aria-label="Bienestar en Essence">
            <div className="login-art-orbit login-art-orbit-one" />
            <div className="login-art-orbit login-art-orbit-two" />
            <div className="login-art-sun" />
            <svg className="login-mandala" viewBox="0 0 400 400" fill="none" aria-hidden="true">
              <g transform="translate(200 200)">
                <circle r="154" />
                <circle r="139" />
                {Array.from({ length: 16 }, (_, index) => (
                  <g key={index} transform={`rotate(${index * 22.5})`}>
                    <path d="M0-35c24-24 24-64 0-96-24 32-24 72 0 96Z" />
                  </g>
                ))}
                <circle r="96" />
                {Array.from({ length: 8 }, (_, index) => (
                  <g key={index} transform={`rotate(${index * 45})`}>
                    <path d="M0-18c16-16 16-42 0-63-16 21-16 47 0 63Z" />
                  </g>
                ))}
                <circle r="24" />
                <circle r="9" />
              </g>
            </svg>
            <div className="login-art-copy">
              <span>PAUSA</span>
              <span>RESPIRÁ</span>
              <span>RENOVÁ</span>
            </div>
            <p className="login-art-caption">UN ESPACIO PARA VOLVER A VOS</p>
          </aside>
        </div>

        <p className="login-footer">Al iniciar sesión aceptás el cuidado de tus datos personales.</p>
      </div>
    </main>
  )
}

export default LoginPage
