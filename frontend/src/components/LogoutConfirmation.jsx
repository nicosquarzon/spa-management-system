import './LogoutConfirmation.css'

function LogoutConfirmation({ onCancel, onConfirm }) {
  return (
    <div className="logout-dialog-backdrop">
      <section
        aria-labelledby="logout-dialog-title"
        aria-modal="true"
        className="logout-dialog"
        role="alertdialog"
      >
        <span className="logout-dialog-mark" aria-hidden="true">↗</span>
        <h2 id="logout-dialog-title">¿Querés cerrar sesión?</h2>
        <p>Vas a salir de tu cuenta en este dispositivo.</p>
        <div className="logout-dialog-actions">
          <button className="logout-dialog-cancel" onClick={onCancel} type="button">
            Seguir en mi cuenta
          </button>
          <button className="logout-dialog-confirm" onClick={onConfirm} type="button">
            Cerrar sesión
          </button>
        </div>
      </section>
    </div>
  )
}

export default LogoutConfirmation
