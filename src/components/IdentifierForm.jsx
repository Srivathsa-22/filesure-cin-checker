function IdentifierForm({ text, onChange, onValidate, onLoadSample, onClear }) {
  function handleSubmit(event) {
    event.preventDefault()
    onValidate()
  }

  // Enter adds a new line, so Ctrl+Enter (Cmd+Enter on Mac) submits.
  function handleKeyDown(event) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      onValidate()
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <label htmlFor="identifiers">CINs and LLPINs</label>
      <p id="identifiers-help" className="help">
        One per line, up to 1,000 lines. Press Ctrl+Enter (Cmd+Enter on Mac) to validate.
      </p>
      {/* No maxLength: the browser would cut off a large paste without saying so. */}
      <textarea
        id="identifiers"
        aria-describedby="identifiers-help"
        rows={9}
        value={text}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={'U72900MH2015PTC123456\nAAB-1234'}
        spellCheck={false}
        autoCapitalize="characters"
        autoCorrect="off"
        autoComplete="off"
      />
      <div className="actions">
        <button type="submit" className="button primary">
          Validate
        </button>
        <button type="button" className="button" onClick={onLoadSample}>
          Load sample input
        </button>
        <button type="button" className="button ghost" onClick={onClear}>
          Clear
        </button>
      </div>
    </form>
  )
}

export default IdentifierForm
