// Decides what kind of identifier a line holds and passes it to the right validator.
// Format checks only: nothing here says that a company or LLP exists in MCA records.
import { createIssue, ISSUE_CODES } from './issues.js';
import { validateCIN } from './validateCIN.js';
import { validateLLPIN } from './validateLLPIN.js';

// Looser than a full check on purpose: near-misses must reach the validator,
// which can say exactly what is wrong.
const CIN_ATTEMPT = /^[^-]{18,24}$/; // no hyphen, 18 to 24 characters
const LLPIN_SHAPE = /^[A-Z]{3}-?[0-9]{4}$/; // hyphen optional

const MAX_LINE_LENGTH = 5000;
const PREVIEW_LENGTH = 40;

const FIELD_KEYS = [
  'listingStatus',
  'industryCode',
  'state',
  'incorporationYear',
  'companyType',
  'registrationNumber',
];

function unknownResult({ lineNumber, input, normalised, errors }) {
  return {
    lineNumber,
    input,
    normalised,
    type: 'UNKNOWN',
    entityType: 'Unknown',
    status: 'invalid',
    fields: Object.fromEntries(
      FIELD_KEYS.map((key) => [key, { raw: null, label: null, applicable: false }]),
    ),
    errors,
    warnings: [],
  };
}

function preview(text) {
  return `${String(text).slice(0, PREVIEW_LENGTH)}...`;
}

// normalised and errors are the two values returned by normaliseLine().
export function checkIdentifier(
  normalised,
  { currentYear, lineNumber = 1, input = normalised, errors = [] } = {},
) {
  // Anything that is not text is treated as an empty, unrecognised value.
  const value = typeof normalised === 'string' ? normalised : '';

  // Checked first, so a huge line is never copied into the result or examined further.
  if (value.length >= MAX_LINE_LENGTH) {
    const error = createIssue({
      code: ISSUE_CODES.LINE_TOO_LONG,
      message: `This line has ${value.length} characters, too long to be a CIN or LLPIN.`,
    });
    return unknownResult({
      lineNumber,
      input: preview(input),
      normalised: preview(value),
      errors: [error],
    });
  }

  // Hidden characters or several identifiers: decode nothing.
  if (errors.length > 0) {
    return unknownResult({ lineNumber, input, normalised: value, errors: [...errors] });
  }

  const options = { currentYear, lineNumber, input };
  if (LLPIN_SHAPE.test(value)) return validateLLPIN(value, options);
  if (CIN_ATTEMPT.test(value)) return validateCIN(value, options);

  const error = createIssue({
    code: ISSUE_CODES.UNKNOWN_FORMAT,
    message: 'Not a recognised format. Enter a 21-character CIN or an LLPIN like AAA-0000.',
  });
  return unknownResult({ lineNumber, input, normalised: value, errors: [error] });
}