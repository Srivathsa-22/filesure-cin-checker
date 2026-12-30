const FIELD_LABELS = {
  listingStatus: 'Listing status',
  industryCode: 'Industry code',
  state: 'State / ROC',
  incorporationYear: 'Incorporation year',
  companyType: 'Company type',
  registrationNumber: 'Registration number',
}

// Shows the meaning with its code, for example "Karnataka (KA)".
function describe({ raw, label }) {
  if (label === null || label === raw) return raw
  return `${label} (${raw})`
}

// Only presents what the validator decoded. It decides nothing itself.
function DecodedFields({ type, fields, errors }) {
  if (type === 'LLPIN') {
    return <p className="muted">An LLPIN does not encode state, year or company type.</p>
  }

  const decoded = Object.entries(fields).filter(
    ([, field]) => field.applicable && field.raw !== null,
  )
  if (decoded.length === 0) return null

  return (
    <dl className="fields">
      {decoded.map(([key, field]) => (
        <div key={key}>
          <dt>{FIELD_LABELS[key]}</dt>
          <dd>
            {describe(field)}
            {errors.some((error) => error.segment === key) && ' – invalid'}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default DecodedFields
