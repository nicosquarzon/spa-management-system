function MandalaIcon({ className = '' }) {
  const petals = Array.from({ length: 8 }, (_, index) => index * 45)

  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 32 32" fill="none">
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

export default MandalaIcon
