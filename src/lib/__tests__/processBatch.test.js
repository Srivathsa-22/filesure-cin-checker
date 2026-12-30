import { describe, expect, it } from 'vitest';
import { ISSUE_CODES } from '../issues.js';
import { processBatch } from '../processBatch.js';

const currentYear = 2026;
const CIN = 'U72900MH2015PTC123456';
const LLPIN = 'AAB-1234';
const WARNING_CIN = 'U72900XX2015PTC123456';
const ZERO_COUNTS = { total: 0, valid: 0, warning: 0, invalid: 0 };

const run = (text, year = currentYear) => processBatch(text, { currentYear: year });
const first = (text, year) => run(text, year).results[0];
const codes = (issues) => issues.map((issue) => issue.code);
const positions = (issues) => issues.filter((i) => i.start !== null).map((i) => i.start);
const lines = (count, value = LLPIN) => Array(count).fill(value).join('\n');

function expectUndecoded(result) {
  expect(result).toMatchObject({ type: 'UNKNOWN', entityType: 'Unknown', status: 'invalid' });
  expect(result.warnings).toEqual([]);
  for (const field of Object.values(result.fields)) {
    expect(field).toEqual({ raw: null, label: null, applicable: false });
  }
}

describe('processBatch: output contract', () => {
  it('returns the agreed batch and line properties', () => {
    const batch = run(`${CIN}\n${LLPIN}\nhello`);
    expect(Object.keys(batch)).toEqual(['status', 'message', 'counts', 'results']);
    expect(batch).toMatchObject({ status: 'ok', message: null });

    for (const result of batch.results) {
      expect(Object.keys(result).sort()).toEqual(
        [
          'lineNumber', 'input', 'normalised', 'type', 'entityType',
          'status', 'fields', 'errors', 'warnings',
        ].sort(),
      );
      expect(Object.keys(result.fields)).toEqual([
        'listingStatus', 'industryCode', 'state',
        'incorporationYear', 'companyType', 'registrationNumber',
      ]);
    }
  });

  it('gives every issue the agreed properties', () => {
    const batch = run(`X729O0MH2027PTC123456\nAAB1234\nA\u200BB ${LLPIN} ${LLPIN}`);
    const issues = batch.results.flatMap((r) => [...r.errors, ...r.warnings]);
    expect(issues.length).toBeGreaterThan(5);
    for (const issue of issues) {
      expect(Object.keys(issue)).toEqual([
        'code', 'segment', 'start', 'end', 'message', 'suggestion',
      ]);
    }
  });

  it('decodes a CIN and marks its fields applicable', () => {
    const { fields } = first('L85110KA1981PLC013115');
    expect(fields.listingStatus.label).toBe('Listed');
    expect(fields.state.label).toBe('Karnataka');
    expect(fields.incorporationYear.label).toBe('1981');
    expect(fields.industryCode).toEqual({ raw: '85110', label: null, applicable: true });
    expect(Object.values(fields).every((field) => field.applicable)).toBe(true);
  });

  it('marks every LLPIN field not applicable', () => {
    const result = first(LLPIN);
    expect(result).toMatchObject({ type: 'LLPIN', entityType: 'LLP', status: 'valid' });
    expect(Object.values(result.fields).some((field) => field.applicable)).toBe(false);
  });

  it('never claims MCA verification', () => {
    const batch = run(`${CIN}\n${LLPIN}\n${WARNING_CIN}\nhello`);
    expect(JSON.stringify(batch)).not.toMatch(/verified|registered|exists/i);
  });
});

describe('processBatch: lines', () => {
  it.each([
    ['Windows', '\r\n'],
    ['Unix', '\n'],
    ['old Mac', '\r'],
  ])('keeps original line numbers with %s breaks', (_name, br) => {
    const batch = run(['', CIN, ' \t\u00A0', LLPIN, ''].join(br));
    expect(batch.results.map((r) => r.lineNumber)).toEqual([2, 4]);
    expect(batch.counts.total).toBe(2);
  });

  it('handles mixed line breaks', () => {
    const batch = run(`${CIN}\r\n${LLPIN}\r\r\n${LLPIN}\n${CIN}`);
    expect(batch.results.map((r) => r.lineNumber)).toEqual([1, 2, 4, 5]);
  });

  it('keeps the typed input and shows the cleaned value', () => {
    expect(first('  u72900mh2015ptc123456  ')).toMatchObject({
      input: '  u72900mh2015ptc123456  ',
      normalised: CIN,
      status: 'valid',
    });
  });

  it('checks duplicates separately', () => {
    expect(run(`${CIN}\n${CIN}`).counts).toEqual({ total: 2, valid: 2, warning: 0, invalid: 0 });
  });

  it('passes currentYear through', () => {
    const value = 'U72900MH2027PTC123456';
    expect(first(value, 2026).status).toBe('invalid');
    expect(first(value, 2027).status).toBe('valid');
  });
});

describe('processBatch: empty input', () => {
  it.each(['', '\n\n\n', '\r\n\r\n', '\r\r', '  \t \n\u00A0'])('returns empty for %j', (text) => {
    const batch = run(text);
    expect(batch).toMatchObject({ status: 'empty', counts: ZERO_COUNTS, results: [] });
    expect(batch.message).toMatch(/one per line/);
  });

  it('does not treat a hidden-character-only line as empty', () => {
    const batch = run('\u200B');
    expect(batch.status).toBe('ok');
    expectUndecoded(batch.results[0]);
  });
});

describe('processBatch: line limit', () => {
  it('processes exactly 1,000 non-blank lines', () => {
    const batch = run(lines(1000));
    expect(batch.status).toBe('ok');
    expect(batch.counts).toEqual({ total: 1000, valid: 1000, warning: 0, invalid: 0 });
    expect(batch.results[999].lineNumber).toBe(1000);
  });

  it('processes nothing at 1,001 lines and shows both numbers', () => {
    const batch = run(lines(1001));
    expect(batch).toMatchObject({ status: 'too-large', counts: ZERO_COUNTS, results: [] });
    expect(batch.message).toContain('1,001');
    expect(batch.message).toContain('1,000');
  });

  it('does not count blank lines', () => {
    expect(run(`\n\n${lines(1000)}\n\n`).status).toBe('ok');
  });
});

describe('processBatch: character limit', () => {
  // Newlines pad the total without making a long line.
  const textOfLength = (length) => LLPIN.padEnd(length, '\n');

  it('processes exactly 100,000 characters', () => {
    expect(run(textOfLength(100000)).status).toBe('ok');
  });

  it('processes nothing at 100,001 characters and shows both numbers', () => {
    const batch = run(textOfLength(100001));
    expect(batch).toMatchObject({ status: 'too-large', counts: ZERO_COUNTS, results: [] });
    expect(batch.message).toContain('100,001');
    expect(batch.message).toContain('100,000');
  });

  it('counts each character of a Windows line break', () => {
    expect(run(`${LLPIN}${'\r\n'.repeat(50000)}`).status).toBe('too-large');
  });

  it('applies to blank input too', () => {
    expect(run(' '.repeat(100001)).status).toBe('too-large');
  });
});

describe('processBatch: very long single line', () => {
  it.each([5000, 100000])('rejects %i characters with a short preview', (length) => {
    const result = first('A'.repeat(length));
    expectUndecoded(result);
    expect(codes(result.errors)).toEqual([ISSUE_CODES.LINE_TOO_LONG]);
    expect(result.input).toBe(`${'A'.repeat(40)}...`);
    expect(result.normalised).toBe(`${'A'.repeat(40)}...`);
    expect(result.errors[0].message).toContain(String(length));
  });

  it('does not apply the long-line rule to 4,999 characters', () => {
    expect(codes(first('A'.repeat(4999)).errors)).toEqual([ISSUE_CODES.UNKNOWN_FORMAT]);
  });

  it('measures the cleaned line, not the typed line', () => {
    expect(first(`${' '.repeat(6000)}${CIN}`).status).toBe('valid');
  });

  it('keeps hidden and non-ASCII errors alongside the length error', () => {
    const result = first(`\u200B${'A'.repeat(5000)}\u00E9`);
    expectUndecoded(result);
    expect(codes(result.errors)).toEqual([
      ISSUE_CODES.LINE_TOO_LONG,
      ISSUE_CODES.HIDDEN_CHARACTER,
      ISSUE_CODES.NON_ASCII_CHARACTER,
    ]);
    expect(positions(result.errors)).toEqual([1, 5002]);
  });

  it('keeps the multiple-identifier error alongside the length error', () => {
    const result = first(Array(250).fill(CIN).join(' '));
    expect(codes(result.errors)).toEqual([
      ISSUE_CODES.LINE_TOO_LONG,
      ISSUE_CODES.MULTIPLE_IDENTIFIERS,
    ]);
  });
});

describe('processBatch: hidden and non-ASCII characters', () => {
  it('reports every bad character with its position in the typed line', () => {
    const result = first('  U72900\u200BMH2015\u2013PTC\uFEFF');
    expectUndecoded(result);
    expect(positions(result.errors)).toEqual([9, 16, 20]);
    expect(codes(result.errors)).toEqual([
      ISSUE_CODES.HIDDEN_CHARACTER,
      ISSUE_CODES.NON_ASCII_CHARACTER,
      ISSUE_CODES.HIDDEN_CHARACTER,
    ]);
  });

  it('counts an emoji as one position', () => {
    expect(positions(first('\u{1F600}A\u00E9').errors)).toEqual([1, 3]);
  });

  it.each(['AAB\u20131234', `U72900\u200BMH2015PTC123456`])('decodes nothing for %j', (text) => {
    expectUndecoded(first(text));
  });

  it('adds no format error on top of the character error', () => {
    expect(codes(first('AAB\u20131234').errors)).toEqual([ISSUE_CODES.NON_ASCII_CHARACTER]);
  });

  it('does not leak errors into neighbouring lines', () => {
    const batch = run(`${CIN}\n${LLPIN}\u200B\n${LLPIN}`);
    expect(batch.results.map((r) => r.errors.length)).toEqual([0, 1, 0]);
  });
});

describe('processBatch: multiple identifiers', () => {
  it.each([`${CIN} ${CIN}`, `${CIN},${LLPIN}`, `${LLPIN}; AAB-1235`, `${LLPIN}\tAAB-1235`])(
    'rejects %j',
    (text) => {
      const result = first(text);
      expectUndecoded(result);
      expect(codes(result.errors)).toEqual([ISSUE_CODES.MULTIPLE_IDENTIFIERS]);
    },
  );

  it('combines it with character errors', () => {
    const result = first(`${LLPIN} AAB-1235 \u00E9`);
    expect(codes(result.errors)).toEqual([
      ISSUE_CODES.NON_ASCII_CHARACTER,
      ISSUE_CODES.MULTIPLE_IDENTIFIERS,
    ]);
  });
});

describe('processBatch: statuses and counts', () => {
  it('counts a mixed batch', () => {
    const batch = run([CIN, LLPIN, WARNING_CIN, 'AAB1234', 'hello', `${LLPIN}\u200B`].join('\n'));
    expect(batch.results.map((r) => r.status)).toEqual([
      'valid', 'valid', 'warning', 'warning', 'invalid', 'invalid',
    ]);
    expect(batch.counts).toEqual({ total: 6, valid: 2, warning: 2, invalid: 2 });
  });

  it('is invalid when a CIN has both errors and warnings, and keeps both', () => {
    const result = first('X72900XX2027ABC000000');
    expect(result.status).toBe('invalid');
    expect(codes(result.errors)).toEqual([
      ISSUE_CODES.INVALID_LISTING_STATUS,
      ISSUE_CODES.FUTURE_YEAR,
    ]);
    expect(codes(result.warnings)).toEqual([
      ISSUE_CODES.UNKNOWN_STATE_CODE,
      ISSUE_CODES.UNKNOWN_COMPANY_TYPE,
      ISSUE_CODES.ZERO_REGISTRATION_NUMBER,
    ]);
  });

  // checkIdentifier() sends only exact LLPIN shapes to the LLPIN validator.
  it('treats a near-miss LLPIN as an unknown format', () => {
    const result = first('AA01234');
    expectUndecoded(result);
    expect(codes(result.errors)).toEqual([ISSUE_CODES.UNKNOWN_FORMAT]);
  });
});

describe('processBatch: programming errors', () => {
  it.each([undefined, null, 123])('throws for text %j', (text) => {
    expect(() => processBatch(text, { currentYear })).toThrow(TypeError);
  });

  it.each([undefined, {}, { currentYear: '2026' }])('throws for options %j', (options) => {
    expect(() => processBatch(LLPIN, options)).toThrow(TypeError);
  });
});

// Numbers match the table in the requirements document.
describe('processBatch: approved test plan', () => {
  it.each([
    [1, 'L85110KA1981PLC013115', 'valid', 'CIN'],
    [2, '  u72900mh2015ptc123456  ', 'valid', 'CIN'],
    [3, 'U72900MH2015PTC12345', 'invalid', 'CIN'],
    [4, 'U72900MH2015PTC1234567', 'invalid', 'CIN'],
    [5, 'X72900MH2015PTC123456', 'invalid', 'CIN'],
    [6, 'U729O0MH2015PTC123456', 'invalid', 'CIN'],
    [7, 'X729O0MH2027PTC123456', 'invalid', 'CIN'],
    [8, WARNING_CIN, 'warning', 'CIN'],
    [9, 'U72900MH2015ABC123456', 'warning', 'CIN'],
    [10, 'U72900MH2027PTC123456', 'invalid', 'CIN'],
    [12, 'U72900MH1849PTC123456', 'warning', 'CIN'],
    [13, 'U72900MH2015PTC000000', 'warning', 'CIN'],
    [14, 'U72900OR2010PTC123456', 'valid', 'CIN'],
    [14, 'U72900OD2010PTC123456', 'valid', 'CIN'],
    [15, 'U72900DC2026PTC123456', 'warning', 'CIN'],
    [16, 'aab-1234', 'valid', 'LLPIN'],
    [17, 'AAB1234', 'warning', 'LLPIN'],
    [18, 'AAB-0000', 'warning', 'LLPIN'],
    [19, 'AA-1234', 'invalid', 'UNKNOWN'],
    [19, 'AAB-12345', 'invalid', 'UNKNOWN'],
    [20, 'AAB\u20131234', 'invalid', 'UNKNOWN'],
    [21, 'U72900\u200BMH2015PTC123456', 'invalid', 'UNKNOWN'],
    [22, 'hello', 'invalid', 'UNKNOWN'],
  ])('case %i: %j is %s (%s)', (_case, input, status, type) => {
    expect(first(input)).toMatchObject({ status, type });
  });
});