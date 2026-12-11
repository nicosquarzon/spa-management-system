import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  changePatientPassword,
  loadAvailableSlots,
  loadBookingCatalog,
  loadPatientDashboard,
  loadServiceProfessionals,
  startAppointmentCheckout,
  startPackageCheckout,
  updatePatientProfile,
} from '../../services/patient.js'
import MandalaIcon from '../../components/MandalaIcon.jsx'
import LogoutConfirmation from '../../components/LogoutConfirmation.jsx'
import './PatientHomePage.css'

const profileFields = [
  { name: 'first_name', label: 'Nombre', autoComplete: 'given-name' },
  { name: 'last_name', label: 'Apellido', autoComplete: 'family-name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'phone', label: 'Teléfono', autoComplete: 'tel' },
  { name: 'document_number', label: 'Documento' },
  { name: 'address', label: 'Domicilio', autoComplete: 'street-address' },
  { name: 'birth_date', label: 'Fecha de nacimiento', type: 'date', autoComplete: 'bday' },
]

const formatDate = (value, options = { day: 'numeric', month: 'long', year: 'numeric' }) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Fecha a confirmar' : new Intl.DateTimeFormat('es-AR', options).format(date)
}

const formatTime = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit' }).format(date)
}

const appointmentDateInput = (value) => {
  if (!value) return ''

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

const todayKey = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const addDays = (date, days) => {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

const localDayStart = (date) => new Date(`${date}T00:00:00`).toISOString()
const localDayEnd = (date) => new Date(`${date}T23:59:59.999`).toISOString()

const profileFormFrom = (profile) => ({
  first_name: profile.first_name || '',
  last_name: profile.last_name || '',
  email: profile.email || '',
  phone: profile.phone || '',
  document_number: profile.document_number || '',
  address: profile.address || '',
  birth_date: appointmentDateInput(profile.birth_date),
  profile_photo: profile.profile_photo || null,
})

const readProfilePhoto = (file) => new Promise((resolve, reject) => {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    reject(new Error('Elegí una imagen JPG, PNG o WebP.'))
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    reject(new Error('La imagen debe pesar menos de 5 MB.'))
    return
  }

  const imageUrl = URL.createObjectURL(file)
  const image = new Image()

  image.onload = () => {
    const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    const context = canvas.getContext('2d')
    if (!context) {
      URL.revokeObjectURL(imageUrl)
      reject(new Error('El navegador no pudo procesar la imagen.'))
      return
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    URL.revokeObjectURL(imageUrl)
    const dataUrl = canvas.toDataURL('image/webp', 0.82)

    if (dataUrl.length > 700_000) {
      reject(new Error('La foto no se pudo reducir lo suficiente. Elegí otra imagen.'))
      return
    }

    resolve(dataUrl)
  }
  image.onerror = () => {
    URL.revokeObjectURL(imageUrl)
    reject(new Error('No se pudo leer la imagen seleccionada.'))
  }
  image.src = imageUrl
})

const requestError = (error) => (
  error instanceof TypeError
    ? 'No se pudo conectar con el servidor. Verificá que el backend esté en funcionamiento.'
    : error.message
)

const paymentReturnMessages = {
  approved: 'Mercado Pago procesó el pago. La reserva se actualizará al recibir la confirmación.',
  failed: 'El pago no fue aprobado. Podés volver a intentarlo desde tu agenda.',
  pending: 'El pago quedó pendiente. La reserva se actualizará cuando Mercado Pago lo confirme.',
}

function AppointmentItem({ appointment, showYear = false }) {
  const professional = appointment.professional
  const professionalName = [professional?.first_name, professional?.last_name].filter(Boolean).join(' ')
  const incompletePayment = appointment.payments?.find((payment) => (
    payment.status !== 'APPROVED' && payment.checkout_url
  ))

  const statusLabel = {
    PENDING: 'Pendiente',
    CONFIRMED: 'Confirmado',
    COMPLETED: 'Completado',
    CANCELLED: 'Cancelado',
  }[appointment.status] || appointment.status

  return (
    <article className="patient-appointment">
      <div className="patient-appointment-date">
        <span>{formatDate(appointment.datetime, {
          day: '2-digit',
          month: 'short',
          ...(showYear ? { year: 'numeric' } : {}),
        })}</span>
        <small>{formatTime(appointment.datetime)}</small>
      </div>
      <div className="patient-appointment-info">
        <h3>{appointment.service?.name || 'Tratamiento'}</h3>
        <p>{professionalName ? `Con ${professionalName}` : 'Essence Beauty & Relax'}</p>
      </div>
      <span className={`patient-status is-${appointment.status?.toLowerCase()}`}>
        {statusLabel}
      </span>
      {incompletePayment && (
        <a
          className="patient-payment-link"
          href={incompletePayment.checkout_url}
          rel="noopener noreferrer"
          target="_blank"
        >
          Completar pago
        </a>
      )}
    </article>
  )
}

function EmptyState({ children }) {
  return <p className="patient-empty-state">{children}</p>
}

function PatientAvatar({ profile, large = false }) {
  const name = `${profile.first_name} ${profile.last_name}`.trim()

  return (
    <span className={`patient-avatar${large ? ' is-large' : ''}`}>
      {profile.profile_photo ? (
        <img alt={`Foto de perfil de ${name}`} src={profile.profile_photo} />
      ) : (
        <span aria-hidden="true">{profile.first_name?.charAt(0) || 'P'}</span>
      )}
    </span>
  )
}

function PatientHomePage({ initialBookingSpecialtyId = null, initialPaymentResult = null }) {
  const token = window.sessionStorage.getItem('essence.accessToken')
  const [profile, setProfile] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [packages, setPackages] = useState([])
  const [activeView, setActiveView] = useState('overview')
  const [editingProfile, setEditingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState(null)
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    password_confirmation: '',
  })
  const [loading, setLoading] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(() => paymentReturnMessages[initialPaymentResult] || '')
  const [bookingStep, setBookingStep] = useState('specialty')
  const [bookingSpecialties, setBookingSpecialties] = useState([])
  const [bookingServices, setBookingServices] = useState([])
  const [bookingPackages, setBookingPackages] = useState([])
  const [bookingProfessionals, setBookingProfessionals] = useState([])
  const [bookingSelectedSpecialty, setBookingSelectedSpecialty] = useState(null)
  const [bookingSelectedService, setBookingSelectedService] = useState(null)
  const [bookingSelectedProfessional, setBookingSelectedProfessional] = useState(null)
  const [bookingSelectedDate, setBookingSelectedDate] = useState(todayKey())
  const [bookingSlots, setBookingSlots] = useState([])
  const [bookingSelectedSlot, setBookingSelectedSlot] = useState(null)
  const [bookingPaymentOption, setBookingPaymentOption] = useState('FULL')
  const [bookingLoading, setBookingLoading] = useState(false)
  const [photoProcessing, setPhotoProcessing] = useState(false)
  const [logoutConfirmation, setLogoutConfirmation] = useState(false)
  const bookingLaunchHandled = useRef(false)

  useEffect(() => {
    if (!token || window.sessionStorage.getItem('essence.userType') !== 'patient') {
      window.location.replace('/login')
      return undefined
    }

    let active = true

    loadPatientDashboard(token)
      .then((data) => {
        if (!active) return
        setProfile(data.profile)
        setProfileForm(profileFormFrom(data.profile))
        setAppointments(data.appointments)
        setPackages(data.packages)
        setCurrentTime(Date.now())
      })
      .catch((loadError) => {
        if (!active) return
        if (loadError.status === 401) {
          window.sessionStorage.removeItem('essence.accessToken')
          window.sessionStorage.removeItem('essence.userType')
          window.location.replace('/login')
          return
        }
        setError(requestError(loadError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token])

  const upcomingAppointments = useMemo(() => {
    return appointments
      .filter((appointment) => (
        ['PENDING', 'CONFIRMED'].includes(appointment.status) &&
        new Date(appointment.datetime).getTime() >= currentTime
      ))
      .sort((first, second) => new Date(first.datetime) - new Date(second.datetime))
  }, [appointments, currentTime])

  const completedAppointments = useMemo(
    () => appointments
      .filter((appointment) => appointment.status === 'COMPLETED')
      .sort((first, second) => new Date(second.datetime) - new Date(first.datetime)),
    [appointments],
  )

  const pastAppointments = useMemo(
    () => appointments
      .filter((appointment) => new Date(appointment.datetime).getTime() < currentTime)
      .sort((first, second) => new Date(second.datetime) - new Date(first.datetime)),
    [appointments, currentTime],
  )

  const openView = useCallback((view) => {
    setActiveView(view)
    setEditingProfile(false)
    setNotice('')
    setError('')
  }, [])

  const openBooking = useCallback(async (specialtyId = null) => {
    openView('booking')
    setBookingLoading(true)
    setBookingSelectedDate(todayKey())
    setBookingStep('specialty')
    setBookingSelectedSpecialty(null)
    setBookingSelectedService(null)
    setBookingSelectedProfessional(null)
    setBookingSelectedSlot(null)
    setBookingProfessionals([])
    setBookingSlots([])
    setBookingPaymentOption('FULL')

    try {
      const catalog = await loadBookingCatalog(token)
      setBookingSpecialties(catalog.specialties)
      setBookingServices(catalog.services)
      setBookingPackages(catalog.packages)
      if (specialtyId !== null) {
        const selectedSpecialtyId = Number(specialtyId)
        const selectedSpecialty = catalog.specialties.find(
          (specialty) => Number(specialty.specialty_id) === selectedSpecialtyId,
        )
        if (selectedSpecialty) {
          setBookingSelectedSpecialty(selectedSpecialty)
          setBookingStep('service')
        }
      }
    } catch (loadError) {
      setError(requestError(loadError))
    } finally {
      setBookingLoading(false)
    }
  }, [openView, token])

  useEffect(() => {
    if (!initialPaymentResult) return
    const currentUrl = new URL(window.location.href)
    currentUrl.searchParams.delete('paymentResult')
    window.history.replaceState({}, '', `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`)
  }, [initialPaymentResult])

  useEffect(() => {
    if (!initialBookingSpecialtyId || bookingLaunchHandled.current) return
    bookingLaunchHandled.current = true
    const currentUrl = new URL(window.location.href)
    currentUrl.searchParams.delete('bookSpecialty')
    window.history.replaceState({}, '', `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`)
    void openBooking(initialBookingSpecialtyId)
  }, [initialBookingSpecialtyId, openBooking])

  const chooseBookingSpecialty = (specialty) => {
    setBookingSelectedSpecialty(specialty)
    setBookingSelectedService(null)
    setBookingSelectedProfessional(null)
    setBookingStep('service')
  }

  const chooseBookingService = async (service) => {
    setBookingSelectedService(service)
    setBookingPaymentOption(service.requiere_advance ? 'ADVANCE' : 'FULL')
    setBookingLoading(true)
    setError('')
    try {
      setBookingProfessionals(await loadServiceProfessionals(token, service.service_id))
      setBookingStep('professional')
    } catch (loadError) {
      setError(requestError(loadError))
    } finally {
      setBookingLoading(false)
    }
  }

  const purchasePackage = async (packageId) => {
    setBookingLoading(true)
    setError('')
    try {
      const checkout = await startPackageCheckout(token, packageId)
      window.location.assign(checkout.checkout_url)
    } catch (checkoutError) {
      setError(requestError(checkoutError))
      setBookingLoading(false)
    }
  }

  const loadSlotsFor = async (
    professionalId,
    preferredDate = bookingSelectedDate,
  ) => {
    if (!bookingSelectedService) return
    const rangeStart = todayKey()
    const rangeEnd = todayKey(addDays(new Date(`${rangeStart}T00:00:00`), 20))
    setBookingLoading(true)
    setBookingSelectedSlot(null)
    setError('')
    try {
      const slots = await loadAvailableSlots(token, {
        professional_id: professionalId,
        service_id: bookingSelectedService.service_id,
        from: localDayStart(rangeStart),
        to: localDayEnd(rangeEnd),
      })
      setBookingSlots(slots)
      const preferredDateHasSlots = slots.some(
        (slot) => todayKey(new Date(slot.datetime)) === preferredDate,
      )
      setBookingSelectedDate(
        preferredDateHasSlots
          ? preferredDate
          : slots.length
            ? todayKey(new Date(slots[0].datetime))
            : null,
      )
    } catch (loadError) {
      setError(requestError(loadError))
    } finally {
      setBookingLoading(false)
    }
  }

  const chooseBookingProfessional = async (professional) => {
    setBookingSelectedProfessional(professional)
    const today = todayKey()
    setBookingSelectedDate(today)
    setBookingStep('slots')
    await loadSlotsFor(professional.person_id, today)
  }

  const confirmBooking = async () => {
    if (!bookingSelectedSlot || !bookingSelectedProfessional || !bookingSelectedService) return
    setBookingLoading(true)
    setError('')
    setNotice('')
    try {
      const checkout = await startAppointmentCheckout(token, {
        datetime: bookingSelectedSlot.datetime,
        professional_id: bookingSelectedProfessional.person_id,
        service_id: bookingSelectedService.service_id,
        payment_option: bookingPaymentOption,
      })
      window.location.assign(checkout.checkout_url)
    } catch (bookingError) {
      setError(requestError(bookingError))
      if (bookingError.status === 409) {
        await loadSlotsFor(bookingSelectedProfessional.person_id)
      }
    } finally {
      setBookingLoading(false)
    }
  }

  const handleProfileChange = (event) => {
    const { name, value } = event.target
    setProfileForm((current) => ({ ...current, [name]: value }))
  }

  const handleProfileSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    try {
      const updateData = { ...profileForm }
      if (updateData.profile_photo === profile.profile_photo) {
        delete updateData.profile_photo
      }

      const updatedProfile = await updatePatientProfile(token, profile.person_id, updateData)
      setProfile(updatedProfile)
      setProfileForm(profileFormFrom(updatedProfile))
      setEditingProfile(false)
      setNotice('Tus datos se actualizaron correctamente.')
    } catch (saveError) {
      setError(requestError(saveError))
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = (event) => {
    const { name, value } = event.target
    setPasswordForm((current) => ({ ...current, [name]: value }))
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')

    if (passwordForm.new_password !== passwordForm.password_confirmation) {
      setError('Las contraseñas nuevas no coinciden.')
      return
    }

    setSaving(true)

    try {
      await changePatientPassword(token, passwordForm.current_password, passwordForm.new_password)
      setPasswordForm({
        current_password: '',
        new_password: '',
        password_confirmation: '',
      })
      setNotice('Tu contraseña se actualizó correctamente.')
    } catch (passwordError) {
      setError(requestError(passwordError))
    } finally {
      setSaving(false)
    }
  }

  const handlePhotoChange = async (event) => {
    const [file] = event.target.files || []
    event.target.value = ''
    if (!file) return

    setPhotoProcessing(true)
    setError('')

    try {
      const profilePhoto = await readProfilePhoto(file)
      setProfileForm((current) => ({ ...current, profile_photo: profilePhoto }))
    } catch (photoError) {
      setError(photoError.message)
    } finally {
      setPhotoProcessing(false)
    }
  }

  const cancelProfileEdit = () => {
    setProfileForm(profileFormFrom(profile))
    setPasswordForm({
      current_password: '',
      new_password: '',
      password_confirmation: '',
    })
    setEditingProfile(false)
    setError('')
    setNotice('')
  }

  const confirmLogout = () => {
    window.sessionStorage.removeItem('essence.accessToken')
    window.sessionStorage.removeItem('essence.userType')
    window.sessionStorage.removeItem('essence.groupName')
    window.sessionStorage.removeItem('essence.displayName')
    window.location.assign('/login')
  }

  const patientName = profile ? `${profile.first_name} ${profile.last_name}`.trim() : ''
  const activePackages = packages.filter((booking) => booking.status === 'ACTIVE')
  const pendingPackages = packages.filter((booking) => booking.status === 'PENDING_PAYMENT')
  const availableBookingSpecialties = bookingSpecialties.filter((specialty) => (
    bookingServices.some((service) => Number(service.specialty_id) === Number(specialty.specialty_id))
  ))
  const servicesInSelectedSpecialty = bookingServices.filter(
    (service) => Number(service.specialty_id) === Number(bookingSelectedSpecialty?.specialty_id),
  )
  const packagesInSelectedSpecialty = bookingPackages.filter((packageData) => (
    packageData.services?.some(
      ({ service }) => Number(service.specialty_id) === Number(bookingSelectedSpecialty?.specialty_id),
    )
  ))
  const bookingStartDate = new Date(`${todayKey()}T00:00:00`)
  const bookingDays = Array.from({ length: 21 }, (_, index) => {
    const date = addDays(bookingStartDate, index)
    const key = todayKey(date)
    return {
      date,
      key,
      slots: bookingSlots.filter((slot) => todayKey(new Date(slot.datetime)) === key),
    }
  })
  const selectedBookingDay = bookingDays.find(({ key }) => key === bookingSelectedDate)

  if (loading) {
    return (
      <main className="patient-loading" role="status">
        <span className="patient-loading-mark" aria-hidden="true">✦</span>
        <p>Preparando tu espacio...</p>
      </main>
    )
  }

  if (!profile) {
    return (
      <main className="patient-loading">
        <p className="patient-alert" role="alert">{error || 'No se pudo cargar tu perfil.'}</p>
        <a href="/login">Volver a iniciar sesión</a>
      </main>
    )
  }

  return (
    <div className="patient-dashboard">
      <aside className="patient-sidebar">
        <a className="patient-brand" href="/home" aria-label="Ir a mi inicio">
          <span className="patient-brand-mark"><MandalaIcon /></span>
          <span>
            <strong>essence</strong>
            <small>BEAUTY &amp; RELAX</small>
          </span>
        </a>

        <p className="patient-sidebar-label">TU ESPACIO</p>
        <nav className="patient-navigation" aria-label="Menú del paciente">
          <button
            aria-current={activeView === 'overview' ? 'page' : undefined}
            className={activeView === 'overview' ? 'is-active' : ''}
            onClick={() => openView('overview')}
            type="button"
          >
            <span aria-hidden="true">⌂</span>
            <span className="patient-navigation-label">Inicio</span>
          </button>
          <button
            aria-current={activeView === 'booking' ? 'page' : undefined}
            className={`patient-booking-nav${activeView === 'booking' ? ' is-active' : ''}`}
            onClick={openBooking}
            type="button"
          >
            <span aria-hidden="true">＋</span>
            <span className="patient-navigation-label">Sacar turno</span>
          </button>
          <button
            aria-current={activeView === 'history' ? 'page' : undefined}
            className={activeView === 'history' ? 'is-active' : ''}
            onClick={() => openView('history')}
            type="button"
          >
            <span aria-hidden="true">◷</span>
            <span className="patient-navigation-label">Historial</span>
          </button>
          <button
            aria-current={activeView === 'profile' ? 'page' : undefined}
            className={activeView === 'profile' ? 'is-active' : ''}
            onClick={() => openView('profile')}
            type="button"
          >
            <span aria-hidden="true">♙</span>
            <span className="patient-navigation-label">Mis datos</span>
          </button>
        </nav>

        <div className="patient-sidebar-footer">
          <PatientAvatar profile={profile} />
          <div className="patient-sidebar-user">
            <strong>{patientName}</strong>
            <span>Paciente</span>
          </div>
          <button className="patient-logout" onClick={() => setLogoutConfirmation(true)} type="button">
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="patient-main">
        <header className="patient-topbar">
          <div>
            <span className="patient-topbar-eyebrow">ESPACIO DE PACIENTES</span>
            <h1>
              {activeView === 'overview'
                ? 'Tu bienestar, a tu ritmo.'
                : activeView === 'profile'
                  ? 'Mis datos'
                  : activeView === 'booking'
                    ? 'Sacar turno'
                    : 'Historial'}
            </h1>
          </div>
          <a aria-label="Ir a mi inicio" className="patient-mobile-home" href="/home">
            <MandalaIcon />
          </a>
          <button className="patient-topbar-logout" onClick={() => setLogoutConfirmation(true)} type="button">
            Cerrar sesión
          </button>
        </header>

        {error && <p className="patient-alert" role="alert">{error}</p>}
        {notice && <p className="patient-success" role="status">{notice}</p>}

        {activeView === 'overview' && (
          <div className="patient-content">
            <section className="patient-welcome">
              <div>
                <p className="patient-welcome-kicker">HOLA, {profile.first_name.toLocaleUpperCase()}</p>
                <h2>Qué lindo tenerte por acá.</h2>
                <p>Encontrá en un solo lugar todo lo que hace bien a tu rutina.</p>
              </div>
              <button className="patient-primary-button" onClick={openBooking} type="button">
                Sacar turno <span aria-hidden="true">→</span>
              </button>
            </section>

            <section aria-label="Resumen de tu actividad" className="patient-stats">
              <article className="patient-stat-card">
                <span className="patient-stat-icon">◷</span>
                <span className="patient-stat-label">Próximos turnos</span>
                <strong>{upcomingAppointments.length}</strong>
                <small>en tu agenda</small>
              </article>
              <article className="patient-stat-card">
                <span className="patient-stat-icon"><MandalaIcon /></span>
                <span className="patient-stat-label">Paquetes activos</span>
                <strong>{activePackages.length}</strong>
                <small>para seguir disfrutando</small>
              </article>
              <article className="patient-stat-card">
                <span className="patient-stat-icon">✓</span>
                <span className="patient-stat-label">Turnos completados</span>
                <strong>{completedAppointments.length}</strong>
                <small>momentos para vos</small>
              </article>
            </section>

            <div className="patient-dashboard-columns">
              <section className="patient-section-card">
                <div className="patient-section-heading">
                  <div>
                    <p className="patient-section-kicker">TU AGENDA</p>
                    <h2>Próximos turnos</h2>
                  </div>
                  <span className="patient-count">{upcomingAppointments.length}</span>
                </div>
                {upcomingAppointments.length ? (
                  <div className="patient-list">
                    {upcomingAppointments.slice(0, 4).map((appointment) => (
                      <AppointmentItem appointment={appointment} key={appointment.appointment_id} />
                    ))}
                  </div>
                ) : (
                  <EmptyState>Todavía no tenés turnos próximos. Cuando reserves uno, lo vas a encontrar acá.</EmptyState>
                )}
              </section>

              <section className="patient-section-card">
                <div className="patient-section-heading">
                  <div>
                    <p className="patient-section-kicker">TU CUIDADO</p>
                    <h2>Paquetes activos</h2>
                  </div>
                  <span className="patient-count">{activePackages.length}</span>
                </div>
                {activePackages.length ? (
                  <div className="patient-package-list">
                    {activePackages.map((booking) => (
                      <article className="patient-package" key={booking.booking_id}>
                        <span className="patient-package-mark"><MandalaIcon /></span>
                        <div>
                          <h3>{booking.package?.name || 'Paquete de tratamientos'}</h3>
                          <p>{booking.remaining_sessions} {booking.remaining_sessions === 1 ? 'sesión disponible' : 'sesiones disponibles'}</p>
                        </div>
                        <span className="patient-package-status">Activo</span>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState>
                    {pendingPackages.length
                      ? 'Tu reserva de paquete se activará cuando Mercado Pago confirme el pago.'
                      : 'No tenés paquetes activos por el momento.'}
                  </EmptyState>
                )}
                <p className="patient-package-note">Tus sesiones se actualizan con cada turno realizado.</p>
                {pendingPackages.map((booking) => {
                  const pendingPayment = booking.payments?.find((payment) => payment.checkout_url)
                  return (
                    <article className="patient-package is-pending" key={booking.booking_id}>
                      <span className="patient-package-mark"><MandalaIcon /></span>
                      <div>
                        <h3>{booking.package?.name || 'Paquete de tratamientos'}</h3>
                        <p>Esperando la confirmación del pago total.</p>
                      </div>
                      {pendingPayment && (
                        <a className="patient-payment-link" href={pendingPayment.checkout_url} rel="noopener noreferrer" target="_blank">
                          Completar pago
                        </a>
                      )}
                    </article>
                  )
                })}
              </section>
            </div>

            <section className="patient-section-card patient-history-card">
              <div className="patient-section-heading">
                <div>
                  <p className="patient-section-kicker">TU HISTORIAL</p>
                  <h2>Turnos completados</h2>
                </div>
                <span className="patient-count">{completedAppointments.length}</span>
              </div>
              {completedAppointments.length ? (
                <div className="patient-list">
                  {completedAppointments.slice(0, 5).map((appointment) => (
                    <AppointmentItem
                      appointment={appointment}
                      key={appointment.appointment_id}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState>Tus turnos completados van a aparecer acá.</EmptyState>
              )}
            </section>
          </div>
        )}

        {activeView === 'booking' && (
          <div className="patient-booking-content">
            {bookingStep === 'specialty' && (
              <section className="patient-form-card patient-booking-panel">
                <p className="patient-section-kicker">RESERVÁ TU MOMENTO</p>
                <h2>¿Qué andás buscando?</h2>
                <p>Elegí una especialidad para descubrir sus servicios.</p>
                {bookingLoading ? (
                  <p className="patient-empty-state" role="status">Cargando especialidades...</p>
                ) : availableBookingSpecialties.length ? (
                  <div className="patient-booking-card-grid">
                    {availableBookingSpecialties.map((specialty) => (
                      <button
                        className="patient-booking-card"
                        key={specialty.specialty_id}
                        onClick={() => chooseBookingSpecialty(specialty)}
                        type="button"
                      >
                        <span className="patient-specialty-image">
                          {specialty.image_url
                            ? <img alt="" src={specialty.image_url} />
                            : <MandalaIcon />}
                        </span>
                        <strong>{specialty.name}</strong>
                        <span className="patient-specialty-action">Ver servicios <span aria-hidden="true">→</span></span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <EmptyState>Por el momento no hay servicios disponibles para reservar.</EmptyState>
                )}
              </section>
            )}

            {bookingStep === 'service' && bookingSelectedSpecialty && (
              <section className="patient-form-card patient-booking-panel">
                <button className="patient-text-button" onClick={() => setBookingStep('specialty')} type="button">← Especialidades</button>
                <p className="patient-section-kicker">{bookingSelectedSpecialty.name}</p>
                {packagesInSelectedSpecialty.length > 0 && (
                  <section className="patient-specialty-packages">
                    <div className="patient-specialty-section-heading">
                      <div>
                        <p className="patient-section-kicker">COMBINACIONES PARA VOS</p>
                        <h2>Paquetes</h2>
                      </div>
                    </div>
                    <div className="patient-booking-package-grid">
                      {packagesInSelectedSpecialty.map((packageData) => (
                        <article className="patient-booking-package" key={packageData.package_id}>
                          <div className="patient-booking-package-image">
                            {packageData.image_url
                              ? <img alt={`Imagen de ${packageData.name}`} src={packageData.image_url} />
                              : <MandalaIcon />}
                          </div>
                          <div className="patient-booking-package-copy">
                            <h3>{packageData.name}</h3>
                            <p>{packageData.description || 'Una combinación especial de tratamientos.'}</p>
                            <span>{packageData.session_count} {packageData.session_count === 1 ? 'sesión' : 'sesiones'} · {packageData.services.map(({ service, quantity }) => `${quantity} × ${service.name}`).join(', ')}</span>
                            <strong>${Number(packageData.current_price).toLocaleString('es-AR')}</strong>
                            <button
                              className="patient-primary-button"
                              disabled={bookingLoading}
                              onClick={() => purchasePackage(packageData.package_id)}
                              type="button"
                            >
                              Reservar y pagar el total
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                )}
                <section className="patient-specialty-services">
                  <div className="patient-specialty-section-heading">
                    <div>
                      <p className="patient-section-kicker">A TU MEDIDA</p>
                      <h2>Servicios individuales</h2>
                    </div>
                  </div>
                {servicesInSelectedSpecialty.length ? (
                  <div className="patient-booking-service-list">
                    {servicesInSelectedSpecialty.map((service) => (
                      <article className="patient-booking-service" key={service.service_id}>
                        <div>
                          <h3>{service.name}</h3>
                          <p>{service.description || 'Un tratamiento pensado para vos.'}</p>
                          <small>{service.duration_minutes} min</small>
                          {service.requiere_advance && (
                            <small>Seña desde ${Number(service.advance_amount).toLocaleString('es-AR')}</small>
                          )}
                        </div>
                        <div className="patient-booking-service-action">
                          <strong>${Number(service.current_price).toLocaleString('es-AR')}</strong>
                          <button className="patient-primary-button" disabled={bookingLoading} onClick={() => chooseBookingService(service)} type="button">
                            Elegir
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState>Esta especialidad no tiene servicios reservables en este momento. Elegí otra especialidad o consultá al centro.</EmptyState>
                )}
                </section>
              </section>
            )}

            {bookingStep === 'professional' && bookingSelectedService && (
              <section className="patient-form-card patient-booking-panel">
                <button className="patient-text-button" onClick={() => setBookingStep('service')} type="button">← Servicios</button>
                <p className="patient-section-kicker">{bookingSelectedService.name}</p>
                <h2>Elegí profesional</h2>
                {bookingLoading ? (
                  <p className="patient-empty-state" role="status">Buscando profesionales...</p>
                ) : bookingProfessionals.length ? (
                  <div className="patient-booking-professional-list">
                    {bookingProfessionals.map((professional) => {
                      const name = `${professional.first_name} ${professional.last_name}`
                      return (
                        <button
                          className="patient-booking-professional"
                          key={professional.person_id}
                          onClick={() => chooseBookingProfessional(professional)}
                          type="button"
                        >
                          <span className="patient-booking-professional-avatar">
                            {professional.profile_photo
                              ? <img alt="" src={professional.profile_photo} />
                              : <span aria-hidden="true">{professional.first_name?.charAt(0) || 'P'}</span>}
                          </span>
                          <span><strong>{name}</strong><small>{professional.specialty?.name || bookingSelectedSpecialty?.name}</small></span>
                          <span aria-hidden="true">→</span>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <EmptyState>No hay profesionales asignados a este servicio.</EmptyState>
                )}
              </section>
            )}

            {bookingStep === 'slots' && bookingSelectedService && bookingSelectedProfessional && (
              <section className="patient-form-card patient-booking-panel">
                <button className="patient-text-button" onClick={() => setBookingStep('professional')} type="button">← Profesionales</button>
                <p className="patient-section-kicker">{bookingSelectedService.name} · {bookingSelectedProfessional.first_name} {bookingSelectedProfessional.last_name}</p>
                <div className="patient-booking-week-heading">
                  <div><h2>Elegí día y horario</h2><p>Disponibilidad de los próximos 21 días.</p></div>
                </div>
                {bookingLoading ? (
                  <p className="patient-empty-state" role="status">Buscando horarios disponibles...</p>
                ) : (
                  <>
                    <div aria-label="Fechas disponibles" className="patient-booking-date-strip" role="group">
                      {bookingDays.map(({ date, key, slots }) => (
                        <button
                          aria-label={`${formatDate(date)}${slots.length ? `, ${slots.length} horarios disponibles` : ', sin disponibilidad'}`}
                          aria-pressed={bookingSelectedDate === key}
                          className={`patient-booking-date${bookingSelectedDate === key ? ' is-selected' : ''}${slots.length ? '' : ' is-unavailable'}`}
                          key={key}
                          onClick={() => {
                            setBookingSelectedDate(key)
                            setBookingSelectedSlot(null)
                          }}
                          type="button"
                        >
                          <span>{formatDate(date, { weekday: 'short' })}</span>
                          <strong>{formatDate(date, { day: 'numeric' })}</strong>
                          <small>{formatDate(date, { month: 'short' })}</small>
                        </button>
                      ))}
                    </div>
                    <section className="patient-booking-selected-day">
                      <h3>
                        {selectedBookingDay
                          ? formatDate(selectedBookingDay.date, { weekday: 'long', day: 'numeric', month: 'long' })
                          : 'Horarios disponibles'}
                      </h3>
                      {selectedBookingDay?.slots.length ? (
                        <div className="patient-booking-times">
                          {selectedBookingDay.slots.map((slot) => (
                            <button
                              aria-pressed={bookingSelectedSlot?.datetime === slot.datetime}
                              className={bookingSelectedSlot?.datetime === slot.datetime ? 'is-selected' : ''}
                              key={slot.datetime}
                              onClick={() => setBookingSelectedSlot(slot)}
                              type="button"
                            >
                              {formatTime(slot.datetime)}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p>No hay turnos disponibles para esta fecha.</p>
                      )}
                    </section>
                  </>
                )}
                <div className="patient-form-actions">
                  {bookingSelectedService.requiere_advance ? (
                    <fieldset className="patient-payment-options">
                      <legend>Elegí cuánto pagar ahora</legend>
                      <label>
                        <input
                          checked={bookingPaymentOption === 'ADVANCE'}
                          onChange={() => setBookingPaymentOption('ADVANCE')}
                          name="booking-payment-option"
                          type="radio"
                        />
                        Pagar seña: ${Number(bookingSelectedService.advance_amount).toLocaleString('es-AR')}
                      </label>
                      <label>
                        <input
                          checked={bookingPaymentOption === 'FULL'}
                          onChange={() => setBookingPaymentOption('FULL')}
                          name="booking-payment-option"
                          type="radio"
                        />
                        Pagar el total: ${Number(bookingSelectedService.current_price).toLocaleString('es-AR')}
                      </label>
                    </fieldset>
                  ) : (
                    <p className="patient-payment-note">
                      Se abonará el total del servicio: ${Number(bookingSelectedService.current_price).toLocaleString('es-AR')}.
                    </p>
                  )}
                  <button className="patient-primary-button" disabled={!bookingSelectedSlot || bookingLoading} onClick={confirmBooking} type="button">
                    {bookingLoading ? 'Conectando con Mercado Pago...' : 'Continuar al pago'}
                  </button>
                </div>
              </section>
            )}
          </div>
        )}

        {activeView === 'profile' && profileForm && !editingProfile && (
          <section className="patient-form-card patient-profile-card">
            <div className="patient-form-intro">
              <PatientAvatar large profile={profile} />
              <div>
                <p className="patient-section-kicker">TU PERFIL</p>
                <h2>{patientName}</h2>
                <p>Estos son los datos asociados a tu cuenta.</p>
              </div>
            </div>
            <dl className="patient-profile-details">
              {profileFields.map((field) => (
                <div className={field.name === 'address' ? 'patient-profile-detail is-wide' : 'patient-profile-detail'} key={field.name}>
                  <dt>{field.label}</dt>
                  <dd>
                    {field.name === 'birth_date'
                      ? formatDate(profile[field.name])
                      : profile[field.name] || 'Sin información'}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="patient-form-actions">
              <button className="patient-primary-button" onClick={() => setEditingProfile(true)} type="button">
                Modificar datos
              </button>
            </div>
          </section>
        )}

        {activeView === 'profile' && profileForm && editingProfile && (
          <>
            <section className="patient-form-card">
              <div className="patient-form-intro">
                <PatientAvatar large profile={{ ...profile, profile_photo: profileForm.profile_photo }} />
                <div>
                  <p className="patient-section-kicker">TU PERFIL</p>
                  <h2>Modificar tus datos</h2>
                  <p>Los cambios se aplicarán cuando presiones guardar.</p>
                </div>
              </div>

              <div className="patient-photo-editor">
                <PatientAvatar large profile={{ ...profile, profile_photo: profileForm.profile_photo }} />
                <div className="patient-photo-controls">
                  <input
                    accept="image/jpeg,image/png,image/webp"
                    className="patient-photo-input"
                    disabled={photoProcessing}
                    id="patient-profile-photo"
                    onChange={handlePhotoChange}
                    type="file"
                  />
                  <label className="patient-photo-button" htmlFor="patient-profile-photo">
                    {photoProcessing ? 'Preparando foto...' : 'Elegir foto de perfil'}
                  </label>
                  {profileForm.profile_photo && (
                    <button
                      className="patient-photo-remove"
                      onClick={() => setProfileForm((current) => ({ ...current, profile_photo: null }))}
                      type="button"
                    >
                      Quitar foto
                    </button>
                  )}
                  <small>JPG, PNG o WebP; hasta 5 MB.</small>
                </div>
              </div>

              <form onSubmit={handleProfileSubmit}>
                <div className="patient-form-grid">
                  {profileFields.map((field) => (
                    <label className={field.name === 'address' ? 'patient-field patient-field-wide' : 'patient-field'} key={field.name}>
                      <span>{field.label}</span>
                      <input
                        autoComplete={field.autoComplete}
                        max={field.type === 'date' ? new Date().toISOString().slice(0, 10) : undefined}
                        name={field.name}
                        onChange={handleProfileChange}
                        required
                        type={field.type || 'text'}
                        value={profileForm[field.name]}
                      />
                    </label>
                  ))}
                </div>
                <div className="patient-form-actions">
                  <button className="patient-secondary-button" onClick={cancelProfileEdit} type="button">
                    Cancelar
                  </button>
                  <button className="patient-primary-button" disabled={saving || photoProcessing} type="submit">
                    {saving ? 'Guardando...' : 'Guardar cambios'}
                  </button>
                </div>
              </form>
            </section>

            <section className="patient-form-card patient-password-card">
              <div className="patient-form-intro">
                <span className="patient-form-icon" aria-hidden="true">◇</span>
                <div>
                  <p className="patient-section-kicker">ACCESO SEGURO</p>
                  <h2>Cambiá tu contraseña</h2>
                  <p>Elegí una contraseña nueva que tenga al menos 8 caracteres.</p>
                </div>
              </div>
              <form className="patient-password-form" onSubmit={handlePasswordSubmit}>
                <label className="patient-field">
                  <span>Contraseña actual</span>
                  <input
                    autoComplete="current-password"
                    name="current_password"
                    onChange={handlePasswordChange}
                    required
                    type="password"
                    value={passwordForm.current_password}
                  />
                </label>
                <label className="patient-field">
                  <span>Nueva contraseña</span>
                  <input
                    autoComplete="new-password"
                    minLength={8}
                    name="new_password"
                    onChange={handlePasswordChange}
                    required
                    type="password"
                    value={passwordForm.new_password}
                  />
                </label>
                <label className="patient-field">
                  <span>Repetí la nueva contraseña</span>
                  <input
                    autoComplete="new-password"
                    minLength={8}
                    name="password_confirmation"
                    onChange={handlePasswordChange}
                    required
                    type="password"
                    value={passwordForm.password_confirmation}
                  />
                </label>
                <div className="patient-form-actions">
                  <button className="patient-primary-button" disabled={saving} type="submit">
                    {saving ? 'Actualizando...' : 'Actualizar contraseña'}
                  </button>
                </div>
              </form>
            </section>
          </>
        )}

        {activeView === 'history' && (
          <section className="patient-form-card patient-history-page">
            <div className="patient-section-heading">
              <div>
                <p className="patient-section-kicker">TU HISTORIAL</p>
                <h2>Turnos anteriores</h2>
              </div>
              <span className="patient-count">{pastAppointments.length}</span>
            </div>
            {pastAppointments.length ? (
              <div className="patient-list">
                {pastAppointments.map((appointment) => (
                  <AppointmentItem
                    appointment={appointment}
                    showYear
                    key={appointment.appointment_id}
                  />
                ))}
              </div>
            ) : (
              <EmptyState>Todavía no tenés turnos anteriores.</EmptyState>
            )}
          </section>
        )}
      </main>

      {logoutConfirmation && (
        <LogoutConfirmation
          onCancel={() => setLogoutConfirmation(false)}
          onConfirm={confirmLogout}
        />
      )}
    </div>
  )
}

export default PatientHomePage
