// One place for issue codes and the shape of an error or warning.

export const ISSUE_CODES = {
  // Errors
  HIDDEN_CHARACTER: 'HIDDEN_CHARACTER',
  NON_ASCII_CHARACTER: 'NON_ASCII_CHARACTER',
  MULTIPLE_IDENTIFIERS: 'MULTIPLE_IDENTIFIERS',
  LINE_TOO_LONG: 'LINE_TOO_LONG',
  UNKNOWN_FORMAT: 'UNKNOWN_FORMAT',
  INVALID_LENGTH: 'INVALID_LENGTH',
  INVALID_SEGMENT: 'INVALID_SEGMENT',
  INVALID_LISTING_STATUS: 'INVALID_LISTING_STATUS',
  FUTURE_YEAR: 'FUTURE_YEAR',

  // Warnings
  UNKNOWN_STATE_CODE: 'UNKNOWN_STATE_CODE',
  DISPUTED_STATE_CODE: 'DISPUTED_STATE_CODE',
  UNKNOWN_COMPANY_TYPE: 'UNKNOWN_COMPANY_TYPE',
  EARLY_YEAR: 'EARLY_YEAR',
  ZERO_REGISTRATION_NUMBER: 'ZERO_REGISTRATION_NUMBER',
  MISSING_HYPHEN: 'MISSING_HYPHEN',
  ZERO_LLPIN_NUMBER: 'ZERO_LLPIN_NUMBER',
};

// Creates a consistent error or warning object.
export function createIssue({
  code,
  message,
  segment = null,
  start = null,
  end = null,
  suggestion = null,
}) {
  return {
    code,
    segment,
    start,
    end,
    message,
    suggestion,
  };
}