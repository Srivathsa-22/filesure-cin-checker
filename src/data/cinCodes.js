// CIN layout and code lists.
// Confidence: 'A' = government source, 'B' = consistent secondary sources.

export const CIN_LENGTH = 21;

// Our own sanity limit, not an MCA rule. Earlier years give a warning.
export const MIN_PLAUSIBLE_YEAR = 1850;

// Start and end are 1-based and inclusive.
export const CIN_SEGMENTS = [
  {
    key: 'listingStatus',
    label: 'Listing status',
    start: 1,
    end: 1,
    pattern: /^[A-Z]$/,
    expected: '1 letter (L or U)',
  },
  {
    key: 'industryCode',
    label: 'Industry code',
    start: 2,
    end: 6,
    pattern: /^[0-9]{5}$/,
    expected: '5 digits',
  },
  {
    key: 'state',
    label: 'State / ROC code',
    start: 7,
    end: 8,
    pattern: /^[A-Z]{2}$/,
    expected: '2 letters',
  },
  {
    key: 'incorporationYear',
    label: 'Year of incorporation',
    start: 9,
    end: 12,
    pattern: /^[0-9]{4}$/,
    expected: '4 digits',
  },
  {
    key: 'companyType',
    label: 'Company type',
    start: 13,
    end: 15,
    pattern: /^[A-Z]{3}$/,
    expected: '3 letters',
  },
  {
    key: 'registrationNumber',
    label: 'Registration number',
    start: 16,
    end: 21,
    pattern: /^[0-9]{6}$/,
    expected: '6 digits',
  },
];

export const LISTING_STATUS = {
  L: 'Listed',
  U: 'Unlisted',
};

export const OWNERSHIP_CODES = {
  PLC: { label: 'Public limited company (Indian non-government)', source: 'A' },
  PTC: { label: 'Private limited company (Indian non-government)', source: 'A' },
  GOI: { label: 'Union Government company', source: 'A' },
  SGC: { label: 'State Government company', source: 'A' },
  FLC: { label: 'Public limited foreign company incorporated in India', source: 'A' },
  FTC: { label: 'Private limited foreign company incorporated in India', source: 'A' },
  ULL: { label: 'Public company with unlimited liability', source: 'A' },
  ULT: { label: 'Private company with unlimited liability', source: 'A' },
  GAP: { label: 'Public company limited by guarantee (association)', source: 'A' },
  GAT: { label: 'Private company limited by guarantee (association)', source: 'A' },
  NPL: { label: 'Not-for-profit company (Section 25, now Section 8)', source: 'A' },
  OPC: { label: 'One Person Company', source: 'B' },
};