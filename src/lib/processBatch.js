// Runs the whole textarea through the checker. This is the only function the UI calls.
// Format checks only: nothing here says that a company or LLP exists in MCA records.
import { checkIdentifier } from './checkIdentifier.js';
import { normaliseLine, splitLines } from './normalise.js';

// Our own app limits, not MCA rules.
const MAX_LINES = 1000;
const MAX_CHARACTERS = 100000;

const formatNumber = (number) => number.toLocaleString('en-US');

// Used for 'empty' and 'too-large': nothing was processed.
function emptyBatch(status, message) {
  return {
    status,
    message,
    counts: { total: 0, valid: 0, warning: 0, invalid: 0 },
    results: [],
  };
}

function checkLine({ lineNumber, input }, currentYear) {
  const { normalised, errors } = normaliseLine(input);
  const result = checkIdentifier(normalised, { currentYear, lineNumber, input, errors });

  // checkIdentifier() returns only LINE_TOO_LONG for a huge line.
  // Add back any normalisation errors it left out, so none are lost.
  const missing = errors.filter((error) => !result.errors.includes(error));
  if (missing.length === 0) return result;
  return { ...result, errors: [...result.errors, ...missing] };
}

function countResults(results) {
  const counts = { total: results.length, valid: 0, warning: 0, invalid: 0 };
  // Each status is 'valid', 'warning' or 'invalid', which are also the count names.
  for (const { status } of results) counts[status] += 1;
  return counts;
}

// currentYear is passed in, so tests give the same answer in any year.
export function processBatch(text, { currentYear } = {}) {
  if (typeof text !== 'string') {
    throw new TypeError('processBatch needs the input text as a string.');
  }
  // Checked here so that a missing year fails for every input, not only for CINs.
  if (!Number.isInteger(currentYear)) {
    throw new TypeError('processBatch needs currentYear as a whole number.');
  }

  // Checked first, so a huge paste is never split or examined.
  if (text.length > MAX_CHARACTERS) {
    return emptyBatch(
      'too-large',
      `The input has ${formatNumber(text.length)} characters. The limit is ${formatNumber(MAX_CHARACTERS)}. Nothing was processed.`,
    );
  }

  const lines = splitLines(text);

  if (lines.length === 0) {
    return emptyBatch('empty', 'Paste at least one CIN or LLPIN, one per line.');
  }

  if (lines.length > MAX_LINES) {
    return emptyBatch(
      'too-large',
      `The input has ${formatNumber(lines.length)} non-blank lines. The limit is ${formatNumber(MAX_LINES)}. Nothing was processed.`,
    );
  }

  const results = lines.map((line) => checkLine(line, currentYear));

  return { status: 'ok', message: null, counts: countResults(results), results };
}