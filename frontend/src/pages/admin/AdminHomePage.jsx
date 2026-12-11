import { useEffect, useMemo, useState } from 'react'
import MandalaIcon from '../../components/MandalaIcon.jsx'
import LogoutConfirmation from '../../components/LogoutConfirmation.jsx'
import { deleteAdminRecord, loadAdminResources, saveAdminRecord } from '../../services/admin.js'
import { readImageAsWebp } from '../../utils/readImageAsWebp.js'
import './AdminHomePage.css'

const sections = [
  { id: 'patients', label: 'Pacientes', title: 'Pacientes' },
  { id: 'professionals', label: 'Profesionales', title: 'Profesionales' },
  { id: 'appointments', label: 'Turnos', title: 'Turnos' },
  { id: 'payments', label: 'Pagos', title: 'Pagos' },
  { id: 'packages', label: 'Paquetes', title: 'Paquetes' },
  { id: 'packageBookings', label: 'Reservas de paquetes', title: 'Reservas de paquetes' },
  { id: 'specialties', label: 'Especialidades', title: 'Especialidades' },
  { id: 'services', label: 'Servicios', title: 'Servicios' },
]

const emptyData = {
  patients: [],
  professionals: [],
  appointments: [],
  payments: [],
  packages: [],
  packageBookings: [],
  specialties: [],
  services: [],
  groups: [],
}

const dateTimeInput = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

const dateInput = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

const toIsoDateTime = (value) => (value ? new Date(value).toISOString() : undefined)
const personName = (person) => [person?.first_name, person?.last_name].filter(Boolean).join(' ') || 'Sin paciente'
const money = (value) => `$${Number(value || 0).toLocaleString('es-AR')}`
const displayDateTime = (value) => value
  ? new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))
  : '—'
const displayDate = (value) => value
  ? new Intl.DateTimeFormat('es-AR', { dateStyle: 'short' }).format(new Date(value))
  : '—'

const statusNames = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  COMPLETED: 'Completado',
  CANCELLED: 'Cancelado',
  APPROVED: 'Aprobado',
  DENIED: 'Rechazado',
  ACTIVE: 'Activa',
  PENDING_PAYMENT: 'Pago pendiente',
}

const paymentTypeNames = { DEPOSIT: 'Seña', BALANCE: 'Saldo', FULL: 'Pago total' }
const methodNames = { CASH: 'Efectivo', TRANSFER: 'Transferencia', CARD: 'Tarjeta', MERCADOPAGO: 'Mercado Pago' }

const groupLabelMatches = (group, role) => {
  const name = group.name || ''
  return role === 'patient'
    ? /patient|paciente/i.test(name) && !/admin|administrador/i.test(name)
    : /professional|profesional/i.test(name) && !/admin|administrador/i.test(name)
}

function makeInitialForm(entity, record) {
  if (entity === 'patients' || entity === 'professionals') {
    return {
      first_name: record?.first_name || '',
      last_name: record?.last_name || '',
      email: record?.email || '',
      phone: record?.phone || '',
      document_number: record?.document_number || '',
      address: record?.address || '',
      birth_date: dateInput(record?.birth_date),
      ...(entity === 'professionals' ? {
        license_number: record?.license_number || '',
        specialty_id: record?.specialty_id ?? '',
      } : {}),
      account: {
        username: record?.user?.username || '',
        password: '',
        active: record?.user?.active ?? true,
        group_id: record?.user?.group_id ?? '',
      },
    }
  }
  if (entity === 'appointments') {
    return {
      datetime: dateTimeInput(record?.datetime),
      end_datetime: dateTimeInput(record?.end_datetime),
      status: record?.status || 'PENDING',
      notes: record?.notes || '',
      agreed_price: record?.agreed_price ?? '',
      patient_id: record?.patient_id ?? '',
      professional_id: record?.professional_id ?? '',
      service_id: record?.service_id ?? '',
      package_booking_id: record?.package_booking_id ?? '',
    }
  }
  if (entity === 'payments') {
    return {
      datetime: dateTimeInput(record?.datetime),
      amount: record?.amount ?? '',
      type: record?.type || 'FULL',
      payment_method: record?.payment_method || 'CASH',
      status: record?.status || 'PENDING',
      appointment_id: record?.appointment_id ?? '',
      package_booking_id: record?.package_booking_id ?? '',
    }
  }
  if (entity === 'packages') {
    return {
      name: record?.name || '',
      description: record?.description || '',
      current_price: record?.current_price ?? '',
      services: record?.services?.map(({ service_id, quantity }) => ({ service_id, quantity })) || [],
    }
  }
  if (entity === 'packageBookings') {
    return {
      booking_datetime: dateTimeInput(record?.booking_datetime),
      agreed_price: record?.agreed_price ?? '',
      status: record?.status || 'ACTIVE',
      patient_id: record?.patient_id ?? '',
      package_id: record?.package_id ?? '',
    }
  }
  if (entity === 'specialties') {
    return {
      name: record?.name || '',
      description: record?.description || '',
      image_data: undefined,
      imagePreview: record?.image_url || '',
    }
  }
  return {
    specialty_id: record?.specialty_id ?? '',
    name: record?.name || '',
    description: record?.description || '',
    current_price: record?.current_price ?? '',
    duration_minutes: record?.duration_minutes ?? 30,
    requiere_advance: record?.requiere_advance ?? false,
    advance_amount: record?.advance_amount ?? '',
  }
}

function InputField({ label, value, onChange, type = 'text', options = [], required = false, hint = '' }) {
  const id = `admin-field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return (
    <label className="admin-field" htmlFor={id}>
      <span>{label}{required ? ' *' : ''}</span>
      {type === 'select' ? (
        <select id={id} onChange={(event) => onChange(event.target.value)} required={required} value={value ?? ''}>
          <option value="">Seleccionar</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      ) : type === 'textarea' ? (
        <textarea id={id} onChange={(event) => onChange(event.target.value)} required={required} rows={3} value={value ?? ''} />
      ) : (
        <input
          id={id}
          onChange={(event) => onChange(event.target.value)}
          required={required}
          type={type}
          value={value ?? ''}
        />
      )}
      {hint && <small>{hint}</small>}
    </label>
  )
}

function AdminHomePage() {
  const token = window.sessionStorage.getItem('essence.accessToken')
  const groupName = window.sessionStorage.getItem('essence.groupName') || ''
  const authorized = /admin|administrador/i.test(groupName)
  const [data, setData] = useState(emptyData)
  const [section, setSection] = useState('patients')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [imageProcessing, setImageProcessing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editor, setEditor] = useState(null)
  const [form, setForm] = useState({})
  const [details, setDetails] = useState(null)
  const [logoutConfirmation, setLogoutConfirmation] = useState(false)
  const [filters, setFilters] = useState({
    from: '',
    to: '',
    appointmentStatus: '',
    paymentStatus: '',
    patient: '',
    specialty: '',
    service: '',
    method: '',
    concept: '',
    person: '',
  })

  const refresh = async () => {
    setError('')
    const updated = await loadAdminResources(token)
    setData(updated)
  }

  useEffect(() => {
    if (!token) {
      window.location.replace('/login')
      return
    }
    if (!authorized) {
      window.location.replace('/home')
      return
    }

    let active = true
    loadAdminResources(token)
      .then((resources) => {
        if (active) setData(resources)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [authorized, token])

  const openEditor = (entity, record = null) => {
    setError('')
    setNotice('')
    setEditor({ entity, record })
    setForm(makeInitialForm(entity, record))
  }

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }))
  const setAccountField = (name, value) => setForm((current) => ({
    ...current,
    account: { ...current.account, [name]: value },
  }))

  const changeSpecialtyImage = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    setImageProcessing(true)
    setError('')
    try {
      const imageData = await readImageAsWebp(file)
      setForm((current) => ({
        ...current,
        image_data: imageData,
        imagePreview: imageData,
      }))
    } catch (imageError) {
      setError(imageError.message)
    } finally {
      setImageProcessing(false)
      event.target.value = ''
    }
  }

  const filteredServices = useMemo(() => (
    filters.specialty
      ? data.services.filter((service) => String(service.specialty_id) === filters.specialty)
      : data.services
  ), [data.services, filters.specialty])

  const visibleAppointments = useMemo(() => data.appointments.filter((appointment) => {
    const from = filters.from ? new Date(filters.from).getTime() : null
    const to = filters.to ? new Date(filters.to).getTime() : null
    const time = new Date(appointment.datetime).getTime()
    const query = filters.patient.trim().toLocaleLowerCase('es-AR')
    const patient = appointment.patient
    const matchesPerson = !query || [
      patient?.first_name,
      patient?.last_name,
      patient?.document_number,
      personName(patient),
    ].some((value) => value?.toLocaleLowerCase('es-AR').includes(query))
    return (!from || time >= from) &&
      (!to || time <= to) &&
      (!filters.appointmentStatus || appointment.status === filters.appointmentStatus) &&
      matchesPerson &&
      (!filters.specialty || String(appointment.service?.specialty_id) === filters.specialty) &&
      (!filters.service || String(appointment.service_id) === filters.service)
  }), [data.appointments, filters])

  const visiblePayments = useMemo(() => data.payments.filter((payment) => {
    const from = filters.from ? new Date(filters.from).getTime() : null
    const to = filters.to ? new Date(filters.to).getTime() : null
    const time = new Date(payment.datetime).getTime()
    const patient = payment.appointment?.patient || payment.package_booking?.patient
    const query = filters.person.trim().toLocaleLowerCase('es-AR')
    const matchesPerson = !query || [
      patient?.first_name,
      patient?.last_name,
      patient?.document_number,
      personName(patient),
    ].some((value) => value?.toLocaleLowerCase('es-AR').includes(query))
    return (!from || time >= from) &&
      (!to || time <= to) &&
      (!filters.paymentStatus || payment.status === filters.paymentStatus) &&
      (!filters.method || payment.payment_method === filters.method) &&
      (!filters.concept || payment.type === filters.concept) &&
      matchesPerson
  }), [data.payments, filters])

  const serviceOptions = data.services.map((service) => ({
    value: service.service_id,
    label: `${service.name} · ${service.specialty?.name || 'Sin especialidad'}`,
  }))
  const professionalOptions = data.professionals.map((person) => ({
    value: person.person_id,
    label: personName(person),
  }))
  const patientOptions = data.patients.map((person) => ({
    value: person.person_id,
    label: `${personName(person)} · DNI ${person.document_number}`,
  }))
  const specialtyOptions = data.specialties.map((specialty) => ({
    value: specialty.specialty_id,
    label: specialty.name,
  }))
  const packageOptions = data.packages.map((packageData) => ({
    value: packageData.package_id,
    label: packageData.name,
  }))
  const bookingOptions = data.packageBookings.map((booking) => ({
    value: booking.booking_id,
    label: `${booking.package?.name || 'Paquete'} · ${personName(booking.patient)} · #${booking.booking_id}`,
  }))

  const submitEditor = async (event) => {
    event.preventDefault()
    if (!editor) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const { entity, record } = editor
      let payload = { ...form }

      if (entity === 'patients' || entity === 'professionals') {
        payload.birth_date = form.birth_date
        if (entity === 'professionals') {
          payload.license_number = form.license_number || null
          payload.specialty_id = form.specialty_id ? Number(form.specialty_id) : null
        }
        const account = { username: form.account.username, active: form.account.active }
        if (!record?.user || form.account.password) account.password = form.account.password
        if (form.account.group_id) account.group_id = Number(form.account.group_id)
        payload.account = account
        delete payload.password
      } else if (entity === 'appointments') {
        payload = {
          datetime: toIsoDateTime(form.datetime),
          status: form.status,
          notes: form.notes || null,
          agreed_price: form.agreed_price === '' ? null : Number(form.agreed_price),
          patient_id: form.patient_id ? Number(form.patient_id) : null,
          professional_id: Number(form.professional_id),
          service_id: form.service_id ? Number(form.service_id) : null,
          package_booking_id: form.package_booking_id ? Number(form.package_booking_id) : null,
        }
        if (form.end_datetime) payload.end_datetime = toIsoDateTime(form.end_datetime)
        else if (record) payload.end_datetime = null
      } else if (entity === 'payments') {
        payload = {
          datetime: toIsoDateTime(form.datetime),
          amount: Number(form.amount),
          type: form.type,
          payment_method: form.payment_method,
          status: form.status,
          appointment_id: form.appointment_id ? Number(form.appointment_id) : null,
          package_booking_id: form.package_booking_id ? Number(form.package_booking_id) : null,
        }
        if ((payload.appointment_id === null) === (payload.package_booking_id === null)) {
          throw new Error('El pago debe estar asociado a un turno o a una reserva de paquete, pero no a ambos.')
        }
      } else if (entity === 'packages') {
        payload = {
          name: form.name,
          description: form.description || null,
          current_price: Number(form.current_price),
          services: form.services,
        }
        if (payload.services.length === 0) throw new Error('Seleccioná al menos un servicio para el paquete.')
      } else if (entity === 'packageBookings') {
        payload = {
          booking_datetime: toIsoDateTime(form.booking_datetime),
          agreed_price: Number(form.agreed_price),
          status: form.status,
          patient_id: Number(form.patient_id),
          package_id: Number(form.package_id),
        }
      } else if (entity === 'services') {
        payload = {
          specialty_id: Number(form.specialty_id),
          name: form.name,
          description: form.description || null,
          current_price: Number(form.current_price),
          duration_minutes: Number(form.duration_minutes),
          requiere_advance: form.requiere_advance,
          advance_amount: form.requiere_advance ? Number(form.advance_amount) : null,
        }
      } else if (entity === 'specialties') {
        payload = {
          name: form.name,
          description: form.description || null,
          ...(form.image_data === undefined ? {} : { image_data: form.image_data }),
        }
      }

      await saveAdminRecord(token, entity, record?.[{
        patients: 'person_id',
        professionals: 'person_id',
        appointments: 'appointment_id',
        payments: 'payment_id',
        packages: 'package_id',
        packageBookings: 'booking_id',
        specialties: 'specialty_id',
        services: 'service_id',
      }[entity]] ?? null, payload)
      await refresh()
      setEditor(null)
      setNotice(`${sections.find(({ id }) => id === entity)?.title} guardado correctamente.`)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const deleteRecord = async (entity, record, idField) => {
    if (!window.confirm(`¿Querés eliminar este registro de ${sections.find(({ id }) => id === entity)?.title.toLowerCase()}?`)) return
    setError('')
    setNotice('')
    try {
      await deleteAdminRecord(token, entity, record[idField])
      await refresh()
      setNotice('El registro se eliminó correctamente.')
    } catch (deleteError) {
      setError(deleteError.message)
    }
  }

  const setFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }))

  const renderActions = (entity, record, idField, showDetails = false) => (
    <div className="admin-row-actions">
      {showDetails && <button className="admin-link-button" onClick={() => setDetails({ entity, record })} type="button">Detalle</button>}
      <button className="admin-link-button" onClick={() => openEditor(entity, record)} type="button">Editar</button>
      <button className="admin-link-button is-danger" onClick={() => deleteRecord(entity, record, idField)} type="button">Eliminar</button>
    </div>
  )

  const renderTable = (headers, rows) => (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>{rows.length ? rows : <tr><td className="admin-empty-row" colSpan={headers.length}>No hay registros para mostrar.</td></tr>}</tbody>
      </table>
    </div>
  )

  const sectionContent = () => {
    if (section === 'patients') {
      return renderTable(['Paciente', 'DNI', 'Contacto', 'Usuario', 'Acciones'], data.patients.map((person) => (
        <tr key={person.person_id}>
          <td>{personName(person)}</td><td>{person.document_number}</td><td>{person.email}<small>{person.phone}</small></td>
          <td>{person.user?.username || 'Sin usuario'}{person.user && <small>{person.user.active ? 'Activo' : 'Inactivo'}</small>}</td>
          <td>{renderActions('patients', person, 'person_id')}</td>
        </tr>
      )))
    }
    if (section === 'professionals') {
      return renderTable(['Profesional', 'DNI', 'Especialidad', 'Usuario', 'Acciones'], data.professionals.map((person) => (
        <tr key={person.person_id}>
          <td>{personName(person)}</td><td>{person.document_number}</td><td>{person.specialty?.name || '—'}</td>
          <td>{person.user?.username || 'Sin usuario'}{person.user && <small>{person.user.active ? 'Activo' : 'Inactivo'}</small>}</td>
          <td>{renderActions('professionals', person, 'person_id')}</td>
        </tr>
      )))
    }
    if (section === 'appointments') {
      return <>
        <div className="admin-filters">
          <InputField label="Desde" type="datetime-local" value={filters.from} onChange={(value) => setFilter('from', value)} />
          <InputField label="Hasta" type="datetime-local" value={filters.to} onChange={(value) => setFilter('to', value)} />
          <InputField label="Estado" type="select" value={filters.appointmentStatus} onChange={(value) => setFilter('appointmentStatus', value)} options={['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].map((value) => ({ value, label: statusNames[value] }))} />
          <InputField label="Paciente (DNI o nombre)" value={filters.patient} onChange={(value) => setFilter('patient', value)} />
          <InputField label="Especialidad" type="select" value={filters.specialty} onChange={(value) => { setFilter('specialty', value); setFilter('service', '') }} options={specialtyOptions} />
          <InputField label="Servicio" type="select" value={filters.service} onChange={(value) => setFilter('service', value)} options={filteredServices.map(({ service_id, name }) => ({ value: service_id, label: name }))} />
        </div>
        {renderTable(['Fecha y hora', 'Paciente', 'Especialidad / servicio', 'Profesional', 'Estado', 'Acciones'], visibleAppointments.map((appointment) => (
          <tr key={appointment.appointment_id}>
            <td>{displayDateTime(appointment.datetime)}</td><td>{personName(appointment.patient)}<small>{appointment.patient?.document_number || ''}</small></td>
            <td>{appointment.service?.specialty?.name || '—'}<small>{appointment.service?.name || 'Sin servicio'}</small></td>
            <td>{personName(appointment.professional)}</td><td><span className={`admin-status is-${appointment.status?.toLowerCase()}`}>{statusNames[appointment.status] || appointment.status}</span></td>
            <td>{renderActions('appointments', appointment, 'appointment_id', true)}</td>
          </tr>
        )))}
      </>
    }
    if (section === 'payments') {
      return <>
        <div className="admin-filters">
          <InputField label="Desde" type="datetime-local" value={filters.from} onChange={(value) => setFilter('from', value)} />
          <InputField label="Hasta" type="datetime-local" value={filters.to} onChange={(value) => setFilter('to', value)} />
          <InputField label="Estado" type="select" value={filters.paymentStatus} onChange={(value) => setFilter('paymentStatus', value)} options={['APPROVED', 'DENIED', 'PENDING'].map((value) => ({ value, label: statusNames[value] }))} />
          <InputField label="Medio de pago" type="select" value={filters.method} onChange={(value) => setFilter('method', value)} options={Object.entries(methodNames).map(([value, label]) => ({ value, label }))} />
          <InputField label="Concepto" type="select" value={filters.concept} onChange={(value) => setFilter('concept', value)} options={Object.entries(paymentTypeNames).map(([value, label]) => ({ value, label }))} />
          <InputField label="Persona (DNI o nombre)" value={filters.person} onChange={(value) => setFilter('person', value)} />
        </div>
        {renderTable(['Fecha y hora', 'Persona', 'Concepto', 'Medio', 'Estado', 'Importe', 'Acciones'], visiblePayments.map((payment) => {
          const patient = payment.appointment?.patient || payment.package_booking?.patient
          return (
            <tr key={payment.payment_id}>
              <td>{displayDateTime(payment.datetime)}</td><td>{personName(patient)}<small>{patient?.document_number || ''}</small></td>
              <td>{paymentTypeNames[payment.type] || payment.type}<small>{payment.appointment_id ? `Turno #${payment.appointment_id}` : `Reserva #${payment.package_booking_id}`}</small></td>
              <td>{methodNames[payment.payment_method] || payment.payment_method}</td>
              <td><span className={`admin-status is-${payment.status?.toLowerCase()}`}>{statusNames[payment.status] || payment.status}</span></td>
              <td>{money(payment.amount)}</td><td>{renderActions('payments', payment, 'payment_id', true)}</td>
            </tr>
          )
        }))}
      </>
    }
    if (section === 'packages') {
      return renderTable(['Paquete', 'Servicios incluidos', 'Sesiones', 'Precio', 'Acciones'], data.packages.map((packageData) => (
        <tr key={packageData.package_id}>
          <td>{packageData.name}<small>{packageData.description || ''}</small></td>
          <td>{packageData.services.map(({ service, quantity }) => `${service.name} × ${quantity}`).join(', ')}</td>
          <td>{packageData.session_count}</td><td>{money(packageData.current_price)}</td>
          <td>{renderActions('packages', packageData, 'package_id')}</td>
        </tr>
      )))
    }
    if (section === 'packageBookings') {
      return renderTable(['Reserva', 'Persona', 'Paquete', 'Fecha', 'Restantes', 'Estado', 'Acciones'], data.packageBookings.map((booking) => (
        <tr key={booking.booking_id}>
          <td>#{booking.booking_id}</td><td>{personName(booking.patient)}<small>{booking.patient?.document_number || ''}</small></td>
          <td>{booking.package?.name || '—'}</td><td>{displayDateTime(booking.booking_datetime)}</td>
          <td>{booking.remaining_sessions} de {booking.package?.session_count || 0}</td>
          <td><span className={`admin-status is-${booking.status?.toLowerCase()}`}>{statusNames[booking.status] || booking.status}</span></td>
          <td>{renderActions('packageBookings', booking, 'booking_id', true)}</td>
        </tr>
      )))
    }
    if (section === 'specialties') {
      return renderTable(['Especialidad', 'Imagen', 'Descripción', 'Servicios', 'Acciones'], data.specialties.map((specialty) => (
        <tr key={specialty.specialty_id}>
          <td>{specialty.name}</td><td>{specialty.image_url ? <img alt="" className="admin-specialty-thumbnail" src={specialty.image_url} /> : '—'}</td><td>{specialty.description || '—'}</td>
          <td>{data.services.filter((service) => service.specialty_id === specialty.specialty_id).length}</td>
          <td>{renderActions('specialties', specialty, 'specialty_id')}</td>
        </tr>
      )))
    }
    return <>
      <div className="admin-filters admin-filter-single">
        <InputField label="Listar por especialidad" type="select" value={filters.specialty} onChange={(value) => setFilter('specialty', value)} options={specialtyOptions} />
      </div>
      {renderTable(['Servicio', 'Especialidad', 'Duración', 'Precio', 'Seña', 'Acciones'], data.services
        .filter((service) => !filters.specialty || String(service.specialty_id) === filters.specialty)
        .map((service) => (
          <tr key={service.service_id}>
            <td>{service.name}<small>{service.description || ''}</small></td><td>{service.specialty?.name || '—'}</td>
            <td>{service.duration_minutes} min</td><td>{money(service.current_price)}</td>
            <td>{service.requiere_advance ? money(service.advance_amount) : 'No requiere'}</td>
            <td>{renderActions('services', service, 'service_id')}</td>
          </tr>
        )))}
    </>
  }

  const field = (name, label, options = {}) => (
    <InputField
      label={label}
      onChange={(value) => setField(name, value)}
      value={form[name]}
      {...options}
    />
  )

  const renderEditorFields = () => {
    const entity = editor.entity
    if (entity === 'patients' || entity === 'professionals') {
      const role = entity === 'patients' ? 'patient' : 'professional'
      const roleGroups = data.groups.filter((group) => groupLabelMatches(group, role))
      return <>
        <div className="admin-form-grid">
          {field('first_name', 'Nombre', { required: true })}
          {field('last_name', 'Apellido', { required: true })}
          {field('email', 'Email', { type: 'email', required: true })}
          {field('phone', 'Teléfono', { required: true })}
          {field('document_number', 'DNI', { required: true })}
          {field('birth_date', 'Fecha de nacimiento', { type: 'date', required: true })}
          {field('address', 'Domicilio', { required: true })}
          {entity === 'professionals' && field('license_number', 'Matrícula')}
          {entity === 'professionals' && field('specialty_id', 'Especialidad', { type: 'select', options: specialtyOptions })}
        </div>
        <div className="admin-account-fields">
          <h3>Usuario vinculado</h3>
          <div className="admin-form-grid">
            <InputField label="Nombre de usuario" onChange={(value) => setAccountField('username', value)} required value={form.account.username} />
            <InputField label={editor.record?.user ? 'Nueva contraseña (opcional)' : 'Contraseña'} onChange={(value) => setAccountField('password', value)} required={!editor.record?.user} type="password" value={form.account.password} />
            <InputField label="Grupo de permisos" onChange={(value) => setAccountField('group_id', value)} options={roleGroups.map((group) => ({ value: group.group_id, label: group.name }))} required={!editor.record?.user} type="select" value={form.account.group_id} />
            {editor.record?.user && (
              <InputField label="Cuenta" onChange={(value) => setAccountField('active', value === 'true')} options={[{ value: 'true', label: 'Activa' }, { value: 'false', label: 'Inactiva' }]} type="select" value={String(form.account.active)} />
            )}
          </div>
          {!roleGroups.length && <p className="admin-form-hint">No hay grupos de permisos disponibles para este tipo de cuenta.</p>}
        </div>
      </>
    }
    if (entity === 'appointments') return <div className="admin-form-grid">
      {field('datetime', 'Fecha y hora', { type: 'datetime-local', required: true })}
      {field('end_datetime', 'Finalización', { type: 'datetime-local' })}
      {field('status', 'Estado', { type: 'select', required: true, options: ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].map((value) => ({ value, label: statusNames[value] })) })}
      {field('patient_id', 'Paciente', { type: 'select', options: patientOptions })}
      {field('professional_id', 'Profesional', { type: 'select', options: professionalOptions, required: true })}
      {field('service_id', 'Servicio', { type: 'select', options: serviceOptions })}
      {field('package_booking_id', 'Reserva de paquete', { type: 'select', options: bookingOptions })}
      {field('agreed_price', 'Precio acordado', { type: 'number' })}
      {field('notes', 'Notas', { type: 'textarea' })}
    </div>
    if (entity === 'payments') return <div className="admin-form-grid">
      {field('datetime', 'Fecha y hora', { type: 'datetime-local', required: true })}
      {field('amount', 'Importe', { type: 'number', required: true })}
      {field('type', 'Concepto', { type: 'select', required: true, options: Object.entries(paymentTypeNames).map(([value, label]) => ({ value, label })) })}
      {field('payment_method', 'Medio de pago', { type: 'select', required: true, options: Object.entries(methodNames).map(([value, label]) => ({ value, label })) })}
      {field('status', 'Estado', { type: 'select', required: true, options: ['APPROVED', 'DENIED', 'PENDING'].map((value) => ({ value, label: statusNames[value] })) })}
      {field('appointment_id', 'Turno asociado', { type: 'select', options: data.appointments.map((appointment) => ({ value: appointment.appointment_id, label: `#${appointment.appointment_id} · ${personName(appointment.patient)} · ${displayDateTime(appointment.datetime)}` })) })}
      {field('package_booking_id', 'Reserva asociada', { type: 'select', options: bookingOptions })}
      <p className="admin-form-hint">Asociá el pago a un único turno o a una reserva de paquete.</p>
    </div>
    if (entity === 'packages') return <>
      <div className="admin-form-grid">
        {field('name', 'Nombre del paquete', { required: true })}
        {field('current_price', 'Precio', { type: 'number', required: true })}
        {field('description', 'Descripción', { type: 'textarea' })}
      </div>
      <fieldset className="admin-services-picker">
        <legend>Servicios incluidos</legend>
        {data.services.map((service) => {
          const included = form.services.some((item) => item.service_id === service.service_id)
          const quantity = form.services.find((item) => item.service_id === service.service_id)?.quantity || 1
          return (
            <div className="admin-service-choice" key={service.service_id}>
              <label>
                <input
                  checked={included}
                  onChange={() => setField('services', included
                    ? form.services.filter((item) => item.service_id !== service.service_id)
                    : [...form.services, { service_id: service.service_id, quantity: 1 }])}
                  type="checkbox"
                />
                <span>{service.name}<small>{service.specialty?.name}</small></span>
              </label>
              {included && <input aria-label={`Cantidad de ${service.name}`} min="1" onChange={(event) => setField('services', form.services.map((item) => item.service_id === service.service_id ? { ...item, quantity: Number(event.target.value) } : item))} type="number" value={quantity} />}
            </div>
          )
        })}
      </fieldset>
    </>
    if (entity === 'packageBookings') return <div className="admin-form-grid">
      {field('patient_id', 'Paciente', { type: 'select', options: patientOptions, required: true })}
      {field('package_id', 'Paquete', { type: 'select', options: packageOptions, required: true })}
      {field('booking_datetime', 'Fecha y hora de reserva', { type: 'datetime-local', required: true })}
      {field('agreed_price', 'Precio acordado', { type: 'number', required: true })}
      {field('status', 'Estado', { type: 'select', required: true, options: ['ACTIVE', 'PENDING_PAYMENT', 'COMPLETED', 'CANCELLED'].map((value) => ({ value, label: statusNames[value] || value })) })}
    </div>
    if (entity === 'specialties') return <>
      <div className="admin-form-grid">
        {field('name', 'Nombre', { required: true })}
        {field('description', 'Descripción', { type: 'textarea' })}
      </div>
      <div className="admin-specialty-image-editor">
        <div className="admin-specialty-image-preview">
          {form.imagePreview
            ? <img alt="Vista previa de la especialidad" src={form.imagePreview} />
            : <span aria-hidden="true">◇</span>}
        </div>
        <div>
          <strong>Imagen de la especialidad</strong>
          <p>JPG, PNG o WebP; requiere Cloudinary configurado en el backend.</p>
          <input accept="image/jpeg,image/png,image/webp" disabled={imageProcessing} onChange={changeSpecialtyImage} type="file" />
          {form.imagePreview && <button className="admin-link-button is-danger" onClick={() => setForm((current) => ({ ...current, image_data: null, imagePreview: '' }))} type="button">Quitar imagen</button>}
        </div>
      </div>
    </>
    return <div className="admin-form-grid">
      {field('specialty_id', 'Especialidad', { type: 'select', options: specialtyOptions, required: true })}
      {field('name', 'Nombre del servicio', { required: true })}
      {field('current_price', 'Precio', { type: 'number', required: true })}
      {field('duration_minutes', 'Duración (minutos)', { type: 'number', required: true })}
      <label className="admin-field admin-service-advance-toggle">
        <span>Requiere seña</span>
        <input checked={Boolean(form.requiere_advance)} onChange={(event) => setField('requiere_advance', event.target.checked)} type="checkbox" />
      </label>
      {form.requiere_advance && field('advance_amount', 'Importe de la seña', { type: 'number', required: true })}
      {field('description', 'Descripción', { type: 'textarea' })}
    </div>
  }

  const renderDetails = () => {
    if (!details) return null
    const { entity, record } = details
    if (entity === 'packageBookings') {
      const consumed = record.appointments.filter((appointment) => appointment.status !== 'CANCELLED')
      return (
        <>
          <p><strong>Paciente:</strong> {personName(record.patient)} · DNI {record.patient?.document_number}</p>
          <p><strong>Paquete:</strong> {record.package?.name} · {money(record.agreed_price)}</p>
          <p><strong>Reservado:</strong> {displayDateTime(record.booking_datetime)} · <strong>Restantes:</strong> {record.remaining_sessions} de {record.package?.session_count}</p>
          <h3>Servicios consumidos y restantes</h3>
          <div className="admin-detail-service-list">
            {record.package?.services.map(({ service, quantity }) => {
              const used = consumed.filter((appointment) => appointment.service_id === service.service_id)
              return <article key={service.service_id}>
                <strong>{service.name}</strong>
                <span>Consumidos: {used.length} / {quantity}</span>
                <span>Restantes: {Math.max(quantity - used.length, 0)}</span>
                {used.map((appointment) => <small key={appointment.appointment_id}>{displayDateTime(appointment.datetime)} · {statusNames[appointment.status] || appointment.status}</small>)}
              </article>
            })}
          </div>
        </>
      )
    }
    const patient = record.appointment?.patient || record.package_booking?.patient
    const appointment = record.appointment
    const booking = record.package_booking
    return (
      <>
        <h3>Persona que pagó</h3>
        {patient ? <dl className="admin-detail-grid">
          <dt>ID de persona</dt><dd>{patient.person_id}</dd>
          <dt>Nombre y apellido</dt><dd>{personName(patient)}</dd>
          <dt>DNI</dt><dd>{patient.document_number || '—'}</dd>
          <dt>Email</dt><dd>{patient.email || '—'}</dd>
          <dt>Teléfono</dt><dd>{patient.phone || '—'}</dd>
          <dt>Domicilio</dt><dd>{patient.address || '—'}</dd>
          <dt>Fecha de nacimiento</dt><dd>{displayDate(patient.birth_date)}</dd>
          {patient.profile_photo && <><dt>Foto de perfil</dt><dd><img alt={`Foto de ${personName(patient)}`} className="admin-payment-person-photo" src={patient.profile_photo} /></dd></>}
        </dl> : <p>No se encontró la persona asociada al pago.</p>}
        <h3>Concepto y referencia</h3>
        {appointment ? <p>Turno #{appointment.appointment_id} · {displayDateTime(appointment.datetime)} · {appointment.service?.name || 'Servicio'} · Profesional: {personName(appointment.professional)}</p>
          : <p>Reserva #{booking?.booking_id} · {booking?.package?.name || 'Paquete'} · {displayDateTime(booking?.booking_datetime)}</p>}
        <h3>Datos del pago</h3>
        <dl className="admin-detail-grid">
          <dt>Identificador</dt><dd>#{record.payment_id}</dd>
          <dt>Fecha y hora</dt><dd>{displayDateTime(record.datetime)}</dd>
          <dt>Importe</dt><dd>{money(record.amount)}</dd>
          <dt>Concepto</dt><dd>{paymentTypeNames[record.type] || record.type}</dd>
          <dt>Medio de pago</dt><dd>{methodNames[record.payment_method] || record.payment_method}</dd>
          <dt>Estado</dt><dd>{statusNames[record.status] || record.status}</dd>
          {record.preference_id && <><dt>Preferencia Mercado Pago</dt><dd>{record.preference_id}</dd></>}
          {record.provider_payment_id && <><dt>Pago Mercado Pago</dt><dd>{record.provider_payment_id}</dd></>}
          {record.checkout_url && <><dt>Checkout</dt><dd><a href={record.checkout_url} rel="noopener noreferrer" target="_blank">Abrir checkout</a></dd></>}
        </dl>
      </>
    )
  }

  const selectedSection = sections.find(({ id }) => id === section)
  const isEditing = Boolean(editor?.record)

  const logout = () => {
    window.sessionStorage.removeItem('essence.accessToken')
    window.sessionStorage.removeItem('essence.userType')
    window.sessionStorage.removeItem('essence.groupName')
    window.sessionStorage.removeItem('essence.displayName')
    window.location.assign('/login')
  }

  if (loading) return <main className="admin-loading" role="status">Cargando administración...</main>

  return (
    <main className="admin-dashboard">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/home">
          <span><MandalaIcon /></span>
          <span><strong>essence</strong><small>ADMINISTRACIÓN</small></span>
        </a>
        <nav aria-label="Secciones de administración">
          {sections.map((item) => (
            <button className={section === item.id ? 'is-active' : ''} key={item.id} onClick={() => { setSection(item.id); setNotice(''); setError('') }} type="button">
              <span>{item.label}</span>
              <small>{data[item.id]?.length ?? 0}</small>
            </button>
          ))}
        </nav>
        <button className="admin-logout" onClick={() => setLogoutConfirmation(true)} type="button">Cerrar sesión</button>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div><p>GESTIÓN DEL CENTRO</p><h1>{selectedSection.title}</h1></div>
          <button className="admin-create-button" onClick={() => openEditor(section)} type="button">+ Crear registro</button>
        </header>
        {error && !editor && <p className="admin-message is-error" role="alert">{error}</p>}
        {notice && <p className="admin-message is-success" role="status">{notice}</p>}
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div><h2>{selectedSection.title}</h2><p>{section === 'appointments' || section === 'payments' ? 'Filtrá los registros usando los criterios disponibles.' : 'Consultá y administrá los registros del sistema.'}</p></div>
            <span>{section === 'appointments' ? visibleAppointments.length : section === 'payments' ? visiblePayments.length : data[section].length} registros</span>
          </div>
          {sectionContent()}
        </section>
      </section>

      {editor && (
        <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setEditor(null) }}>
          <section aria-labelledby="admin-editor-title" aria-modal="true" className="admin-modal" role="dialog">
            <header><div><p>{isEditing ? 'EDITAR REGISTRO' : 'NUEVO REGISTRO'}</p><h2 id="admin-editor-title">{isEditing ? 'Editar' : 'Crear'} {selectedSection && editor.entity === section ? selectedSection.title.toLowerCase() : sections.find(({ id }) => id === editor.entity)?.title.toLowerCase()}</h2></div>
              <button aria-label="Cerrar" className="admin-modal-close" onClick={() => setEditor(null)} type="button">×</button></header>
            <form onSubmit={submitEditor}>
              {error && <p className="admin-message is-error" role="alert">{error}</p>}
              {renderEditorFields()}
              <footer><button className="admin-cancel-button" onClick={() => setEditor(null)} type="button">Cancelar</button><button className="admin-create-button" disabled={saving || imageProcessing} type="submit">{imageProcessing ? 'Procesando imagen...' : saving ? 'Guardando...' : 'Guardar'}</button></footer>
            </form>
          </section>
        </div>
      )}

      {details && (
        <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetails(null) }}>
          <section aria-labelledby="admin-detail-title" aria-modal="true" className="admin-modal admin-detail-modal" role="dialog">
            <header><div><p>DETALLE</p><h2 id="admin-detail-title">{details.entity === 'payments' ? `Pago #${details.record.payment_id}` : `Reserva #${details.record.booking_id}`}</h2></div>
              <button aria-label="Cerrar" className="admin-modal-close" onClick={() => setDetails(null)} type="button">×</button></header>
            <div className="admin-detail-content">{renderDetails()}</div>
          </section>
        </div>
      )}

      {logoutConfirmation && <LogoutConfirmation onCancel={() => setLogoutConfirmation(false)} onConfirm={logout} />}
    </main>
  )
}

export default AdminHomePage
