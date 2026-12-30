import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from '../../App.jsx'
import { SAMPLE_INPUT } from '../../data/sampleInput.js'
import { processBatch } from '../../lib/processBatch.js'
import ResultsTable from '../ResultsTable.jsx'
import Summary from '../Summary.jsx'

// Renders to an HTML string, so no browser or extra test library is needed.
const run = (text) => processBatch(text, { currentYear: 2026 })
const table = (text) =>
  renderToStaticMarkup(createElement(ResultsTable, { results: run(text).results }))

describe('App', () => {
  const html = renderToStaticMarkup(createElement(App))

  it('shows the heading, labelled textarea, buttons and disclaimer', () => {
    expect(html).toContain('FileSure – CIN &amp; LLPIN Checker')
    expect(html).toContain('<label for="identifiers">')
    expect(html).toContain('Validate')
    expect(html).toContain('Load sample input')
    expect(html).toContain(
      'Format validation only. This tool does not verify company existence or current ' +
        'registration status against MCA records.',
    )
  })

  it('does not limit the textarea length', () => {
    expect(html).not.toMatch(/maxlength/i)
  })

  it('has no results before validating', () => {
    expect(html).not.toContain('results-heading')
  })
})

describe('sample input', () => {
  it('shows all three statuses', () => {
    expect(run(SAMPLE_INPUT).counts).toEqual({ total: 7, valid: 3, warning: 2, invalid: 2 })
  })
})

describe('Summary', () => {
  it('shows the four counts', () => {
    const counts = { total: 6, valid: 3, warning: 2, invalid: 1 }
    const html = renderToStaticMarkup(createElement(Summary, { counts }))
    for (const [label, value] of [['Total', 6], ['Valid', 3], ['Warning', 2], ['Invalid', 1]]) {
      expect(html).toContain(`<dt>${label}</dt><dd>${value}</dd>`)
    }
  })
})

describe('ResultsTable', () => {
  it('shows decoded CIN fields', () => {
    const html = table('L85110KA1981PLC013115')
    expect(html).toContain('Valid format')
    expect(html).toContain('Listed (L)')
    expect(html).toContain('Karnataka (KA)')
    expect(html).toContain('1981')
  })

  it('explains that an LLPIN encodes nothing', () => {
    expect(table('AAB-1234')).toContain('does not encode')
  })

  it('marks a bad segment and shows the error', () => {
    const html = table('U729O0MH2015PTC123456')
    expect(html).toContain('729O0 – invalid')
    expect(html).toContain('Did you mean the digit 0')
  })

  it('shows warnings', () => {
    expect(table('AAB1234')).toContain('The hyphen is missing')
  })

  it('limits a long error list and says how many more', () => {
    const html = table('é'.repeat(20))
    expect(html).toContain('And 15 more.')
  })

  it('escapes typed HTML', () => {
    expect(table('<img src=x>')).not.toContain('<img')
  })
})
