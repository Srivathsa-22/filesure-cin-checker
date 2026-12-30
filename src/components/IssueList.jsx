// A badly pasted line can have thousands of errors, so only the first few are listed.
const MAX_SHOWN = 5

function IssueList({ title, kind, issues }) {
  if (issues.length === 0) return null
  const hidden = issues.length - MAX_SHOWN

  return (
    <div className={`issues ${kind}`}>
      <h3>{title}</h3>
      <ul>
        {issues.slice(0, MAX_SHOWN).map((issue, index) => (
          <li key={index}>{issue.message}</li>
        ))}
        {hidden > 0 && <li>And {hidden} more.</li>}
      </ul>
    </div>
  )
}

export default IssueList
