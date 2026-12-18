// High-craft architectural SVG artwork for material categories when no photo is uploaded
const CATEGORY_PALETTE = {
  WOOD: { bg1: '#1c1917', bg2: '#3f2e21', accent: '#d6b286', label: 'TIMBER & OFFCUTS' },
  METAL: { bg1: '#111827', bg2: '#1f2937', accent: '#9ca3af', label: 'STRUCTURAL ALLOY' },
  PLASTIC: { bg1: '#0b1d1c', bg2: '#134e4a', accent: '#5eead4', label: 'POLYMER & CRATES' },
  TEXTILE: { bg1: '#1e1b2e', bg2: '#312e4a', accent: '#c4b5fd', label: 'INDUSTRIAL FABRIC' },
  PAPER_CARDBOARD: { bg1: '#231c17', bg2: '#443627', accent: '#e7c697', label: 'KRAFT & FIBERBOARD' },
  PACKAGING: { bg1: '#0f2419', bg2: '#1b4332', accent: '#a3e635', label: 'REUSABLE LOGISTICS' },
  EQUIPMENT: { bg1: '#111820', bg2: '#1e293b', accent: '#93c5fd', label: 'FACILITY EQUIPMENT' },
  EVENT_FIXTURES: { bg1: '#14171a', bg2: '#272c33', accent: '#a3e635', label: 'MODULAR FIXTURES' },
  CONSTRUCTION_OFFCUTS: { bg1: '#1c1c1a', bg2: '#363631', accent: '#d4d4aa', label: 'SITE SURPLUS' },
  ELECTRONICS: { bg1: '#0c1622', bg2: '#172554', accent: '#60a5fa', label: 'HARDWARE MODULES' },
  GLASS: { bg1: '#0f1f24', bg2: '#164e63', accent: '#a5f3fc', label: 'ARCHITECTURAL GLASS' },
  OTHER: { bg1: '#141615', bg2: '#262b28', accent: '#a3e635', label: 'REUSABLE LOT' },
};

export function getMaterialVisual(item) {
  const palette = CATEGORY_PALETTE[item?.category] || CATEGORY_PALETTE.OTHER;
  if (item?.images && item.images.length > 0 && item.images[0]?.fileUrl) {
    return item.images[0].fileUrl;
  }

  const titleSafe = (item?.title || 'Reusable Material').slice(0, 28).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const specSafe = (item?.dimensions || item?.composition || palette.label)
    .slice(0, 34)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${palette.bg1}"/>
        <stop offset="100%" stop-color="${palette.bg2}"/>
      </linearGradient>
      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#ffffff" stroke-opacity="0.04" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="800" height="500" fill="url(#g)"/>
    <rect width="800" height="500" fill="url(#grid)"/>
    <circle cx="660" cy="110" r="150" fill="${palette.accent}" fill-opacity="0.10"/>
    <rect x="48" y="48" width="704" height="404" rx="16" fill="none" stroke="#ffffff" stroke-opacity="0.12"/>
    <rect x="76" y="84" width="160" height="28" rx="14" fill="${palette.accent}" fill-opacity="0.18"/>
    <text x="92" y="102" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="700" fill="${palette.accent}" letter-spacing="1.4">${palette.label}</text>
    <text x="76" y="250" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="34" font-weight="700" fill="#FFFFFF">${titleSafe}</text>
    <text x="76" y="294" font-family="JetBrains Mono, monospace" font-size="16" fill="#D1D5DB" opacity="0.85">${specSafe}</text>
    <text x="76" y="408" font-family="Inter, Arial, sans-serif" font-size="13" fill="#9CA3AF" letter-spacing="1">MATLOOP · CIRCULAR MATERIAL SPEC</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
