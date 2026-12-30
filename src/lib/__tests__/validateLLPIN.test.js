import { describe, expect, it } from 'vitest';
import { ISSUE_CODES } from '../issues.js';
import { normaliseLine } from '../normalise.js';
import { validateLLPIN } from '../validateLLPIN.js';

const codes = (issues) => issues.map((issue) => issue.code);

describe('validateLLPIN: valid input', () => {
  it.each(['AAB-1234', 'ADC-0001', 'ZZZ-9999', 'AAA-1000'])('accepts %s', (value) => {
    const result = validateLLPIN(value);
    expect(result.status).toBe('valid');
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('works with the output of normaliseLine()', () => {
    const input = '  aab - 1234 ';
    const { normalised, errors } = normaliseLine(input);
    expect(errors).toEqual([]);

    const result = validateLLPIN(normalised, { input, lineNumber: 3 });
    expect(result).toMatchObject({ input, lineNumber: 3, normalised: 'AAB-1234', status: 'valid' });
  });
});

describe('validateLLPIN: result shape', () => {
  it('returns the agreed lineResult keys', () => {
    expect(Object.keys(validateLLPIN('AAB-1234')).sort()).toEqual(
      [
        'entityType', 'errors', 'fields', 'input', 'lineNumber',
        'normalised', 'status', 'type', 'warnings',
      ],
    );
  });

  it('identifies an LLP and uses sensible defaults', () => {
    expect(validateLLPIN('AAB-1234')).toMatchObject({
      type: 'LLPIN',
      entityType: 'LLP',
      lineNumber: 1,
      input: 'AAB-1234',
    });
  });

  it('decodes nothing: all six fields are not applicable', () => {
    const { fields } = validateLLPIN('AAB-1234');
    expect(Object.keys(fields)).toHaveLength(6);
    for (const field of Object.values(fields)) {
      expect(field).toEqual({ raw: null, label: null, applicable: false });
    }
  });
});

describe('validateLLPIN: missing hyphen', () => {
  it('warns and suggests the hyphenated value', () => {
    const result = validateLLPIN('AAB1234');
    expect(result.status).toBe('warning');
    expect(result.errors).toEqual([]);
    expect(codes(result.warnings)).toEqual([ISSUE_CODES.MISSING_HYPHEN]);
    expect(result.warnings[0].suggestion).toBe('AAB-1234');
  });

  it('never changes the value itself', () => {
    expect(validateLLPIN('AAB1234').normalised).toBe('AAB1234');
  });

  it('is invalid, with no full suggestion, when a character is also wrong', () => {
    const result = validateLLPIN('AAB12O4');
    expect(result.status).toBe('invalid');
    expect(result.errors[0]).toMatchObject({ segment: 'number', start: 4, end: 7, suggestion: '0' });
    expect(result.warnings[0].suggestion).toBeNull();
  });
});

describe('validateLLPIN: 0000', () => {
  it('is a warning, not an error', () => {
    const result = validateLLPIN('AAB-0000');
    expect(result.status).toBe('warning');
    expect(result.errors).toEqual([]);
    expect(codes(result.warnings)).toEqual([ISSUE_CODES.ZERO_LLPIN_NUMBER]);
    expect(result.warnings[0]).toMatchObject({ start: 5, end: 8 });
  });

  it('is reported together with a missing hyphen', () => {
    const result = validateLLPIN('AAB0000');
    expect(codes(result.warnings)).toEqual([
      ISSUE_CODES.MISSING_HYPHEN,
      ISSUE_CODES.ZERO_LLPIN_NUMBER,
    ]);
    expect(result.warnings[0].suggestion).toBe('AAB-0000');
    expect(result.warnings[1]).toMatchObject({ start: 4, end: 7 });
  });
});

describe('validateLLPIN: wrong length', () => {
  it.each(['', 'A', 'AA-1234', 'AAB-123', 'AAB-12345', 'AAAB-1234', 'AAB123', 'AAB--1234'])(
    'rejects "%s"',
    (value) => {
      const result = validateLLPIN(value);
      expect(result.status).toBe('invalid');
      expect(codes(result.errors)).toEqual([ISSUE_CODES.INVALID_LENGTH]);
    },
  );

  it('states the actual length', () => {
    expect(validateLLPIN('AAB-12345').errors[0].message).toContain('this has 9');
  });
});

describe('validateLLPIN: hyphen position', () => {
  it.each(['AA-B1234', 'AAB1-234', 'AAB_1234', 'AAB/1234', 'AAB12345'])('rejects %s', (value) => {
    const result = validateLLPIN(value);
    expect(result.status).toBe('invalid');
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatchObject({ segment: 'hyphen', start: 4, end: 4 });
  });
});

describe('validateLLPIN: wrong characters', () => {
  it.each(['A1B-1234', 'A@B-1234', 'aab-1234'])('rejects the letters in %s', (value) => {
    const result = validateLLPIN(value);
    expect(codes(result.errors)).toEqual([ISSUE_CODES.INVALID_SEGMENT]);
    expect(result.errors[0]).toMatchObject({ segment: 'letters', start: 1, end: 3 });
  });

  it.each(['AAB-12A4', 'AAB-12.4', 'AAB-1-34'])('rejects the digits in %s', (value) => {
    const result = validateLLPIN(value);
    expect(codes(result.errors)).toEqual([ISSUE_CODES.INVALID_SEGMENT]);
    expect(result.errors[0]).toMatchObject({ segment: 'number', start: 5, end: 8 });
  });

  it('suggests O for a zero among the letters', () => {
    expect(validateLLPIN('A0B-1234').errors[0].suggestion).toBe('O');
  });

  it('suggests 0 for a letter O among the digits', () => {
    expect(validateLLPIN('AAB-12O4').errors[0].suggestion).toBe('0');
  });

  it('gives no suggestion for other mistakes', () => {
    expect(validateLLPIN('AAB-12A4').errors[0].suggestion).toBeNull();
  });

  it('reports both bad parts at once', () => {
    const result = validateLLPIN('12B-ABCD');
    expect(result.errors.map((error) => error.segment)).toEqual(['letters', 'number']);
  });
});