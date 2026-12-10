import { useEffect, useState } from 'react'
import MandalaIcon from '../components/MandalaIcon.jsx'
import LogoutConfirmation from '../components/LogoutConfirmation.jsx'
import './RoleHomePage.css'

const roleContent = {
  professional: {
    label: 'ESPACIO PROFESIONAL',
    title: 'Tu jornada, en equilibrio.',
    description: 'Pronto vas a poder consultar tu agenda y gestionar la atención desde este espacio.',
  },
  admin: {
    label: 'ADMINISTRACIÓN',
    title: 'Todo el centro, en un solo lugar.',
    description: 'Pronto vas a poder administrar el equipo, los servicios y la actividad del centro.',
  },
}

function RoleHomePage({ role }) {
  const [logoutConfirmation, setLogoutConfirmation] = useState(false)
  const content = roleContent[role]
  const expectedType = role === 'professional' ? 'professional' : null
  const isAdmin = window.sessionStorage.getItem('essence.groupName')?.toLowerCase().includes('admin')

  useEffect(() => {
    const hasSession = window.sessionStorage.getItem('essence.accessToken')
    const userType = window.sessionStorage.getItem('essence.userType')
    const authorized = role === 'professional'
      ? userType === expectedType
      : Boolean(isAdmin)

    if (!hasSession) {
      window.location.replace('/login')
    } else if (!authorized) {
      window.location.replace('/home')
    }
  }, [expectedType, isAdmin, role])

  const logout = () => {
    window.sessionStorage.removeItem('essence.accessToken')
    window.sessionStorage.removeItem('essence.userType')
    window.sessionStorage.removeItem('essence.groupName')
    window.sessionStorage.removeItem('essence.displayName')
    window.location.assign('/login')
  }

  if (!content) return null

  return (
    <main className="role-home">
      <header className="role-home-header">
        <a className="role-home-brand" href="/home" aria-label="Ir a mi inicio">
          <span><MandalaIcon /></span>
          <span>
            <strong>essence</strong>
            <small>BEAUTY &amp; RELAX</small>
          </span>
        </a>
        <button className="role-home-logout" onClick={() => setLogoutConfirmation(true)} type="button">
          Cerrar sesión
        </button>
      </header>

      <section className="role-home-content">
        <p className="role-home-kicker">{content.label}</p>
        <h1>{content.title}</h1>
        <p>{content.description}</p>
        <div className="role-home-card">
          <span aria-hidden="true"><MandalaIcon /></span>
          <div>
            <strong>Tu espacio está listo para crecer</strong>
            <p>Estamos preparando las herramientas para tu tipo de cuenta.</p>
          </div>
        </div>
      </section>

      {logoutConfirmation && (
        <LogoutConfirmation
          onCancel={() => setLogoutConfirmation(false)}
          onConfirm={logout}
        />
      )}
    </main>
  )
}

export default RoleHomePage
