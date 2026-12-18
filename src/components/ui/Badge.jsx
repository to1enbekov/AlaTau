export default function Badge({ children, variant = 'default', className = '' }) {
  const styles = {
    default: { background: 'var(--color-bg-secondary)', color: 'var(--color-text-secondary)' },
    dark: { background: 'rgba(0,0,0,0.5)', color: 'var(--color-white)', backdropFilter: 'blur(8px)' },
    success: { background: 'var(--color-legacy-e8f5e9)', color: 'var(--color-legacy-2e7d32)' },
    warning: { background: 'var(--color-legacy-fff3e0)', color: 'var(--color-legacy-e65100)' },
    danger: { background: 'var(--color-legacy-ffebee)', color: 'var(--color-legacy-c62828)' },
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold ${className}`}
      style={styles[variant] || styles.default}
    >
      {children}
    </span>
  )
}
