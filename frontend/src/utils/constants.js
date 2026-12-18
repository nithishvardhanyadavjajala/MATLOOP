export const MATERIAL_CATEGORIES = [
  { value: 'WOOD', label: 'Wood' },
  { value: 'METAL', label: 'Metal' },
  { value: 'PLASTIC', label: 'Plastic' },
  { value: 'TEXTILE', label: 'Fabric & Textile' },
  { value: 'PAPER_CARDBOARD', label: 'Paper & Cardboard' },
  { value: 'PACKAGING', label: 'Packaging' },
  { value: 'EQUIPMENT', label: 'Industrial Equipment' },
  { value: 'EVENT_FIXTURES', label: 'Event Fixtures' },
  { value: 'CONSTRUCTION_OFFCUTS', label: 'Construction Offcuts' },
  { value: 'ELECTRONICS', label: 'Electronics' },
  { value: 'GLASS', label: 'Glass' },
  { value: 'OTHER', label: 'Other Reusable Materials' },
];

export const CONDITION_GRADES = [
  { value: 'NEW_SURPLUS', label: 'New Surplus' },
  { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'GOOD', label: 'Good' },
  { value: 'FAIR', label: 'Fair' },
  { value: 'REFURBISHED', label: 'Refurbished' },
];

export const MATERIAL_UNITS = [
  'kg',
  'tonnes',
  'pieces',
  'sheets',
  'units',
  'boxes',
  'pallets',
  'panels',
  'meters',
  'rolls',
];

export const FLAG_REASONS = [
  { value: 'PROHIBITED_HAZARDOUS', label: 'Prohibited / Hazardous Material' },
  { value: 'MISCLASSIFIED', label: 'Misclassified Category or Composition' },
  { value: 'INACCURATE_QUANTITY', label: 'Inaccurate Quantity or Condition' },
  { value: 'UNSAFE_CONDITION', label: 'Unsafe Physical Condition' },
  { value: 'DUPLICATE_OR_SPAM', label: 'Duplicate or Spam Listing' },
  { value: 'OTHER', label: 'Other Concern' },
];

export const PROHIBITED_TERMS = [
  'hazardous',
  'toxic',
  'asbestos',
  'radioactive',
  'explosive',
  'biohazard',
  'medical waste',
  'chemical waste',
  'pesticide',
  'ammunition',
  'controlled substance',
  'lead paint',
  'mercury',
];

export function formatLabel(val) {
  if (!val) return '—';
  return val
    .toString()
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatDateTime(val) {
  if (!val) return '—';
  return new Date(val).toLocaleString();
}
