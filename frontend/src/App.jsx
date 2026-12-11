import { useEffect, useState } from 'react'
import './App.css'
import LoginPage from './pages/auth/LoginPage.jsx'
import RegisterPage from './pages/auth/RegisterPage.jsx'
import PatientHomePage from './pages/patient/PatientHomePage.jsx'
import ProfessionalHomePage from './pages/professional/ProfessionalHomePage.jsx'
import AdminHomePage from './pages/admin/AdminHomePage.jsx'
import { loadPublicCatalog } from './services/public.js'

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="M4.5 10h11m-4.5-4.5L15.5 10 11 14.5" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <rect x="4.25" y="8.5" width="11.5" height="8" rx="2" />
      <path d="M6.75 8.5V6a3.25 3.25 0 0 1 6.5 0v2.5m-3.25 3v2" />
    </svg>
  )
}

function MandalaIcon() {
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

function MandalaIllustration() {
  const outerPetals = Array.from({ length: 16 }, (_, index) => index * 22.5)
  const innerPetals = Array.from({ length: 8 }, (_, index) => index * 45)

  return (
    <svg className="mandala-art" viewBox="0 0 460 430" fill="none" aria-hidden="true">
      <g transform="translate(275 207)">
        <circle r="151" />
        <circle r="137" />
        {outerPetals.map((angle) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path d="M0-36c25-25 25-66 0-99-25 33-25 74 0 99Z" />
          </g>
        ))}
        <circle r="99" />
        {innerPetals.map((angle) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path d="M0-19c17-17 17-44 0-66-17 22-17 49 0 66Z" />
          </g>
        ))}
        <circle r="25" />
        <circle r="10" />
      </g>
    </svg>
  )
}

function App() {
  const [publicCatalog, setPublicCatalog] = useState(null)
  const [catalogError, setCatalogError] = useState('')
  const userType = window.sessionStorage.getItem('essence.userType')
  const groupName = window.sessionStorage.getItem('essence.groupName') || ''
  const homeRole = userType === 'patient'
    ? 'patient'
    : userType === 'professional'
      ? 'professional'
      : /admin|administrador/i.test(groupName)
        ? 'admin'
        : null
  const isPublicHome = !['/login', '/register', '/patient', '/professional', '/admin'].includes(window.location.pathname) &&
    !(window.location.pathname === '/home' && homeRole)

  useEffect(() => {
    if (!isPublicHome) return undefined

    let active = true
    loadPublicCatalog()
      .then((catalog) => {
        if (active) setPublicCatalog(catalog)
      })
      .catch((loadError) => {
        if (active) setCatalogError(loadError.message)
      })

    return () => {
      active = false
    }
  }, [isPublicHome])

  if (window.location.pathname === '/login') {
    return <LoginPage />
  }

  if (window.location.pathname === '/register') {
    return <RegisterPage />
  }

  if (window.location.pathname === '/patient') {
    return <PatientHomePage />
  }

  if (window.location.pathname === '/professional') {
    return <ProfessionalHomePage />
  }

  if (window.location.pathname === '/admin') {
    return <AdminHomePage />
  }

  if (window.location.pathname === '/home') {
    if (homeRole === 'patient') {
      const initialBookingSpecialtyId = new URLSearchParams(window.location.search).get('bookSpecialty')
      const initialPaymentResult = new URLSearchParams(window.location.search).get('paymentResult')
      return (
        <PatientHomePage
          initialBookingSpecialtyId={initialBookingSpecialtyId}
          initialPaymentResult={initialPaymentResult}
        />
      )
    }
    if (homeRole === 'professional') return <ProfessionalHomePage />
    if (homeRole === 'admin') return <AdminHomePage />
  }

  const homeHref = window.sessionStorage.getItem('essence.accessToken') ? '/home' : '#inicio'

  return (
    <div className="spa-site">
      <header className="site-header">
        <nav className="navbar navbar-expand-lg container spa-container" aria-label="Navegación principal">
          <a className="navbar-brand spa-brand" href={homeHref} aria-label="Essence Beauty and Relax, inicio">
            <span className="brand-mark">
              <MandalaIcon />
            </span>
            <span>
              <span className="brand-name">essence</span>
              <span className="brand-caption">BEAUTY &amp; RELAX</span>
            </span>
          </a>

          <div className="d-flex align-items-center gap-3 ms-auto">
            <div className="spa-nav-links d-none d-md-flex align-items-center gap-4">
              <a href="#tratamientos">Tratamientos</a>
              <a href="#nosotros">El espacio</a>
            </div>
            <a className="btn btn-spa-outline btn-sm px-3 px-sm-4" href="/login">
              Iniciar sesión
            </a>
          </div>
        </nav>
      </header>

      <main>
        <section className="spa-hero" id="inicio">
          <div className="container spa-container">
            <div className="row align-items-center g-5">
              <div className="col-lg-6">
                <p className="eyebrow">
                  <span className="eyebrow-dot" />
                  TU ESPACIO DE BIENESTAR
                </p>
                <h1 className="hero-title">
                  Un momento para vos.
                  <span>Una nueva forma de sentirte bien.</span>
                </h1>
                <p className="hero-copy">
                  En Essence, belleza y bienestar se encuentran. Descubrí
                  tratamientos pensados para cuidarte por dentro y por fuera.
                </p>
                <div className="d-flex flex-wrap align-items-center gap-3 hero-actions">
                  <a className="btn btn-spa-primary" href="/login">
                    Iniciar sesión <ArrowIcon />
                  </a>
                  <a className="btn btn-spa-text" href="#tratamientos">
                    Explorar tratamientos <ArrowIcon />
                  </a>
                </div>
                <div className="booking-notice" role="note">
                  <span className="notice-icon">
                    <LockIcon />
                  </span>
                  <span>
                    Para agendar un turno, <strong>necesitás iniciar sesión.</strong>
                  </span>
                </div>
              </div>

              <div className="col-lg-6">
                <div className="hero-art" id="nosotros" aria-label="Un espacio sereno para cuidarte">
                  <div className="art-sun" />
                  <div className="art-circle art-circle-one" />
                  <div className="art-circle art-circle-two" />
                  <MandalaIllustration />
                  <div className="art-wordmark">
                    <span>PAUSA</span>
                    <span>RESPIRÁ</span>
                    <span>RENOVÁ</span>
                  </div>
                  <div className="floating-note">
                    <span className="floating-note-icon"><MandalaIcon /></span>
                    <span>
                      <strong>Tu bienestar</strong>
                      <small>empieza con un momento</small>
                    </span>
                  </div>
                  <span className="art-label">BELLEZA CONSCIENTE · BIENESTAR REAL</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="treatments-section" id="tratamientos">
          <div className="container spa-container">
            <div className="section-intro">
              <p className="eyebrow">CUIDARTE, A TU MANERA</p>
              <div className="section-heading-row">
                <h2 className="section-heading">
                  Todo lo que necesitás para <span>sentirte bien.</span>
                </h2>
                <p className="section-description">
                  Explorá nuestras especialidades y los servicios que tenemos para vos.
                </p>
              </div>
            </div>

            <div className="row g-4">
              {catalogError ? (
                <p className="catalog-feedback is-error" role="alert">{catalogError}</p>
              ) : !publicCatalog ? (
                <p className="catalog-feedback" role="status">Cargando especialidades...</p>
              ) : publicCatalog.specialties.length === 0 ? (
                <p className="catalog-feedback">Todavía no hay especialidades disponibles.</p>
              ) : publicCatalog.specialties.map((specialty, index) => {
                const serviceTags = publicCatalog.services
                  .filter((service) => service.specialty_id === specialty.specialty_id)
                  .slice(0, 5)
                const canBook = publicCatalog.bookable_specialty_ids?.includes(specialty.specialty_id)
                return (
                <div className="col-md-6 col-lg-4" key={specialty.specialty_id}>
                  <article className="card treatment-card h-100">
                    {specialty.image_url && (
                      <div className="treatment-card-image">
                        <img alt="" src={specialty.image_url} />
                      </div>
                    )}
                    <div className="card-body">
                      <div className="treatment-card-top">
                        <span className="treatment-number">{String(index + 1).padStart(2, '0')}</span>
                        <span className="treatment-category">Especialidad</span>
                      </div>
                      <h3>{specialty.name}</h3>
                      <p className="treatment-description">{specialty.description || `Conocé los servicios de ${specialty.name}.`}</p>
                      <div className="treatment-tags">
                        {serviceTags.map((service) => (
                          <span className="treatment-tag" key={service.service_id}>{service.name}</span>
                        ))}
                      </div>
                      {canBook ? (
                        <a className="treatment-link" href={`/login?specialty=${specialty.specialty_id}`}>
                          Agendar un turno <ArrowIcon />
                        </a>
                      ) : (
                        <span aria-disabled="true" className="treatment-link is-disabled">
                          Sin servicios disponibles para reservar
                        </span>
                      )}
                    </div>
                  </article>
                </div>
                )
              })}
            </div>

            <aside className="login-callout">
              <div>
                <span className="callout-kicker">TU PRÓXIMO MOMENTO EMPIEZA AQUÍ</span>
                <h2>Regalate tiempo para vos.</h2>
                <p>Iniciá sesión para ver opciones y agendar tu próximo turno.</p>
              </div>
              <a className="btn btn-spa-light" href="/login">
                Iniciar sesión <ArrowIcon />
              </a>
            </aside>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container spa-container d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2">
          <span className="footer-brand">essence <span>BEAUTY &amp; RELAX</span></span>
          <span>Un espacio para cuidarte, todos los días.</span>
        </div>
      </footer>
    </div>
  )
}

export default App
