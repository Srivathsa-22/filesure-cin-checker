import { describe, expect, it } from 'vitest';
import { checkIdentifier } from '../checkIdentifier.js';
import { ISSUE_CODES } from '../issues.js';
import { normaliseLine } from '../normalise.js';
import { validateCIN } from '../validateCIN.js';
import { validateLLPIN } from '../validateLLPIN.js';

const currentYear = 2026;
const CIN = 'U72900MH2015PTC123456';

// Runs a line the same way the app will: clean it first, then check it.
function check(input) {
  const { normalised, errors } = normaliseLine(input);
  return checkIdentifier(normalised, { currentYear, input, errors });
}

const codes = (issues) => issues.map((issue) => issue.code);

function expectUnknown(result, code = ISSUE_CODES.UNKNOWN_FORMAT) {
  expect(result).toMatchObject({ type: 'UNKNOWN', entityType: 'Unknown', status: 'invalid' });
  expect(codes(result.errors)).toContain(code);
  expect(result.warnings).toEqual([]);
  expect(Object.values(result.fields)).toHaveLength(6);
  for (const field of Object.values(result.fields)) {
    expect(field).toEqual({ raw: null, label: null, applicable: false });
  }
}

describe('checkIdentifier: CIN', () => {
  it.each([
    CIN,
    'L85110KA1981PLC013115',
    'X729O0MH2027PTC123456', // several errors
    'U72900XX2015PTC123456', // warning
    'U72900MH2015PTC12345', // 20 characters
    'U72900MH2015PTC1234567', // 22 characters
  ])('returns exactly what validateCIN returns for %s', (value) => {
    const options = { currentYear, lineNumber: 4, input: value.toLowerCase() };
    expect(checkIdentifier(value, options)).toEqual(validateCIN(value, options));
  });

  it.each([18, 24])('treats %i characters as a CIN attempt', (length) => {
    const result = checkIdentifier('U'.repeat(length), { currentYear });
    expect(result.type).toBe('CIN');
    expect(codes(result.errors)).toEqual([ISSUE_CODES.INVALID_LENGTH]);
  });

  it.each([17, 25])('does not treat %i characters as a CIN', (length) => {
    expectUnknown(checkIdentifier('U'.repeat(length), { currentYear }));
  });

  it('passes currentYear through', () => {
    const value = 'U72900MH2027PTC123456';
    expect(checkIdentifier(value, { currentYear: 2026 }).status).toBe('invalid');
    expect(checkIdentifier(value, { currentYear: 2027 }).status).toBe('valid');
  });

  it('needs currentYear for a CIN, as validateCIN does', () => {
    expect(() => checkIdentifier(CIN)).toThrow(TypeError);
  });
});

describe('checkIdentifier: LLPIN', () => {
  it.each(['AAB-1234', 'AAB1234', 'AAB-0000'])(
    'returns exactly what validateLLPIN returns for %s',
    (value) => {
      const options = { currentYear, lineNumber: 2, input: value };
      expect(checkIdentifier(value, options)).toEqual(validateLLPIN(value, options));
    },
  );

  it('does not need currentYear', () => {
    expect(checkIdentifier('AAB-1234').status).toBe('valid');
  });

  it('works for lowercase input after cleaning', () => {
    expect(check('  aab-1234 ')).toMatchObject({ type: 'LLPIN', status: 'valid' });
  });
});

describe('checkIdentifier: unknown formats', () => {
  it.each([
    'F04662', // secondary-source FCRN example
    'FAAA-1234', // not a verified format of anything we support
    'AA-1234',
    'AAB-12345',
    'AAB-12O4',
    'AAB_1234',
    'HELLO',
    '123456',
    'U72900-MH2015PTC12345',
  ])('rejects %s', (value) => {
    expectUnknown(checkIdentifier(value, { currentYear }));
  });
});

describe('checkIdentifier: malformed input', () => {
  it.each(['', undefined, null, 1234, {}, []])('handles %j without crashing', (value) => {
    expectUnknown(checkIdentifier(value, { currentYear }));
  });

  it('rejects a long dash', () => {
    expectUnknown(check('AAB\u20131234'), ISSUE_CODES.NON_ASCII_CHARACTER);
  });

  it('decodes nothing for a CIN with a zero-width space', () => {
    expectUnknown(check(`U72900\u200BMH2015PTC123456`), ISSUE_CODES.HIDDEN_CHARACTER);
  });

  it.each([`${CIN} ${CIN}`, 'AAB-1234, AAB-1235'])('rejects two identifiers: %s', (input) => {
    const result = check(input);
    expectUnknown(result, ISSUE_CODES.MULTIPLE_IDENTIFIERS);
    expect(result.errors).toHaveLength(1);
  });

  it('keeps the line number and the typed input', () => {
    const result = checkIdentifier('HELLO', { lineNumber: 7, input: ' hello ' });
    expect(result).toMatchObject({ lineNumber: 7, input: ' hello ', normalised: 'HELLO' });
  });
});

describe('checkIdentifier: very long line', () => {
  it('shortens a line of 5,000 characters', () => {
    const result = check('A'.repeat(5000));
    expectUnknown(result, ISSUE_CODES.LINE_TOO_LONG);
    expect(result.input).toBe(`${'A'.repeat(40)}...`);
    expect(result.normalised).toBe(`${'A'.repeat(40)}...`);
    expect(result.errors[0].message).toContain('5000');
  });

  it('does not use the long-line error for 4,999 characters', () => {
    expectUnknown(check('A'.repeat(4999)));
  });

  it('reports one error, not one per bad character', () => {
    expect(check('\u00E9'.repeat(6000)).errors).toHaveLength(1);
  });
});

describe('checkIdentifier: result shape and honesty', () => {
  it('has the same keys for all three types', () => {
    const keys = (value) => Object.keys(checkIdentifier(value, { currentYear })).sort();
    expect(keys('HELLO')).toEqual(keys(CIN));
    expect(keys('HELLO')).toEqual(keys('AAB-1234'));
  });

  it('never claims MCA verification', () => {
    for (const value of [CIN, 'AAB-1234', 'HELLO']) {
      const result = checkIdentifier(value, { currentYear });
      expect(JSON.stringify(result)).not.toMatch(/verified|registered|exists/i);
    }
  });
});