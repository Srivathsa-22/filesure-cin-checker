import { useState } from 'react'
import IdentifierForm from './components/IdentifierForm.jsx'
import ResultsTable from './components/ResultsTable.jsx'
import Summary from './components/Summary.jsx'
import { SAMPLE_INPUT } from './data/sampleInput.js'
import { processBatch } from './lib/processBatch.js'
import './App.css'

// The one sentence read out by screen readers after each check.
function announcement(batch) {
  if (!batch) return ''
  if (batch.status !== 'ok') return batch.message
  const { total, valid, warning, invalid } = batch.counts
  return `Lines checked: ${total}. Valid: ${valid}. Warning: ${warning}. Invalid: ${invalid}.`
}

function App() {
  const [text, setText] = useState('')
  const [batch, setBatch] = useState(null)
  // The text that produced the results, to spot later edits.
  const [checkedText, setCheckedText] = useState('')

  function validate() {
    setBatch(processBatch(text, { currentYear: new Date().getFullYear() }))
    setCheckedText(text)
  }

  function loadSample() {
    const wouldOverwrite = text.trim() !== '' && text !== SAMPLE_INPUT
    if (wouldOverwrite && !window.confirm('Replace your input with the sample?')) return
    setText(SAMPLE_INPUT)
    setBatch(null)
  }

  function clear() {
    setText('')
    setBatch(null)
  }

  const isStale = batch !== null && text !== checkedText

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <span className="brand-mark" aria-hidden="true">
            FS
          </span>
          <div>
            <h1>FileSure – CIN &amp; LLPIN Checker</h1>
            <p>Bulk format check for Indian company and LLP identifiers</p>
          </div>
        </div>
      </header>

      <main className="container">
        <p className="disclaimer">
          <strong>
            Format validation only. This tool does not verify company existence or current
            registration status against MCA records.
          </strong>
        </p>

        <IdentifierForm
          text={text}
          onChange={setText}
          onValidate={validate}
          onLoadSample={loadSample}
          onClear={clear}
        />

        <p className="visually-hidden" role="status">
          {announcement(batch)}
        </p>

        {batch && (
          <section className="results" aria-labelledby="results-heading">
            <h2 id="results-heading">Results</h2>
            {isStale && (
              <p className="notice">
                The input has changed. Select Validate to update these results.
              </p>
            )}
            {batch.status === 'ok' ? (
              <>
                <Summary counts={batch.counts} />
                <ResultsTable results={batch.results} />
              </>
            ) : (
              <p className="notice">{batch.message}</p>
            )}
          </section>
        )}
      </main>
    </>
  )
}

export default App
