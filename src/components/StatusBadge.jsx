// Text and a symbol, so the status never depends on colour alone.
const STATUSES = {
  valid: { label: 'Valid format', symbol: '✓' },
  warning: { label: 'Warning', symbol: '!' },
  invalid: { label: 'Invalid', symbol: '✕' },
}

function StatusBadge({ status }) {
  const { label, symbol } = STATUSES[status]
  return (
    <span className={`badge ${status}`}>
      <span aria-hidden="true">{symbol}</span> {label}
    </span>
  )
}

export default StatusBadge
