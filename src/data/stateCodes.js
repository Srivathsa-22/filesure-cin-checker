// State / ROC codes found at CIN positions 7-8.
// Confidence: A = government source, B = secondary sources,
// C = thin or conflicting sources.
// Disputed codes produce warnings, never invalid results.

export const STATE_CODES = {
  AN: { name: 'Andaman and Nicobar Islands', confidence: 'B' },
  AP: { name: 'Andhra Pradesh', confidence: 'B' },
  AR: { name: 'Arunachal Pradesh', confidence: 'B' },
  AS: { name: 'Assam', confidence: 'B' },
  BR: { name: 'Bihar', confidence: 'B' },
  CH: { name: 'Chandigarh', confidence: 'B' },
  DL: { name: 'Delhi', confidence: 'B' },
  GA: { name: 'Goa', confidence: 'B' },
  GJ: { name: 'Gujarat', confidence: 'B' },
  HP: { name: 'Himachal Pradesh', confidence: 'B' },
  HR: { name: 'Haryana', confidence: 'B' },
  JH: { name: 'Jharkhand', confidence: 'B' },
  JK: { name: 'Jammu and Kashmir', confidence: 'B' },
  KA: { name: 'Karnataka', confidence: 'B' },
  KL: { name: 'Kerala', confidence: 'B' },
  LD: { name: 'Lakshadweep', confidence: 'B' },
  MH: { name: 'Maharashtra', confidence: 'A' },
  ML: { name: 'Meghalaya', confidence: 'B' },
  MN: { name: 'Manipur', confidence: 'B' },
  MP: { name: 'Madhya Pradesh', confidence: 'B' },
  MZ: { name: 'Mizoram', confidence: 'B' },
  NL: { name: 'Nagaland', confidence: 'B' },
  PB: { name: 'Punjab', confidence: 'B' },
  PY: { name: 'Puducherry', confidence: 'B' },
  RJ: { name: 'Rajasthan', confidence: 'B' },
  SK: { name: 'Sikkim', confidence: 'B' },
  TN: { name: 'Tamil Nadu', confidence: 'B' },
  TR: { name: 'Tripura', confidence: 'B' },
  UP: { name: 'Uttar Pradesh', confidence: 'B' },
  WB: { name: 'West Bengal', confidence: 'B' },

  OR: { name: 'Odisha', confidence: 'B' },
  OD: { name: 'Odisha', confidence: 'B' },
  TG: { name: 'Telangana', confidence: 'B' },
  TS: { name: 'Telangana', confidence: 'B' },
  UR: { name: 'Uttarakhand', confidence: 'B' },
  UT: { name: 'Uttarakhand', confidence: 'B' },

  PN: { name: 'Maharashtra (ROC Pune)', confidence: 'B' },
  TZ: { name: 'Tamil Nadu (ROC Coimbatore)', confidence: 'B' },

  // New 2026 ROC codes: unverified in CINs.
  DC: { name: 'Delhi (ROC Delhi-II)', confidence: 'C', disputed: true },
  MR: { name: 'Maharashtra (ROC Mumbai-II)', confidence: 'C', disputed: true },
  ME: { name: 'Maharashtra (ROC Nagpur)', confidence: 'C', disputed: true },
  UW: { name: 'Uttar Pradesh (ROC UP-II)', confidence: 'C', disputed: true },
  WR: { name: 'West Bengal (ROC Kolkata-II)', confidence: 'C', disputed: true },

  // Disputed or conflicting mappings.
  CT: { name: 'Chhattisgarh', confidence: 'C', disputed: true },
  CG: { name: 'Chhattisgarh', confidence: 'C', disputed: true },
  LH: { name: 'Ladakh', confidence: 'C', disputed: true },
  LA: { name: 'Ladakh', confidence: 'C', disputed: true },
  UK: { name: 'Uttarakhand', confidence: 'C', disputed: true },
  DN: { name: 'Dadra and Nagar Haveli and Daman and Diu', confidence: 'C', disputed: true },
  DD: { name: 'Dadra and Nagar Haveli and Daman and Diu', confidence: 'C', disputed: true },
  DH: { name: 'Dadra and Nagar Haveli and Daman and Diu', confidence: 'C', disputed: true },
};