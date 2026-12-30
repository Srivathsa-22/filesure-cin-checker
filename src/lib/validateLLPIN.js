// Validates the format of one LLPIN (AAA-0000).
// It does not check MCA records, so it cannot tell whether an LLP is registered.
import { createIssue, ISSUE_CODES } from './issues.js';

const LLPIN_LENGTH = 8;
const HYPHEN_POSITION = 4;

const WITH_HYPHEN = /^[A-Z]{3}-[0-9]{4}$/;
const WITHOUT_HYPHEN = /^[A-Z]{3}[0-9]{4}$/;

const LETTERS = {
  key: 'letters',
  label: 'The first part',
  expected: '3 letters',
  pattern: /^[A-Z]{3}$/,
  lookalike: { found: '0', meant: 'O', hint: 'Did you mean the letter O instead of the digit 0?' },
};

const NUMBER = {
  key: 'number',
  label: 'The number part',
  expected: '4 digits',
  pattern: /^[0-9]{4}$/,
  lookalike: { found: 'O', meant: '0', hint: 'Did you mean the digit 0 instead of the letter O?' },
};

// An LLPIN encodes none of these, so every field is marked not applicable.
const FIELD_KEYS = [
  'listingStatus',
  'industryCode',
  'state',
  'incorporationYear',
  'companyType',
  'registrationNumber',
];

function notApplicableFields() {
  return Object.fromEntries(
    FIELD_KEYS.map((key) => [key, { raw: null, label: null, applicable: false }]),
  );
}

// start and end are 1-based positions in the normalised value.
function checkPart(normalised, part, start, end) {
  const raw = normalised.slice(start - 1, end);
  if (part.pattern.test(raw)) return [];

  const { found, meant, hint } = part.lookalike;
  const looksAlike = raw.includes(found);

  return [
    createIssue({
      code: ISSUE_CODES.INVALID_SEGMENT,
      segment: part.key,
      start,
      end,
      message:
        `${part.label} at positions ${start}-${end} must be ${part.expected}, but found "${raw}".` +
        (looksAlike ? ` ${hint}` : ''),
      suggestion: looksAlike ? meant : null,
    }),
  ];
}

function zeroNumberWarnings(normalised, start) {
  if (!normalised.endsWith('0000')) return [];

  return [
    createIssue({
      code: ISSUE_CODES.ZERO_LLPIN_NUMBER,
      segment: NUMBER.key,
      start,
      end: start + 3,
      message: 'LLPIN number 0000 is unusual. Please check it.',
    }),
  ];
}

function findIssues(normalised) {
  if (WITH_HYPHEN.test(normalised)) {
    return { errors: [], warnings: zeroNumberWarnings(normalised, 5) };
  }

  // Seven characters and no hyphen at all: treat it as a forgotten hyphen.
  if (normalised.length === LLPIN_LENGTH - 1 && !normalised.includes('-')) {
    const isComplete = WITHOUT_HYPHEN.test(normalised);
    const suggestion = isComplete ? `${normalised.slice(0, 3)}-${normalised.slice(3)}` : null;

    const missingHyphen = createIssue({
      code: ISSUE_CODES.MISSING_HYPHEN,
      segment: 'hyphen',
      message: isComplete
        ? `The hyphen is missing. Did you mean "${suggestion}"?`
        : 'The hyphen after the first 3 characters is missing.',
      suggestion,
    });

    return {
      errors: [
        ...checkPart(normalised, LETTERS, 1, 3),
        ...checkPart(normalised, NUMBER, 4, 7),
      ],
      warnings: [missingHyphen, ...(isComplete ? zeroNumberWarnings(normalised, 4) : [])],
    };
  }

  // With the wrong length we cannot tell which part is which, so we stop here.
  if (normalised.length !== LLPIN_LENGTH) {
    const error = createIssue({
      code: ISSUE_CODES.INVALID_LENGTH,
      message: `An LLPIN has ${LLPIN_LENGTH} characters (AAA-0000), but this has ${normalised.length}.`,
    });
    return { errors: [error], warnings: [] };
  }

  // A misplaced hyphen shifts both parts, so report only the hyphen.
  const atHyphen = normalised[HYPHEN_POSITION - 1];
  if (atHyphen !== '-') {
    const error = createIssue({
      code: ISSUE_CODES.INVALID_SEGMENT,
      segment: 'hyphen',
      start: HYPHEN_POSITION,
      end: HYPHEN_POSITION,
      message: `Position ${HYPHEN_POSITION} must be a hyphen, but found "${atHyphen}".`,
    });
    return { errors: [error], warnings: [] };
  }

  return {
    errors: [
      ...checkPart(normalised, LETTERS, 1, 3),
      ...checkPart(normalised, NUMBER, 5, 8),
    ],
    warnings: [],
  };
}

function getStatus(errors, warnings) {
  if (errors.length > 0) return 'invalid';
  if (warnings.length > 0) return 'warning';
  return 'valid';
}

// normalised must already be cleaned by normaliseLine().
export function validateLLPIN(normalised, { lineNumber = 1, input = normalised } = {}) {
  const { errors, warnings } = findIssues(normalised);

  return {
    lineNumber,
    input,
    normalised,
    type: 'LLPIN',
    entityType: 'LLP',
    status: getStatus(errors, warnings),
    fields: notApplicableFields(),
    errors,
    warnings,
  };
}