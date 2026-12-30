const ITEMS = [
  { key: 'total', label: 'Total' },
  { key: 'valid', label: 'Valid' },
  { key: 'warning', label: 'Warning' },
  { key: 'invalid', label: 'Invalid' },
]

function Summary({ counts }) {
  return (
    <dl className="summary">
      {ITEMS.map(({ key, label }) => (
        <div key={key} className={`summary-item ${key}`}>
          <dt>{label}</dt>
          <dd>{counts[key]}</dd>
        </div>
      ))}
    </dl>
  )
}

export default Summary
