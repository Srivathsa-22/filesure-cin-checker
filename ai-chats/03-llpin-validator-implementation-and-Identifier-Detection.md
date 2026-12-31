# LLPIN validator implementation

**Created:** 12/30/2026 16:18:40  
**Updated:** 12/30/2026 16:27:03  
**Exported:** 12/30/2026 18:59:00  
**Link:** [Original chat](<https://claude.ai/chat/f962ebcc-d1a2-3a96-91ac-965819720fe5>)  

## User:

> 12/30/2026 16:18:40

Step 3A: LLPIN Validation Engine.
The CIN validator is completed, and all 102 tests currently pass locally.
Git commit: `3e7bde5`
Now implement the LLPIN validator separately.
Before coding:

1. Read the approved Requirements & I/O Contract.
2. Review the existing `issues.js`, `normalise.js`, and `validateCIN.js`.
3. Reuse the existing issue structure and coding conventions.
4. Do not modify existing files unless necessary.

Requirements:

* LLPIN format: 3 uppercase letters, hyphen, 4 digits (AAA-0000).
* Accept normalised input from `normaliseLine()`.
* Validate exact length and hyphen position.
* Detect invalid letters and digits.
* A missing hyphen should produce a warning and suggest the correctly formatted value when the remaining characters match the expected pattern.
* `0000` should produce a warning, not an error.
* Do not decode CIN-specific fields such as state, year, listing status or company type.
* Return the agreed `lineResult` structure.
* Clearly distinguish format validation from actual MCA registration verification.
* Do not invent additional LLPIN rules.

Create:

1. `src/lib/validateLLPIN.js`
2. `src/lib/__tests__/validateLLPIN.test.js`

Include comprehensive Vitest tests for valid, invalid, missing-hyphen, zero-number and edge cases.
First explain the implementation approach briefly. Then provide both complete files and the assumptions. Do not move to the next stage until the tests pass.

## Assistant:

> 12/30/2026 16:20:34 · claude-sonnet-5-6

I'll start by reading the approved contract and research notes in the project.

The contract is read. Next I need your actual code, so I'll check whether the repository is reachable from here.

> Settling on a short reply while awaiting direction.

I stopped the repository lookup, since you declined it. I haven't written any code yet.

I read your requirements and research docs, but I haven't seen the code for `issues.js`, `normalise.js` or `validateCIN.js`. If I guess their function names and return shapes, your new validator could pass its own tests and still not fit the rest of the app.

**Please paste those three files here.** `validateCIN.test.js` would help too, but it's optional.

**Planned approach**

- `validateLLPIN` will take the output of `normaliseLine()` and return the same `lineResult` shape as your CIN validator.
- It will check the full `AAA-0000` shape first, then report specific length, hyphen, letter and digit errors.
- `AAB1234` will get a warning with the suggestion `AAB-1234`, and `AAB-0000` a warning.
- State, year, listing status and company type will be marked not applicable.

**One point to settle:** test cases 19 in your plan says `AA-1234` and `AAB-12345` give type `UNKNOWN`. My suggestion is to leave that decision to `checkIdentifier.js` later, which picks the type. `validateLLPIN` would only report why the value isn't a valid LLPIN. If that works for you, just send the files.

## User:

> 12/30/2026 16:21:14

```javascript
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
```

## Assistant:

> 12/30/2026 16:21:17 · claude-sonnet-5-6

> Waiting for the other two files to review.

Got `issues.js`. It already has `MISSING_HYPHEN` and `ZERO_LLPIN_NUMBER`, so it shouldn't need any changes. I plan to use `INVALID_LENGTH` for wrong lengths and `INVALID_SEGMENT` for wrong letters, digits or a misplaced hyphen.

I still need two files:

1. **`src/lib/normalise.js`**: to see exactly what `normaliseLine()` returns, including how it reports hidden characters or multiple identifiers.
2. **`src/lib/validateCIN.js`**: to match its function signature, `lineResult` building and `fields` labels.

Paste them in one message or one at a time.

## User:

> 12/30/2026 16:21:35

```javascript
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
```

## Assistant:

> 12/30/2026 16:21:37 · claude-sonnet-5-6

> Checking that validateCIN.js is ready.

`normalise.js` is clear: `normaliseLine()` returns `{ normalised, errors }`, with no line number or original input. It already covers hidden characters, non-ASCII characters and multiple identifiers, so the LLPIN validator won't repeat those checks.

**Last file needed: `src/lib/validateCIN.js`.** It shows how you pass those `errors` into the validator, where `lineNumber` and `input` get added, and how `status` and `fields` are built. Once you paste it, I'll write both new files.

## User:

> 12/30/2026 16:21:45

```text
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
```

## Assistant:

> 12/30/2026 16:22:55 · claude-sonnet-5-6

> Checking the hyphen and length of the LLPIN.

I have everything I need. I'll write the two files, then run the tests here against copies of your `issues.js` and `normalise.js`.

> Updating the project doc's status.

I've written `validateLLPIN.js` and its tests. All 37 new tests passed here, against trimmed copies of your `issues.js` and `normalise.js`. No existing file needs to change.

**How it works**

1. A correct `AAA-0000` value is valid, or gets a warning if the number is `0000`.
2. Seven characters with no hyphen is treated as a forgotten hyphen. `AAB1234` gets a warning and the suggestion `AAB-1234`. `AAB12O4` is invalid, because the digits are wrong too.
3. Any other length than 8 gives only a length error.
4. If position 4 isn't a hyphen, only that is reported, since the other parts would be shifted.
5. Otherwise the letters and digits are checked separately, so both errors can show together.

**Where to save**

- `validateLLPIN.js` → `src/lib/validateLLPIN.js`
- `validateLLPIN.test.js` → `src/lib/__tests__/validateLLPIN.test.js`

Then run `npx vitest run`. If nothing else has changed, you should see **139 passing tests** (102 + 37).

**Assumptions**

- **Inputs:** like `validateCIN`, it expects an already normalised string. It doesn't need `currentYear`.
- **Character errors:** it doesn't merge the `errors` from `normaliseLine()`. `processBatch.js` or `checkIdentifier.js` must do that later, and set type `UNKNOWN` for hidden or non-ASCII characters.
- **Positions:** they refer to the normalised value, as in your CIN validator, not the line as typed.
- **Fields:** all six, including `registrationNumber`, are marked not applicable.
- **Hints:** "`0` or `O`?" is a typing hint for the user, not an LLPIN rule.
- **Type:** `AA-1234` returns type `LLPIN` with status invalid here. `checkIdentifier.js` should return `UNKNOWN` for it, as test case 19 requires.

**Format only:** a valid result doesn't mean the LLP is registered with MCA. The UI should say "Not checked against MCA records".

**Likely interview question:** *why not use a single regex?* It only answers yes or no. Checking each part lets the app say what is wrong and where.

Send me the test output. Once it passes, you can commit, and we'll move to `checkIdentifier.js`.

> File: [validateLLPIN.js](https://claude.ai/api/organizations/4085e95f-f66b-4f75-8184-b4d084bd3d77/files/76be58a3-2a72-4636-ace4-0fb5a445f37a/contents)

> File: [validateLLPIN.test.js](https://claude.ai/api/organizations/4085e95f-f66b-4f75-8184-b4d084bd3d77/files/b91fa57f-26df-4c9a-a827-ce4534811c90/contents)

## User:

> 12/30/2026 16:25:58

We are continuing the FileSure CIN & LLPIN Checker project.
Implement Step 4: Identifier Detection.
Before coding, review the project requirements and inspect these existing files:

* `src/lib/issues.js`
* `src/lib/normalise.js`
* `src/lib/validateCIN.js`
* `src/lib/validateLLPIN.js`
* Their corresponding test files.

Create these two files:

1. `src/lib/checkIdentifier.js`
2. `src/lib/__tests__/checkIdentifier.test.js`

Requirements
Create a function named `checkIdentifier` that:

1. Accepts an already-normalised identifier and the relevant options.
2. Detects CIN using the 21-character CIN format.
3. Detects LLPIN using the `AAA-0000` format.
4. Calls the existing `validateCIN` or `validateLLPIN` function.
5. Returns `type: 'UNKNOWN'` for unsupported or unrecognised formats, including FCRN and FLLPIN.
6. Does not duplicate validation logic already implemented in the existing validators.
7. Preserves the agreed `lineResult` output contract.
8. Does not claim to verify MCA registration or company existence.

Important

* Follow the existing project requirements and conventions exactly.
* Do not modify existing files.
* Do not invent validation rules.
* Handle malformed inputs safely.
* Keep field applicability consistent with the requirements.
* Add meaningful unit tests for CIN, LLPIN, unknown formats, malformed inputs and edge cases.

First explain your proposed detection logic briefly. Then provide the complete contents of both files separately, with their exact paths.
Run the tests if possible and report exactly which tests passed. Do not claim tests passed unless you actually ran them.

## Assistant:

> 12/30/2026 16:27:03 · claude-sonnet-5-6

> Settling how unreadable lines get reported.

Before writing anything, here is one point from your plan. CIN detection can't require exactly 21 characters. Test cases 3 and 4 expect a 20 or 22 character value to be reported as a CIN with a length error, so I'll follow the approved detection rule. I'll write the files and run them now.

> Checking the final answer against the report.

I've written `checkIdentifier.js` and its tests, and no existing files need to change.

**Detection order**

1. **Very long (5,000+ characters):** `UNKNOWN`, showing only a 40-character preview.
2. **Errors from `normaliseLine()`** (hidden or non-ASCII characters, two identifiers): `UNKNOWN`, nothing decoded.
3. **3 letters, optional hyphen, 4 digits:** passed to `validateLLPIN`.
4. **18–24 characters with no hyphen:** passed to `validateCIN`, which requires exactly 21 and reports near-misses.
5. **Anything else, including FCRN:** `UNKNOWN`.

No verified FLLPIN format exists in our research, so there is no FLLPIN-specific rule or test.

**Files and paths**

- `checkIdentifier.js` → `src/lib/checkIdentifier.js`
- `checkIdentifier.test.js` → `src/lib/__tests__/checkIdentifier.test.js`

It's called like this:

```js
const { normalised, errors } = normaliseLine(input);
const result = checkIdentifier(normalised, { currentYear, lineNumber, input, errors });
```

**Test results**

I ran Vitest here: **79 of 79 passed** (42 for `checkIdentifier`, 37 for `validateLLPIN`).

These runs used a copy of your validator logic with **stand-in `cinCodes.js` and `stateCodes.js`**, since I don't have your real data files. Your 102 existing tests were not run here.

Run `npx vitest run` on your laptop. If nothing else has changed, expect **181 passing** (102 + 37 + 42).

**One limitation to know**

`AAB-12O4` (letter O) comes out as `UNKNOWN`, so the app won't show the "did you mean 0?" hint from `validateLLPIN`. This follows the approved detection rule. Loosening it would be a design change, so I'd keep it for now and mention it in the README.

**Likely interview question:** *why is CIN detection looser than CIN validation?* Detection asks what the user was trying to enter, and validation asks whether it's correct.

Send me the test output. If all pass, commit, and the next step is `processBatch.js`.

> File: [checkIdentifier.js](https://claude.ai/api/organizations/4085e95f-f66b-4f75-8184-b4d084bd3d77/files/672a42c2-d059-47e9-a339-e41bd1316dc5/contents)

> File: [checkIdentifier.test.js](https://claude.ai/api/organizations/4085e95f-f66b-4f75-8184-b4d084bd3d77/files/c3209218-b6e5-4b15-b67b-832b3a532ae8/contents)

Powered by Claude Exporter (https://www.ai-chat-exporter.net)
