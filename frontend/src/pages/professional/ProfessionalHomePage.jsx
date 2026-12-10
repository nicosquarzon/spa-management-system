import { useEffect, useMemo, useState } from 'react'
import MandalaIcon from '../../components/MandalaIcon.jsx'
import LogoutConfirmation from '../../components/LogoutConfirmation.jsx'
import {
  createAvailability,
  createPackage,
  createService,
  assignServiceToSelf,
  deleteAvailability,
  deletePackage,
  deleteService,
  loadOwnAppointments,
  loadOwnAvailability,
  loadPackages,
  loadProfessionalProfile,
  loadServices,
  loadSpecialties,
  updatePackage,
  updateService,
  unassignServiceFromSelf,
} from '../../services/professional.js'
import './ProfessionalHomePage.css'

const navigation = [
  { id: 'home', label: 'Inicio', icon: '⌂' },
  { id: 'availability', label: 'Liberar turnos', icon: '+' },
  { id: 'appointments', label: 'Turnos', icon: '◷' },
  { id: 'calendar', label: 'Calendario', icon: '▦' },
  { id: 'services', label: 'Servicios', icon: '✦' },
  { id: 'packages', label: 'Paquetes', icon: '◇' },
  { id: 'profile', label: 'Mis datos', icon: '♙' },
]

const todayKey = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const startOfDay = (value) => new Date(`${value}T00:00:00`)
const endOfDay = (value) => new Date(`${value}T23:59:59.999`)
const dateRange = (from, to) => ({ from: startOfDay(from), to: endOfDay(to) })
const addDays = (date, days) => {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

const formatDate = (value, options = { day: 'numeric', month: 'long', year: 'numeric' }) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Fecha a confirmar'
    : new Intl.DateTimeFormat('es-AR', options).format(date)
}

const formatTime = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit' }).format(date)
}

const appointmentDay = (appointment) => todayKey(new Date(appointment.datetime))
const statusLabel = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  COMPLETED: 'Completado',
  CANCELLED: 'Cancelado',
}

const appointmentBounds = (appointment) => {
  const startsAt = new Date(appointment.datetime)
  const duration = appointment.service?.duration_minutes || 30
  const endsAt = appointment.end_datetime
    ? new Date(appointment.end_datetime)
    : new Date(startsAt.getTime() + duration * 60_000)
  return { startsAt, endsAt }
}

const calendarBounds = (view, date) => {
  if (view === 'year') {
    return dateRange(`${date.getFullYear()}-01-01`, `${date.getFullYear()}-12-31`)
  }
  if (view === 'day') {
    const key = todayKey(date)
    return dateRange(key, key)
  }
  const first = new Date(date.getFullYear(), date.getMonth(), 1)
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0)
  return dateRange(todayKey(first), todayKey(last))
}

const localInputDateTime = (date, time) => new Date(`${date}T${time}:00`).toISOString()

const readPackageImage = (file) => new Promise((resolve, reject) => {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    reject(new Error('Elegí una imagen JPG, PNG o WebP.'))
    return
  }

  if (file.size > 10 * 1024 * 1024) {
    reject(new Error('La imagen original debe pesar menos de 10 MB.'))
    return
  }

  const objectUrl = URL.createObjectURL(file)
  const image = new Image()
  image.onload = () => {
    const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    const context = canvas.getContext('2d')

    if (!context) {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('El navegador no pudo procesar la imagen.'))
      return
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    URL.revokeObjectURL(objectUrl)
    const imageData = canvas.toDataURL('image/webp', 0.84)

    if (imageData.length > 4_000_000) {
      reject(new Error('La imagen optimizada sigue siendo demasiado pesada. Elegí otra imagen.'))
      return
    }

    resolve(imageData)
  }
  image.onerror = () => {
    URL.revokeObjectURL(objectUrl)
    reject(new Error('No se pudo leer la imagen seleccionada.'))
  }
  image.src = objectUrl
})

const errorMessage = (error) => (
  error instanceof TypeError
    ? 'No se pudo conectar con el servidor. Verificá que el backend esté en funcionamiento.'
    : error.message
)

const blankService = {
  specialty_id: '',
  name: '',
  description: '',
  current_price: '',
  duration_minutes: 30,
}

const blankPackage = {
  name: '',
  description: '',
  current_price: '',
  services: [],
  image_data: undefined,
  imagePreview: '',
}

function AppointmentCard({ appointment }) {
  const patient = appointment.patient
  const patientName = [patient?.first_name, patient?.last_name].filter(Boolean).join(' ')

  return (
    <article className="professional-appointment">
      <div className="professional-appointment-time">
        <strong>{formatTime(appointment.datetime)}</strong>
        <span>{formatDate(appointment.datetime, { day: '2-digit', month: 'short' })}</span>
      </div>
      <div className="professional-appointment-copy">
        <h3>{appointment.service?.name || 'Servicio a definir'}</h3>
        <p>{patientName || 'Sin paciente asignado'}</p>
        {patient?.document_number && <small>DNI {patient.document_number}</small>}
      </div>
      <span className={`professional-status is-${appointment.status?.toLowerCase()}`}>
        {statusLabel[appointment.status] || appointment.status}
      </span>
    </article>
  )
}

function ProfessionalHomePage() {
  const token = window.sessionStorage.getItem('essence.accessToken')
  const professionalName = window.sessionStorage.getItem('essence.displayName') || 'Profesional'
  const [section, setSection] = useState('home')
  const [todayAppointments, setTodayAppointments] = useState([])
  const [filteredAppointments, setFilteredAppointments] = useState([])
  const [availability, setAvailability] = useState([])
  const [services, setServices] = useState([])
  const [specialties, setSpecialties] = useState([])
  const [professionalProfile, setProfessionalProfile] = useState(null)
  const [packages, setPackages] = useState([])
  const [calendarAppointments, setCalendarAppointments] = useState([])
  const [calendarAvailability, setCalendarAvailability] = useState([])
  const [calendarView, setCalendarView] = useState('month')
  const [calendarDate, setCalendarDate] = useState(new Date())
  const [selectedDay, setSelectedDay] = useState(todayKey())
  const [appointmentFilters, setAppointmentFilters] = useState({
    from: todayKey(),
    to: todayKey(addDays(new Date(), 30)),
    status: '',
    service_id: '',
    patient_query: '',
  })
  const [availabilityForm, setAvailabilityForm] = useState({
    date: todayKey(addDays(new Date(), 1)),
    starts_at: '09:00',
    ends_at: '12:00',
    service_id: '',
  })
  const [serviceForm, setServiceForm] = useState(blankService)
  const [editingServiceId, setEditingServiceId] = useState(null)
  const [packageForm, setPackageForm] = useState(blankPackage)
  const [editingPackageId, setEditingPackageId] = useState(null)
  const [logoutConfirmation, setLogoutConfirmation] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [imageProcessing, setImageProcessing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!token || window.sessionStorage.getItem('essence.userType') !== 'professional') {
      window.location.replace('/login')
      return
    }

    const from = startOfDay(todayKey())
    const to = endOfDay(todayKey(addDays(new Date(), 1)))
    loadOwnAppointments(token, { from: from.toISOString(), to: to.toISOString() })
      .then(setTodayAppointments)
      .catch((loadError) => setError(errorMessage(loadError)))
      .finally(() => setLoading(false))
    loadProfessionalProfile(token)
      .then(setProfessionalProfile)
      .catch((loadError) => setError(errorMessage(loadError)))
  }, [token])

  useEffect(() => {
    if (
      section !== 'services' &&
      section !== 'packages' &&
      section !== 'calendar' &&
      section !== 'appointments' &&
      section !== 'availability'
    ) return

    Promise.all([loadServices(token), loadSpecialties(token)])
      .then(([serviceData, specialtyData]) => {
        setServices(serviceData)
        setSpecialties(specialtyData)
      })
      .catch((loadError) => setError(errorMessage(loadError)))
  }, [section, token])

  useEffect(() => {
    if (section !== 'profile') return
    loadProfessionalProfile(token)
      .then(setProfessionalProfile)
      .catch((loadError) => setError(errorMessage(loadError)))
  }, [section, token])

  useEffect(() => {
    if (section !== 'packages') return
    loadPackages(token)
      .then(setPackages)
      .catch((loadError) => setError(errorMessage(loadError)))
  }, [section, token])

  useEffect(() => {
    if (section !== 'availability') return
    const from = startOfDay(todayKey())
    const to = endOfDay(todayKey(addDays(new Date(), 60)))
    loadOwnAvailability(token, from, to)
      .then(setAvailability)
      .catch((loadError) => setError(errorMessage(loadError)))
      .finally(() => setLoading(false))
  }, [section, token])

  useEffect(() => {
    if (section !== 'calendar') return
    const { from, to } = calendarBounds(calendarView, calendarDate)
    Promise.all([
      loadOwnAppointments(token, { from: from.toISOString(), to: to.toISOString() }),
      calendarView === 'year' ? Promise.resolve([]) : loadOwnAvailability(token, from, to),
    ])
      .then(([appointmentData, availabilityData]) => {
        setCalendarAppointments(appointmentData)
        setCalendarAvailability(availabilityData)
      })
      .catch((loadError) => setError(errorMessage(loadError)))
      .finally(() => setLoading(false))
  }, [calendarDate, calendarView, section, token])

  const openSection = (nextSection) => {
    setSection(nextSection)
    setError('')
    setNotice('')
    setServiceForm(blankService)
    setEditingServiceId(null)
    setPackageForm(blankPackage)
    setEditingPackageId(null)
    if (nextSection === 'home') {
      const from = startOfDay(todayKey())
      const to = endOfDay(todayKey(addDays(new Date(), 1)))
      setLoading(true)
      loadOwnAppointments(token, { from: from.toISOString(), to: to.toISOString() })
        .then(setTodayAppointments)
        .catch((loadError) => setError(errorMessage(loadError)))
        .finally(() => setLoading(false))
    }
  }

  const applyAppointmentFilters = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setNotice('')

    try {
      const { from, to } = dateRange(appointmentFilters.from, appointmentFilters.to)
      const query = {
        from: from.toISOString(),
        to: to.toISOString(),
        status: appointmentFilters.status,
        service_id: appointmentFilters.service_id,
        patient_query: appointmentFilters.patient_query.trim(),
      }
      setFilteredAppointments(await loadOwnAppointments(token, query))
    } catch (loadError) {
      setError(errorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }

  const submitAvailability = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    try {
      await createAvailability(token, {
        starts_at: localInputDateTime(availabilityForm.date, availabilityForm.starts_at),
        ends_at: localInputDateTime(availabilityForm.date, availabilityForm.ends_at),
        service_id: availabilityForm.service_id ? Number(availabilityForm.service_id) : null,
      })
      const from = startOfDay(todayKey())
      const to = endOfDay(todayKey(addDays(new Date(), 60)))
      setAvailability(await loadOwnAvailability(token, from, to))
      setNotice('El horario disponible se publicó correctamente.')
    } catch (saveError) {
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  const removeAvailability = async (id) => {
    if (!window.confirm('¿Querés eliminar este rango disponible?')) return
    setError('')
    setNotice('')

    try {
      await deleteAvailability(token, id)
      setAvailability((current) => current.filter((entry) => entry.availability_id !== id))
      setNotice('El horario se eliminó.')
    } catch (deleteError) {
      setError(errorMessage(deleteError))
    }
  }

  const submitService = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    const data = {
      ...serviceForm,
      specialty_id: Number(serviceForm.specialty_id),
      current_price: Number(serviceForm.current_price),
      duration_minutes: Number(serviceForm.duration_minutes),
    }

    try {
      if (editingServiceId) {
        await updateService(token, editingServiceId, data)
        setNotice('El servicio se actualizó.')
      } else {
        await createService(token, data)
        setNotice('El servicio se creó.')
      }
      setServices(await loadServices(token))
      setServiceForm(blankService)
      setEditingServiceId(null)
    } catch (saveError) {
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  const editService = (service) => {
    setEditingServiceId(service.service_id)
    setServiceForm({
      specialty_id: String(service.specialty_id),
      name: service.name,
      description: service.description || '',
      current_price: String(service.current_price),
      duration_minutes: service.duration_minutes,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const removeService = async (id) => {
    if (!window.confirm('¿Querés eliminar este servicio?')) return
    setError('')
    setNotice('')

    try {
      await deleteService(token, id)
      setServices(await loadServices(token))
      setNotice('El servicio se eliminó.')
    } catch (deleteError) {
      setError(errorMessage(deleteError))
    }
  }

  const toggleServiceAssignment = async (service) => {
    setError('')
    setNotice('')
    try {
      if (service.is_assigned) {
        await unassignServiceFromSelf(token, service.service_id)
        setNotice(`Ya no estás asignado a ${service.name}.`)
      } else {
        await assignServiceToSelf(token, service.service_id)
        setNotice(`Ahora estás asignado a ${service.name}.`)
      }
      setServices(await loadServices(token))
    } catch (assignmentError) {
      setError(errorMessage(assignmentError))
    }
  }

  const startPackageEdit = (packageData) => {
    setEditingPackageId(packageData.package_id)
    setPackageForm({
      name: packageData.name,
      description: packageData.description || '',
      current_price: String(packageData.current_price),
      services: packageData.services.map(({ service_id, quantity }) => ({
        service_id: String(service_id),
        quantity: String(quantity),
      })),
      image_data: undefined,
      imagePreview: packageData.image_url || '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const changePackageService = (index, field, value) => {
    setPackageForm((current) => ({
      ...current,
      services: current.services.map((service, itemIndex) => (
        itemIndex === index ? { ...service, [field]: value } : service
      )),
    }))
  }

  const changePackageImage = async (event) => {
    const [file] = event.target.files || []
    event.target.value = ''
    if (!file) return

    setImageProcessing(true)
    setError('')
    try {
      const imageData = await readPackageImage(file)
      setPackageForm((current) => ({
        ...current,
        image_data: imageData,
        imagePreview: imageData,
      }))
    } catch (imageError) {
      setError(imageError.message)
    } finally {
      setImageProcessing(false)
    }
  }

  const submitPackage = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    const data = {
      name: packageForm.name,
      description: packageForm.description,
      current_price: Number(packageForm.current_price),
      services: packageForm.services.map((service) => ({
        service_id: Number(service.service_id),
        quantity: Number(service.quantity),
      })),
      ...(packageForm.image_data === undefined ? {} : { image_data: packageForm.image_data }),
    }

    try {
      if (editingPackageId) {
        await updatePackage(token, editingPackageId, data)
        setNotice('El paquete se actualizó.')
      } else {
        await createPackage(token, data)
        setNotice('El paquete se creó.')
      }
      setPackages(await loadPackages(token))
      setPackageForm(blankPackage)
      setEditingPackageId(null)
    } catch (saveError) {
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  const removePackage = async (id) => {
    if (!window.confirm('¿Querés eliminar este paquete?')) return
    setError('')
    setNotice('')

    try {
      await deletePackage(token, id)
      setPackages(await loadPackages(token))
      setNotice('El paquete se eliminó.')
    } catch (deleteError) {
      setError(errorMessage(deleteError))
    }
  }

  const logout = () => {
    window.sessionStorage.removeItem('essence.accessToken')
    window.sessionStorage.removeItem('essence.userType')
    window.sessionStorage.removeItem('essence.groupName')
    window.sessionStorage.removeItem('essence.displayName')
    window.location.assign('/login')
  }

  const homeToday = todayKey()
  const homeTomorrow = todayKey(addDays(new Date(), 1))
  const homeTodayAppointments = todayAppointments.filter((item) => appointmentDay(item) === homeToday)
  const homeTomorrowAppointments = todayAppointments.filter((item) => appointmentDay(item) === homeTomorrow)

  const appointmentsByDay = useMemo(() => {
    const grouped = new Map()
    calendarAppointments.forEach((appointment) => {
      if (appointment.status === 'CANCELLED') return
      const key = appointmentDay(appointment)
      grouped.set(key, [...(grouped.get(key) || []), appointment])
    })
    return grouped
  }, [calendarAppointments])

  const calendarFreeTimes = useMemo(() => {
    const booked = calendarAppointments
      .filter((appointment) => appointmentDay(appointment) === selectedDay && appointment.status !== 'CANCELLED')
      .map(appointmentBounds)
    const free = new Map()

    calendarAvailability
      .filter((window) => todayKey(new Date(window.starts_at)) === selectedDay)
      .forEach((window) => {
        const matchingServices = services.filter((service) => (
          service.is_assigned && (
            window.service_id === null || service.service_id === window.service_id
          )
        ))
        matchingServices.forEach((service) => {
          const start = new Date(window.starts_at)
          const end = new Date(window.ends_at)

          for (
            let cursor = start.getTime();
            cursor + service.duration_minutes * 60_000 <= end.getTime();
            cursor += 30 * 60_000
          ) {
            const slotEnd = cursor + service.duration_minutes * 60_000
            const overlaps = booked.some((appointment) => (
              cursor < appointment.endsAt.getTime() && slotEnd > appointment.startsAt.getTime()
            ))
            if (overlaps) continue

            const label = formatTime(cursor)
            const serviceNames = free.get(label) || new Set()
            serviceNames.add(service.name)
            free.set(label, serviceNames)
          }
        })
      })

    return [...free.entries()].sort(([first], [second]) => first.localeCompare(second))
  }, [calendarAppointments, calendarAvailability, selectedDay, services])

  const calendarTitle = calendarView === 'year'
    ? String(calendarDate.getFullYear())
    : calendarView === 'day'
      ? formatDate(selectedDay)
      : formatDate(calendarDate, { month: 'long', year: 'numeric' })

  const shiftCalendar = (amount) => {
    const next = new Date(calendarDate)
    if (calendarView === 'year') next.setFullYear(next.getFullYear() + amount)
    else if (calendarView === 'day') next.setDate(next.getDate() + amount)
    else next.setMonth(next.getMonth() + amount)
    setCalendarDate(next)
    setSelectedDay(todayKey(next))
  }

  const monthCells = useMemo(() => {
    const year = calendarDate.getFullYear()
    const month = calendarDate.getMonth()
    const first = new Date(year, month, 1)
    const offset = (first.getDay() + 6) % 7
    const count = new Date(year, month + 1, 0).getDate()
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, index) => (
      new Date(year, month, index + 1)
    ))]
  }, [calendarDate])

  const renderCalendar = () => {
    if (calendarView === 'year') {
      return (
        <div className="professional-year-grid">
          {Array.from({ length: 12 }, (_, month) => {
            const monthDate = new Date(calendarDate.getFullYear(), month, 1)
            const appointmentsInMonth = calendarAppointments.filter((appointment) => {
              const date = new Date(appointment.datetime)
              return date.getFullYear() === monthDate.getFullYear() && date.getMonth() === month
            })
            return (
              <button
                className={`professional-year-month${appointmentsInMonth.length ? ' has-bookings' : ''}`}
                key={month}
                onClick={() => {
                  setCalendarDate(monthDate)
                  setCalendarView('month')
                }}
                type="button"
              >
                <strong>{formatDate(monthDate, { month: 'long' })}</strong>
                <span>{appointmentsInMonth.length} turnos reservados</span>
              </button>
            )
          })}
        </div>
      )
    }

    if (calendarView === 'day') {
      const dayAppointments = appointmentsByDay.get(selectedDay) || []
      return (
        <div className="professional-calendar-day">
          <div>
            <h3>Turnos reservados</h3>
            {dayAppointments.length
              ? dayAppointments.map((appointment) => (
                <AppointmentCard appointment={appointment} key={appointment.appointment_id} />
              ))
              : <p className="professional-empty">No hay turnos reservados para este día.</p>}
          </div>
          <div>
            <h3>Horarios libres</h3>
            {calendarFreeTimes.length
              ? <ul className="professional-free-time-list">
                {calendarFreeTimes.map(([time, names]) => (
                  <li key={time}>
                    <strong>{time}</strong>
                    <span>{[...names].join(', ')}</span>
                  </li>
                ))}
              </ul>
              : <p className="professional-empty">No hay horarios libres publicados.</p>}
          </div>
        </div>
      )
    }

    return (
      <div className="professional-month-calendar">
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((day) => (
          <span className="professional-weekday" key={day}>{day}</span>
        ))}
        {monthCells.map((date, index) => {
          if (!date) return <span aria-hidden="true" className="professional-calendar-blank" key={`blank-${index}`} />
          const key = todayKey(date)
          const hasAppointments = appointmentsByDay.has(key)
          return (
            <button
              aria-label={`${formatDate(date)}${hasAppointments ? ', tiene turnos reservados' : ''}`}
              className={`professional-calendar-date${hasAppointments ? ' has-bookings' : ''}${selectedDay === key ? ' is-selected' : ''}`}
              key={key}
              onClick={() => {
                setSelectedDay(key)
                setCalendarDate(date)
                setCalendarView('day')
              }}
              type="button"
            >
              <span>{date.getDate()}</span>
              {hasAppointments && <i aria-hidden="true" />}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <main className="professional-dashboard">
      <aside className="professional-sidebar">
        <a className="professional-brand" href="/home" aria-label="Ir a mi inicio">
          <span className="professional-brand-mark"><MandalaIcon /></span>
          <span><strong>essence</strong><small>BEAUTY &amp; RELAX</small></span>
        </a>
        <p className="professional-sidebar-label">ESPACIO PROFESIONAL</p>
        <nav className="professional-navigation" aria-label="Menú profesional">
          {navigation.map((item) => (
            <button
              aria-current={section === item.id ? 'page' : undefined}
              className={section === item.id ? 'is-active' : ''}
              key={item.id}
              onClick={() => openSection(item.id)}
              type="button"
            >
              <span aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="professional-sidebar-user">
          <button className="professional-sidebar-profile" onClick={() => openSection('profile')} type="button">
            <span className="professional-sidebar-avatar">
              {professionalProfile?.profile_photo
                ? <img alt="" src={professionalProfile.profile_photo} />
                : professionalName.charAt(0)}
            </span>
            <span><strong>{professionalName}</strong><small>Profesional</small></span>
          </button>
          <button className="professional-sidebar-logout" onClick={() => setLogoutConfirmation(true)} type="button">
            Cerrar sesión
          </button>
        </div>
      </aside>

      <section className="professional-main">
        <header className="professional-topbar">
          <div>
            <span className="professional-eyebrow">ESPACIO PROFESIONAL</span>
            <h1>{navigation.find((item) => item.id === section)?.label}</h1>
          </div>
          <button className="professional-topbar-profile" onClick={() => openSection('profile')} type="button">
            <span className="professional-sidebar-avatar">
              {professionalProfile?.profile_photo
                ? <img alt="" src={professionalProfile.profile_photo} />
                : professionalName.charAt(0)}
            </span>
            <span>Mis datos</span>
          </button>
          <button className="professional-topbar-logout" onClick={() => setLogoutConfirmation(true)} type="button">Cerrar sesión</button>
        </header>

        {error && <p className="professional-alert is-error" role="alert">{error}</p>}
        {notice && <p className="professional-alert is-notice" role="status">{notice}</p>}
        {loading && <p className="professional-loading" role="status">Cargando…</p>}

        {section === 'home' && (
          <div className="professional-content">
            <div className="professional-welcome">
              <div>
                <p className="professional-eyebrow">TU AGENDA</p>
                <h2>Hola, {professionalName.split(' ')[0]}.</h2>
                <p>Estos son tus próximos turnos para hoy y mañana.</p>
              </div>
              <button className="professional-primary-button" onClick={() => openSection('availability')} type="button">
                Liberar disponibilidad <span aria-hidden="true">＋</span>
              </button>
            </div>
            {[['Hoy', homeTodayAppointments.filter((item) => item.status !== 'CANCELLED')], ['Mañana', homeTomorrowAppointments.filter((item) => item.status !== 'CANCELLED')]].map(([label, items]) => (
              <section className="professional-panel" key={label}>
                <div className="professional-panel-heading">
                  <div><h2>{label}</h2><p>{formatDate(label === 'Hoy' ? homeToday : homeTomorrow)}</p></div>
                  <span>{items.length} {items.length === 1 ? 'turno' : 'turnos'}</span>
                </div>
                {items.length
                  ? items.map((appointment) => (
                    <AppointmentCard appointment={appointment} key={appointment.appointment_id} />
                  ))
                  : <p className="professional-empty">No tenés turnos para {label.toLowerCase()}.</p>}
              </section>
            ))}
          </div>
        )}

        {section === 'availability' && (
          <div className="professional-content">
            <section className="professional-panel">
              <div className="professional-panel-heading">
                <div><h2>Publicar horario disponible</h2><p>Los rangos se dividen en inicios cada media hora.</p></div>
              </div>
              <form className="professional-form-grid" onSubmit={submitAvailability}>
                <label>Fecha<input min={todayKey(addDays(new Date(), 1))} onChange={(event) => setAvailabilityForm({ ...availabilityForm, date: event.target.value })} required type="date" value={availabilityForm.date} /></label>
                <label>Desde<input onChange={(event) => setAvailabilityForm({ ...availabilityForm, starts_at: event.target.value })} required step="1800" type="time" value={availabilityForm.starts_at} /></label>
                <label>Hasta<input onChange={(event) => setAvailabilityForm({ ...availabilityForm, ends_at: event.target.value })} required step="1800" type="time" value={availabilityForm.ends_at} /></label>
                <label>Servicio<select onChange={(event) => setAvailabilityForm({ ...availabilityForm, service_id: event.target.value })} value={availabilityForm.service_id}>
                  <option value="">Disponibilidad absoluta (cualquier servicio)</option>
                  {services.filter((service) => service.is_assigned).map((service) => <option key={service.service_id} value={service.service_id}>{service.name} · {service.duration_minutes} min</option>)}
                </select></label>
                <div className="professional-form-actions">
                  <button className="professional-primary-button" disabled={saving} type="submit">{saving ? 'Publicando…' : 'Publicar horario'}</button>
                </div>
              </form>
            </section>
            <section className="professional-panel">
              <div className="professional-panel-heading"><div><h2>Horarios publicados</h2><p>Próximos 60 días</p></div></div>
              {availability.length
                ? availability.map((entry) => (
                  <article className="professional-availability-row" key={entry.availability_id}>
                    <div><strong>{formatDate(entry.starts_at)}</strong><span>{formatTime(entry.starts_at)}–{formatTime(entry.ends_at)}</span></div>
                    <span>{entry.service?.name || 'Todos los servicios'}</span>
                    <button className="professional-text-button is-danger" onClick={() => removeAvailability(entry.availability_id)} type="button">Eliminar</button>
                  </article>
                ))
                : <p className="professional-empty">Todavía no publicaste horarios disponibles.</p>}
            </section>
          </div>
        )}

        {section === 'appointments' && (
          <div className="professional-content">
            <section className="professional-panel">
              <div className="professional-panel-heading"><div><h2>Buscar turnos</h2><p>Solo se muestran los turnos de tu agenda.</p></div></div>
              <form className="professional-filter-grid" onSubmit={applyAppointmentFilters}>
                <label>Desde<input onChange={(event) => setAppointmentFilters({ ...appointmentFilters, from: event.target.value })} required type="date" value={appointmentFilters.from} /></label>
                <label>Hasta<input onChange={(event) => setAppointmentFilters({ ...appointmentFilters, to: event.target.value })} required type="date" value={appointmentFilters.to} /></label>
                <label>Estado<select onChange={(event) => setAppointmentFilters({ ...appointmentFilters, status: event.target.value })} value={appointmentFilters.status}>
                  <option value="">Todos</option>
                  {Object.entries(statusLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select></label>
                <label>Servicio<select onChange={(event) => setAppointmentFilters({ ...appointmentFilters, service_id: event.target.value })} value={appointmentFilters.service_id}>
                  <option value="">Todos</option>
                  {services.map((service) => <option key={service.service_id} value={service.service_id}>{service.name}</option>)}
                </select></label>
                <label className="professional-filter-patient">Paciente: DNI, nombre o apellido<input onChange={(event) => setAppointmentFilters({ ...appointmentFilters, patient_query: event.target.value })} placeholder="Buscar paciente" value={appointmentFilters.patient_query} /></label>
                <button className="professional-primary-button" type="submit">Filtrar turnos</button>
              </form>
            </section>
            <section className="professional-panel">
              <div className="professional-panel-heading"><div><h2>Resultados</h2><p>{filteredAppointments.length} turnos encontrados</p></div></div>
              {filteredAppointments.length
                ? filteredAppointments.map((appointment) => <AppointmentCard appointment={appointment} key={appointment.appointment_id} />)
                : <p className="professional-empty">Usá los filtros para consultar tus turnos.</p>}
            </section>
          </div>
        )}

        {section === 'calendar' && (
          <div className="professional-content">
            <section className="professional-panel professional-calendar-panel">
              <div className="professional-calendar-toolbar">
                <div className="professional-calendar-title"><h2>{calendarTitle}</h2><p>Los días con turnos reservados se destacan en violeta.</p></div>
                <div className="professional-calendar-controls">
                  <button aria-label="Anterior" onClick={() => shiftCalendar(-1)} type="button">‹</button>
                  <button onClick={() => { setCalendarDate(new Date()); setSelectedDay(todayKey()); setCalendarView('month') }} type="button">Hoy</button>
                  <button aria-label="Siguiente" onClick={() => shiftCalendar(1)} type="button">›</button>
                  <select aria-label="Vista del calendario" onChange={(event) => setCalendarView(event.target.value)} value={calendarView}>
                    <option value="day">Día</option><option value="month">Mes</option><option value="year">Año</option>
                  </select>
                </div>
              </div>
              {renderCalendar()}
            </section>
          </div>
        )}

        {section === 'services' && (
          <div className="professional-content">
            <section className="professional-panel">
              <div className="professional-panel-heading"><div><h2>{editingServiceId ? 'Modificar servicio' : 'Cargar servicio'}</h2><p>Definí precio, especialidad y duración de cada atención.</p></div></div>
              <form className="professional-form-grid" onSubmit={submitService}>
                <label>Nombre<input maxLength="191" onChange={(event) => setServiceForm({ ...serviceForm, name: event.target.value })} required value={serviceForm.name} /></label>
                <label>Especialidad<select onChange={(event) => setServiceForm({ ...serviceForm, specialty_id: event.target.value })} required value={serviceForm.specialty_id}>
                  <option value="">Seleccionar</option>
                  {specialties
                    .filter((specialty) => specialty.specialty_id === professionalProfile?.specialty_id)
                    .map((specialty) => <option key={specialty.specialty_id} value={specialty.specialty_id}>{specialty.name}</option>)}
                </select></label>
                <label>Precio<input min="0.01" onChange={(event) => setServiceForm({ ...serviceForm, current_price: event.target.value })} required step="0.01" type="number" value={serviceForm.current_price} /></label>
                <label>Duración (minutos)<input max="480" min="1" onChange={(event) => setServiceForm({ ...serviceForm, duration_minutes: event.target.value })} required type="number" value={serviceForm.duration_minutes} /></label>
                <label className="professional-form-wide">Descripción<textarea onChange={(event) => setServiceForm({ ...serviceForm, description: event.target.value })} rows="2" value={serviceForm.description} /></label>
                <div className="professional-form-actions">
                  <button className="professional-primary-button" disabled={saving} type="submit">{saving ? 'Guardando…' : editingServiceId ? 'Guardar cambios' : 'Crear servicio'}</button>
                  {editingServiceId && <button className="professional-secondary-button" onClick={() => { setServiceForm(blankService); setEditingServiceId(null) }} type="button">Cancelar</button>}
                </div>
              </form>
            </section>
            <section className="professional-panel">
              <div className="professional-panel-heading"><div><h2>Servicios disponibles</h2><p>Se usan para calcular qué horarios puede reservar cada paciente.</p></div></div>
              <div className="professional-catalog-list">
                {services.map((service) => (
                  <article className="professional-catalog-item" key={service.service_id}>
                    <div><h3>{service.name}</h3><p>{service.specialty?.name || 'Sin especialidad'} · {service.duration_minutes} min</p></div>
                    <strong>${Number(service.current_price).toLocaleString('es-AR')}</strong>
                    <div className="professional-item-actions">
                      <button className="professional-text-button" onClick={() => toggleServiceAssignment(service)} type="button">{service.is_assigned ? 'Desasignarme' : 'Asignarme'}</button>
                      <button className="professional-text-button" onClick={() => editService(service)} type="button">Modificar</button>
                      <button className="professional-text-button is-danger" onClick={() => removeService(service.service_id)} type="button">Eliminar</button>
                    </div>
                  </article>
                ))}
                {!services.length && <p className="professional-empty">Todavía no hay servicios cargados.</p>}
              </div>
            </section>
          </div>
        )}

        {section === 'packages' && (
          <div className="professional-content">
            <section className="professional-panel">
              <div className="professional-panel-heading"><div><h2>{editingPackageId ? 'Modificar paquete' : 'Crear paquete'}</h2><p>Combiná servicios, cantidades por servicio y un precio promocional.</p></div></div>
              <form className="professional-form-grid" onSubmit={submitPackage}>
                <label>Nombre<input maxLength="191" onChange={(event) => setPackageForm({ ...packageForm, name: event.target.value })} required value={packageForm.name} /></label>
                <label>Precio promocional<input min="0.01" onChange={(event) => setPackageForm({ ...packageForm, current_price: event.target.value })} required step="0.01" type="number" value={packageForm.current_price} /></label>
                <label className="professional-form-wide">Descripción<textarea onChange={(event) => setPackageForm({ ...packageForm, description: event.target.value })} rows="2" value={packageForm.description} /></label>
                <div className="professional-form-wide">
                  <div className="professional-package-services-heading"><strong>Servicios y sesiones</strong><button className="professional-text-button" onClick={() => setPackageForm({ ...packageForm, services: [...packageForm.services, { service_id: '', quantity: '1' }] })} type="button">＋ Agregar servicio</button></div>
                  {packageForm.services.map((service, index) => (
                    <div className="professional-package-service-row" key={`service-${index}`}>
                      <select aria-label={`Servicio ${index + 1}`} onChange={(event) => changePackageService(index, 'service_id', event.target.value)} required value={service.service_id}>
                        <option value="">Seleccionar servicio</option>
                        {services
                          .filter((item) => !packageForm.services.some((other, otherIndex) => (
                            otherIndex !== index && Number(other.service_id) === item.service_id
                          )))
                          .map((item) => <option key={item.service_id} value={item.service_id}>{item.name}</option>)}
                      </select>
                      <input aria-label="Cantidad de sesiones" min="1" onChange={(event) => changePackageService(index, 'quantity', event.target.value)} required type="number" value={service.quantity} />
                      <button aria-label="Quitar servicio" className="professional-text-button is-danger" onClick={() => setPackageForm({ ...packageForm, services: packageForm.services.filter((_, itemIndex) => itemIndex !== index) })} type="button">Quitar</button>
                    </div>
                  ))}
                  <p className="professional-session-count">Total del paquete: {packageForm.services.reduce((total, service) => total + (Number(service.quantity) || 0), 0)} sesiones</p>
                </div>
                <div className="professional-package-image professional-form-wide">
                  <div className="professional-image-preview">
                    {packageForm.imagePreview
                      ? <img alt="Vista previa del paquete" src={packageForm.imagePreview} />
                      : <span aria-hidden="true">◇</span>}
                  </div>
                  <div><strong>Foto del paquete</strong><p>JPG, PNG o WebP; requiere Cloudinary configurado en el backend.</p><input accept="image/jpeg,image/png,image/webp" disabled={imageProcessing} onChange={changePackageImage} type="file" />
                    {packageForm.imagePreview && <button className="professional-text-button is-danger" onClick={() => setPackageForm({ ...packageForm, image_data: null, imagePreview: '' })} type="button">Quitar foto</button>}
                  </div>
                </div>
                <div className="professional-form-actions">
                  <button className="professional-primary-button" disabled={saving || imageProcessing || packageForm.services.length === 0} type="submit">{saving ? 'Guardando…' : editingPackageId ? 'Guardar paquete' : 'Crear paquete'}</button>
                  {editingPackageId && <button className="professional-secondary-button" onClick={() => { setPackageForm(blankPackage); setEditingPackageId(null) }} type="button">Cancelar</button>}
                </div>
              </form>
            </section>
            <section className="professional-panel">
              <div className="professional-panel-heading"><div><h2>Paquetes cargados</h2><p>Las sesiones totales se calculan sumando las cantidades por servicio.</p></div></div>
              <div className="professional-package-list">
                {packages.map((packageData) => (
                  <article className="professional-package-card" key={packageData.package_id}>
                    {packageData.image_url
                      ? <img alt="" src={packageData.image_url} />
                      : <div className="professional-package-placeholder" aria-hidden="true">◇</div>}
                    <div className="professional-package-copy">
                      <h3>{packageData.name}</h3>
                      <p>{packageData.description || 'Paquete de servicios'}</p>
                      <span>{packageData.session_count} sesiones · {packageData.services.map(({ service, quantity }) => `${quantity} × ${service.name}`).join(', ')}</span>
                    </div>
                    <strong>${Number(packageData.current_price).toLocaleString('es-AR')}</strong>
                    <div className="professional-item-actions"><button className="professional-text-button" onClick={() => startPackageEdit(packageData)} type="button">Modificar</button><button className="professional-text-button is-danger" onClick={() => removePackage(packageData.package_id)} type="button">Eliminar</button></div>
                  </article>
                ))}
                {!packages.length && <p className="professional-empty">Todavía no hay paquetes cargados.</p>}
              </div>
            </section>
          </div>
        )}

        {section === 'profile' && professionalProfile && (
          <div className="professional-content">
            <section className="professional-panel professional-profile-panel">
              <div className="professional-profile-intro">
                <span className="professional-profile-photo">
                  {professionalProfile.profile_photo
                    ? <img alt="" src={professionalProfile.profile_photo} />
                    : professionalProfile.first_name?.charAt(0) || 'P'}
                </span>
                <div>
                  <p className="professional-eyebrow">TU PERFIL</p>
                  <h2>{professionalProfile.first_name} {professionalProfile.last_name}</h2>
                  <p>{professionalProfile.specialty?.name || 'Sin especialidad asignada'}</p>
                </div>
              </div>
              <dl className="professional-profile-details">
                {[
                  ['Email', professionalProfile.email],
                  ['Teléfono', professionalProfile.phone],
                  ['Documento', professionalProfile.document_number],
                  ['Domicilio', professionalProfile.address],
                  ['Fecha de nacimiento', formatDate(professionalProfile.birth_date)],
                  ['Matrícula', professionalProfile.license_number],
                  ['Especialidad', professionalProfile.specialty?.name],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value || 'Sin información'}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        )}
      </section>

      {logoutConfirmation && (
        <LogoutConfirmation onCancel={() => setLogoutConfirmation(false)} onConfirm={logout} />
      )}
    </main>
  )
}

export default ProfessionalHomePage
