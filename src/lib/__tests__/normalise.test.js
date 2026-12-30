import { describe, expect, it } from 'vitest';
import { ISSUE_CODES } from '../issues.js';
import { normaliseLine, splitLines } from '../normalise.js';

const CIN = 'U72900MH2015PTC123456';
const codes = (input) => normaliseLine(input).errors.map((error) => error.code);

describe('splitLines', () => {
  it.each([
    ['Windows', '\r\n'],
    ['Unix', '\n'],
    ['old Mac', '\r'],
  ])('accepts %s line breaks', (_name, lineBreak) => {
    expect(splitLines(`${CIN}${lineBreak}AAB-1234`)).toEqual([
      { lineNumber: 1, input: CIN },
      { lineNumber: 2, input: 'AAB-1234' },
    ]);
  });

  it('skips blank lines but keeps the original line numbers', () => {
    const lines = splitLines(`\r\n${CIN}\r\n \t\u00A0\r\nAAB-1234\r\n`);
    expect(lines.map((line) => line.lineNumber)).toEqual([2, 4]);
  });

  it.each(['', '\n\n\n', '\r\n\r\n', '  \t \n\u00A0'])('returns nothing for %j', (text) => {
    expect(splitLines(text)).toEqual([]);
  });

  it('keeps each line exactly as typed', () => {
    expect(splitLines('  aab-1234  ')[0].input).toBe('  aab-1234  ');
  });

  it('keeps duplicate identifiers as separate lines', () => {
    expect(splitLines(`${CIN}\n${CIN}`)).toHaveLength(2);
  });

  it('does not treat a hidden-character-only line as blank', () => {
    expect(splitLines('\u200B')).toHaveLength(1);
  });
});

describe('normaliseLine: cleaning', () => {
  it('removes surrounding whitespace and uppercases', () => {
    expect(normaliseLine('  u72900mh2015ptc123456  ')).toEqual({ normalised: CIN, errors: [] });
  });

  it('removes spaces, tabs and non-breaking spaces inside the line', () => {
    expect(normaliseLine('U72900 MH\t2015\u00A0PTC123456')).toEqual({ normalised: CIN, errors: [] });
  });

  it('keeps ASCII punctuation for the validators to judge', () => {
    expect(normaliseLine('aab-1234,').normalised).toBe('AAB-1234,');
  });
});

describe('normaliseLine: hidden and non-ASCII characters', () => {
  it.each([
    ['zero-width space', '\u200B'],
    ['byte order mark', '\uFEFF'],
    ['em space', '\u2003'],
    ['null character', '\u0000'],
  ])('reports a %s as hidden', (_name, character) => {
    expect(codes(`${CIN}${character}`)).toEqual([ISSUE_CODES.HIDDEN_CHARACTER]);
  });

  it.each([
    ['long dash', 'AAB\u20131234'],
    ['full-width letter', '\uFF21AB-1234'],
    ['long s', 'AA\u017F-1234'],
  ])('reports a %s as non-ASCII', (_name, input) => {
    expect(codes(input)).toEqual([ISSUE_CODES.NON_ASCII_CHARACTER]);
  });

  it('does not convert a non-ASCII letter into an ASCII one', () => {
    expect(normaliseLine('aa\u017F-1234').normalised).toBe('AA\u017F-1234');
  });

  it('gives the position in the line as typed, before spaces are removed', () => {
    const [error] = normaliseLine('  AAB\u20131234').errors;
    expect(error).toMatchObject({ start: 6, end: 6 });
    expect(error.message).toContain('U+2013');
  });

  it('reports every bad character', () => {
    const { errors } = normaliseLine('\u200BAAB\u20131234\u200B');
    expect(errors.map((error) => error.start)).toEqual([1, 5, 10]);
  });

  it('counts an emoji as one position', () => {
    const { errors } = normaliseLine('\u{1F600}A\u200B');
    expect(errors.map((error) => error.start)).toEqual([1, 3]);
  });
});

describe('normaliseLine: multiple identifiers', () => {
  it.each([' ', '\t', '\u00A0', ',', ';', ', '])('detects two CINs separated by %j', (separator) => {
    expect(codes(`${CIN}${separator}${CIN}`)).toEqual([ISSUE_CODES.MULTIPLE_IDENTIFIERS]);
  });

  it.each([
    `${CIN} AAB-1234`,
    'aab-1234 AAC5678',
    'AAB-1234;AAC-5678;AAD-9012',
    `${CIN.slice(0, 20)} ${CIN}`,
  ])('detects more than one identifier in %j', (input) => {
    expect(codes(input)).toEqual([ISSUE_CODES.MULTIPLE_IDENTIFIERS]);
  });

  it.each([
    `   ${CIN}   `,
    `\t${CIN}\t`,
    `${CIN},`,
    'U 72900 MH 2015 PTC 123456',
    'AAB - 1234',
    'AAB 1234',
    'hello world',
  ])('does not flag %j', (input) => {
    expect(codes(input)).toEqual([]);
  });
});