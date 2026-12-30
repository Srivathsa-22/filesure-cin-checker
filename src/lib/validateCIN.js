// Validates the format of one CIN and decodes its parts.
// It does not check MCA records, so it cannot tell whether a company exists.
import {
  CIN_LENGTH,
  CIN_SEGMENTS,
  LISTING_STATUS,
  MIN_PLAUSIBLE_YEAR,
  OWNERSHIP_CODES,
} from '../data/cinCodes.js';
import { STATE_CODES } from '../data/stateCodes.js';
import { createIssue, ISSUE_CODES } from './issues.js';

const UNRECOGNISED = 'Unrecognised';

// One rule per segment, run only after the character type is correct.
// Each returns the label to show, plus an error or a warning if there is one.
const SEGMENT_RULES = {
  listingStatus(raw) {
    if (Object.hasOwn(LISTING_STATUS, raw)) return { label: LISTING_STATUS[raw] };
    return {
      label: null,
      error: {
        code: ISSUE_CODES.INVALID_LISTING_STATUS,
        message: `Listing status at position 1 must be L or U, but found "${raw}".`,
      },
    };
  },

  // Digits only: a CIN does not say which NIC edition was used, so we do not name the industry.
  industryCode() {
    return { label: null };
  },

  state(raw) {
    if (!Object.hasOwn(STATE_CODES, raw)) {
      return {
        label: UNRECOGNISED,
        warning: {
          code: ISSUE_CODES.UNKNOWN_STATE_CODE,
          message: `State / ROC code "${raw}" at positions 7-8 is not in our list.`,
        },
      };
    }

    const { name, disputed } = STATE_CODES[raw];
    if (!disputed) return { label: name };
    return {
      label: name,
      warning: {
        code: ISSUE_CODES.DISPUTED_STATE_CODE,
        message: `State / ROC code "${raw}" (${name}) at positions 7-8 is not confirmed by our sources.`,
      },
    };
  },

  incorporationYear(raw, { currentYear }) {
    const year = Number(raw);
    if (year > currentYear) {
      return {
        label: null,
        error: {
          code: ISSUE_CODES.FUTURE_YEAR,
          message: `Year of incorporation ${raw} at positions 9-12 is later than ${currentYear}.`,
        },
      };
    }
    if (year < MIN_PLAUSIBLE_YEAR) {
      return {
        label: raw,
        warning: {
          code: ISSUE_CODES.EARLY_YEAR,
          message: `Year of incorporation ${raw} at positions 9-12 is unusually early. Please check it.`,
        },
      };
    }
    return { label: raw };
  },

  companyType(raw) {
    if (Object.hasOwn(OWNERSHIP_CODES, raw)) return { label: OWNERSHIP_CODES[raw].label };
    return {
      label: UNRECOGNISED,
      warning: {
        code: ISSUE_CODES.UNKNOWN_COMPANY_TYPE,
        message: `Company type "${raw}" at positions 13-15 is not in our list.`,
      },
    };
  },

  registrationNumber(raw) {
    if (raw !== '000000') return { label: raw };
    return {
      label: raw,
      warning: {
        code: ISSUE_CODES.ZERO_REGISTRATION_NUMBER,
        message: 'Registration number 000000 at positions 16-21 is unusual. Please check it.',
      },
    };
  },
};

function describeRange({ start, end }) {
  return start === end ? `position ${start}` : `positions ${start}-${end}`;
}

// The segment has the wrong kind of characters, for example a letter among digits.
function segmentTypeError(segment, raw) {
  // Suggest only. We never change what the user typed.
  const looksLikeZero = segment.expected.endsWith('digits') && raw.includes('O');
  const hint = looksLikeZero ? ' Did you mean the digit 0 instead of the letter O?' : '';

  return {
    code:
      segment.key === 'listingStatus'
        ? ISSUE_CODES.INVALID_LISTING_STATUS
        : ISSUE_CODES.INVALID_SEGMENT,
    message: `${segment.label} at ${describeRange(segment)} must be ${segment.expected}, but found "${raw}".${hint}`,
    suggestion: looksLikeZero ? '0' : null,
  };
}

// All six fields start empty, so the result always has the same shape.
function emptyFields() {
  return Object.fromEntries(
    CIN_SEGMENTS.map(({ key }) => [key, { raw: null, label: null, applicable: true }]),
  );
}

function getStatus(errors, warnings) {
  if (errors.length > 0) return 'invalid';
  if (warnings.length > 0) return 'warning';
  return 'valid';
}

// normalised must already be cleaned by normaliseLine().
// currentYear is passed in, so tests give the same answer in any year.
export function validateCIN(normalised, { currentYear, lineNumber = 1, input = normalised } = {}) {
  if (!Number.isInteger(currentYear)) {
    throw new TypeError('validateCIN needs currentYear as a whole number.');
  }

  const fields = emptyFields();
  const errors = [];
  const warnings = [];

  if (normalised.length !== CIN_LENGTH) {
    errors.push(
      createIssue({
        code: ISSUE_CODES.INVALID_LENGTH,
        message: `A CIN has ${CIN_LENGTH} characters, but this has ${normalised.length}.`,
      }),
    );
  } else {
    // Check every segment, so the user sees all problems at once.
    for (const segment of CIN_SEGMENTS) {
      const { key, start, end, pattern } = segment;
      // Our positions are 1-based; slice() is 0-based and excludes its end.
      const raw = normalised.slice(start - 1, end);
      const { label, error, warning } = pattern.test(raw)
        ? SEGMENT_RULES[key](raw, { currentYear })
        : { label: null, error: segmentTypeError(segment, raw) };

      fields[key] = { raw, label, applicable: true };

      const position = { segment: key, start, end };
      if (error) errors.push(createIssue({ ...error, ...position }));
      if (warning) warnings.push(createIssue({ ...warning, ...position }));
    }
  }

  return {
    lineNumber,
    input,
    normalised,
    type: 'CIN',
    entityType: 'Company',
    status: getStatus(errors, warnings),
    fields,
    errors,
    warnings,
  };
}