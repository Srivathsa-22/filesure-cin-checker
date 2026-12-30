import DecodedFields from './DecodedFields.jsx'
import IssueList from './IssueList.jsx'
import StatusBadge from './StatusBadge.jsx'

const TYPED_PREVIEW_LENGTH = 80

// Error positions refer to the line as typed, so show it when cleaning changed it.
function TypedInput({ input, normalised }) {
  if (input === normalised) return null
  const shortened = input.length > TYPED_PREVIEW_LENGTH
  return (
    <p className="typed">
      As typed: <code>{shortened ? `${input.slice(0, TYPED_PREVIEW_LENGTH)}...` : input}</code>
    </p>
  )
}

// The roles keep table meaning for screen readers when mobile CSS stacks the cells.
function ResultRow({ result }) {
  const { lineNumber, input, normalised, type, entityType, status, fields, errors, warnings } =
    result

  return (
    <tr role="row" className={`row ${status}`}>
      <td role="cell" data-label="Line">
        {lineNumber}
      </td>
      <td role="cell" data-label="Identifier">
        <code className="identifier">{normalised}</code>
        <TypedInput input={input} normalised={normalised} />
      </td>
      <td role="cell" data-label="Type">
        <span className="entity">{entityType}</span>
        {type !== 'UNKNOWN' && <span className="muted block">{type}</span>}
      </td>
      <td role="cell" data-label="Status">
        <StatusBadge status={status} />
      </td>
      <td role="cell" data-label="Details">
        <IssueList title="Errors" kind="errors" issues={errors} />
        <IssueList title="Warnings" kind="warnings" issues={warnings} />
        <DecodedFields type={type} fields={fields} errors={errors} />
      </td>
    </tr>
  )
}

export default ResultRow
