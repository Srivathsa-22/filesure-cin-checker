// Prepares raw textarea input for validation. It does not validate CINs or LLPINs.
import { createIssue, ISSUE_CODES } from './issues.js';

// Windows (\r\n) must come first, so it counts as one line break and not two.
const LINE_BREAK = /\r\n|\r|\n/;

// The only characters we remove: space, tab and non-breaking space.
const REMOVABLE = /[ \t\u00A0]/g;

// Printable ASCII, plus the two removable characters that fall outside it.
const ALLOWED_CHARACTER = /^[\x20-\x7E\t\u00A0]$/;

// Characters you usually cannot see: control, format and unusual space characters.
const HIDDEN_CHARACTER = /[\p{C}\p{Z}\p{Default_Ignorable_Code_Point}]/u;

const TOKEN_SEPARATOR = /[ \t\u00A0,;]+/;

// The same shapes as our type detection: 18-24 characters is a CIN attempt.
const CIN_LIKE = /^[A-Za-z0-9]{18,24}$/;
const LLPIN_LIKE = /^[A-Za-z]{3}-?[0-9]{4}$/;

// Splits the text into non-blank lines, keeping the textarea's line numbers.
export function splitLines(text) {
  return text
    .split(LINE_BREAK)
    .map((input, index) => ({ lineNumber: index + 1, input }))
    .filter(({ input }) => input.replace(REMOVABLE, '') !== '');
}

function describeCharacter(character, position) {
  const hex = character.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
  const hidden = HIDDEN_CHARACTER.test(character);
  const what = hidden ? 'Hidden character' : `Non-ASCII character "${character}"`;

  return createIssue({
    code: hidden ? ISSUE_CODES.HIDDEN_CHARACTER : ISSUE_CODES.NON_ASCII_CHARACTER,
    message: `${what} (U+${hex}) at position ${position}. Delete it and type that part again.`,
    start: position,
    end: position,
  });
}

// Must run on the line exactly as typed, so that positions are accurate.
function findCharacterIssues(input) {
  // Array.from counts an emoji as one character, not two.
  return Array.from(input).flatMap((character, index) =>
    ALLOWED_CHARACTER.test(character) ? [] : [describeCharacter(character, index + 1)],
  );
}

function hasMultipleIdentifiers(input) {
  const matches = input
    .split(TOKEN_SEPARATOR)
    .filter((token) => CIN_LIKE.test(token) || LLPIN_LIKE.test(token));
  return matches.length >= 2;
}

export function normaliseLine(input) {
  const errors = findCharacterIssues(input);

  if (hasMultipleIdentifiers(input)) {
    errors.push(
      createIssue({
        code: ISSUE_CODES.MULTIPLE_IDENTIFIERS,
        message: 'More than one identifier found on this line. Enter one per line.',
      }),
    );
  }

  // Uppercase only a-z. toUpperCase() on the whole string would turn
  // some non-ASCII letters into ASCII ones and hide the problem.
  const normalised = input
    .replace(REMOVABLE, '')
    .replace(/[a-z]/g, (letter) => letter.toUpperCase());

  return { normalised, errors };
}