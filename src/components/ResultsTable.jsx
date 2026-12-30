import ResultRow from './ResultRow.jsx'

const COLUMNS = ['Line', 'Identifier', 'Type', 'Status', 'Details']

function ResultsTable({ results }) {
  return (
    <table role="table" className="results-table">
      <caption className="visually-hidden">Validation result for each line</caption>
      <thead role="rowgroup">
        <tr role="row">
          {COLUMNS.map((column) => (
            <th key={column} role="columnheader" scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {results.map((result) => (
          <ResultRow key={result.lineNumber} result={result} />
        ))}
      </tbody>
    </table>
  )
}

export default ResultsTable
