import { describe, expect, it } from 'vitest';
import { OWNERSHIP_CODES } from '../../data/cinCodes.js';
import { STATE_CODES } from '../../data/stateCodes.js';
import { ISSUE_CODES } from '../issues.js';
import { normaliseLine } from '../normalise.js';
import { validateCIN } from '../validateCIN.js';

const VALID = 'U72900MH2015PTC123456';

// Builds a CIN from parts, so each test shows only what it changes.
const cin = ({
  listing = 'U',
  industry = '72900',
  state = 'MH',
  year = '2015',
  type = 'PTC',
  number = '123456',
} = {}) => `${listing}${industry}${state}${year}${type}${number}`;

const check = (value, currentYear = 2026) => validateCIN(value, { currentYear });
const codes = (issues) => issues.map((issue) => issue.code);

describe('valid CIN', () => {
  it('returns the full lineResult', () => {
    expect(check('L85110KA1981PLC013115')).toEqual({
      lineNumber: 1,
      input: 'L85110KA1981PLC013115',
      normalised: 'L85110KA1981PLC013115',
      type: 'CIN',
      entityType: 'Company',
      status: 'valid',
      fields: {
        listingStatus: { raw: 'L', label: 'Listed', applicable: true },
        industryCode: { raw: '85110', label: null, applicable: true },
        state: { raw: 'KA', label: 'Karnataka', applicable: true },
        incorporationYear: { raw: '1981', label: '1981', applicable: true },
        companyType: { raw: 'PLC', label: OWNERSHIP_CODES.PLC.label, applicable: true },
        registrationNumber: { raw: '013115', label: '013115', applicable: true },
      },
      errors: [],
      warnings: [],
    });
  });

  it('keeps the line number and the input as typed', () => {
    const input = '  u72900mh2015ptc123456  ';
    const { normalised } = normaliseLine(input);
    const result = validateCIN(normalised, { currentYear: 2026, lineNumber: 7, input });
    expect(result).toMatchObject({ lineNumber: 7, input, normalised: VALID, status: 'valid' });
  });

  it.each(Object.keys(OWNERSHIP_CODES))('accepts company type %s', (type) => {
    expect(check(cin({ type })).status).toBe('valid');
  });

  it.each(['OR', 'OD', 'TG', 'TS', 'UR', 'UT', 'PN', 'TZ'])('accepts state code %s', (state) => {
    expect(check(cin({ state })).status).toBe('valid');
  });
});

describe('length', () => {
  it.each([
    ['U72900MH2015PTC12345', 20],
    ['U72900MH2015PTC1234567', 22],
    ['', 0],
  ])('rejects %j and decodes nothing', (value, length) => {
    const result = check(value);
    expect(result.status).toBe('invalid');
    expect(codes(result.errors)).toEqual([ISSUE_CODES.INVALID_LENGTH]);
    expect(result.errors[0]).toMatchObject({ segment: null, start: null, end: null });
    expect(result.errors[0].message).toContain(`has ${length}`);
    for (const field of Object.values(result.fields)) {
      expect(field).toEqual({ raw: null, label: null, applicable: true });
    }
  });
});

describe('listing status', () => {
  it.each(['X', '1'])('rejects %s', (listing) => {
    const result = check(cin({ listing }));
    expect(result.status).toBe('invalid');
    expect(codes(result.errors)).toEqual([ISSUE_CODES.INVALID_LISTING_STATUS]);
    expect(result.errors[0]).toMatchObject({ segment: 'listingStatus', start: 1, end: 1 });
    expect(result.fields.listingStatus).toEqual({ raw: listing, label: null, applicable: true });
  });
});

describe('wrong character types', () => {
  it.each([
    ['industryCode', { industry: '729A0' }, 2, 6],
    ['state', { state: 'M1' }, 7, 8],
    ['incorporationYear', { year: '2A15' }, 9, 12],
    ['companyType', { type: 'PT1' }, 13, 15],
    ['registrationNumber', { number: '12345A' }, 16, 21],
  ])('rejects a bad %s', (segment, parts, start, end) => {
    const result = check(cin(parts));
    expect(result.status).toBe('invalid');
    expect(codes(result.errors)).toEqual([ISSUE_CODES.INVALID_SEGMENT]);
    expect(result.errors[0]).toMatchObject({ segment, start, end, suggestion: null });
    expect(result.fields[segment].label).toBeNull();
    expect(result.fields[segment].raw).not.toBeNull();
  });

  it.each([{ industry: '729O0' }, { year: '2O15' }, { number: '12345O' }])(
    'suggests 0 for the letter O in %j without changing it',
    (parts) => {
      const value = cin(parts);
      const result = check(value);
      expect(result.errors[0].suggestion).toBe('0');
      expect(result.normalised).toBe(value);
    },
  );
});

describe('state / ROC code', () => {
  it('warns about an unknown code', () => {
    const result = check(cin({ state: 'XX' }));
    expect(result.status).toBe('warning');
    expect(result.errors).toEqual([]);
    expect(codes(result.warnings)).toEqual([ISSUE_CODES.UNKNOWN_STATE_CODE]);
    expect(result.fields.state).toEqual({ raw: 'XX', label: 'Unrecognised', applicable: true });
  });

  const disputed = Object.keys(STATE_CODES).filter((code) => STATE_CODES[code].disputed);

  it('has 13 disputed codes', () => {
    expect(disputed).toHaveLength(13);
  });

  it.each(disputed)('warns about disputed code %s but still decodes it', (state) => {
    const result = check(cin({ state }));
    expect(result.status).toBe('warning');
    expect(codes(result.warnings)).toEqual([ISSUE_CODES.DISPUTED_STATE_CODE]);
    expect(result.fields.state.label).toBe(STATE_CODES[state].name);
  });
});

describe('company type', () => {
  it('warns about an unknown code', () => {
    const result = check(cin({ type: 'ABC' }));
    expect(result.status).toBe('warning');
    expect(codes(result.warnings)).toEqual([ISSUE_CODES.UNKNOWN_COMPANY_TYPE]);
    expect(result.fields.companyType).toEqual({ raw: 'ABC', label: 'Unrecognised', applicable: true });
  });
});

describe('year of incorporation', () => {
  it('rejects a future year', () => {
    const result = check(cin({ year: '2027' }));
    expect(result.status).toBe('invalid');
    expect(codes(result.errors)).toEqual([ISSUE_CODES.FUTURE_YEAR]);
    expect(result.fields.incorporationYear).toEqual({ raw: '2027', label: null, applicable: true });
  });

  it('accepts the same year once it is current', () => {
    expect(check(cin({ year: '2027' }), 2027).status).toBe('valid');
  });

  it('accepts the current year', () => {
    expect(check(cin({ year: '2026' })).status).toBe('valid');
  });

  it('warns before 1850', () => {
    const result = check(cin({ year: '1849' }));
    expect(result.status).toBe('warning');
    expect(codes(result.warnings)).toEqual([ISSUE_CODES.EARLY_YEAR]);
    expect(result.fields.incorporationYear.label).toBe('1849');
  });

  it('accepts 1850', () => {
    expect(check(cin({ year: '1850' })).status).toBe('valid');
  });

  it('refuses to run without a current year', () => {
    expect(() => validateCIN(VALID)).toThrow(TypeError);
  });
});

describe('registration number', () => {
  it('warns about 000000', () => {
    const result = check(cin({ number: '000000' }));
    expect(result.status).toBe('warning');
    expect(codes(result.warnings)).toEqual([ISSUE_CODES.ZERO_REGISTRATION_NUMBER]);
  });
});

describe('several problems at once', () => {
  it('returns every error together and decodes the good segments', () => {
    const result = check('X729O0MH2027PTC123456');
    expect(result.errors.map((error) => error.segment)).toEqual([
      'listingStatus',
      'industryCode',
      'incorporationYear',
    ]);
    expect(result.fields.state.label).toBe('Maharashtra');
    expect(result.fields.companyType.label).toBe(OWNERSHIP_CODES.PTC.label);
  });

  it('is invalid when there are both errors and warnings', () => {
    const result = check(cin({ listing: 'X', state: 'XX', type: 'ABC', number: '000000' }));
    expect(result.status).toBe('invalid');
    expect(result.errors).toHaveLength(1);
    expect(result.warnings).toHaveLength(3);
  });
});