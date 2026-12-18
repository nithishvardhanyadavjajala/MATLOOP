import React from 'react';

const DEFAULT_ITEMS = [
  { tag: 'WOOD', label: 'CNC Birch & Timber Offcuts' },
  { tag: 'METAL', label: 'Structural Aluminum & Steel' },
  { tag: 'PACKAGING', label: 'Reusable Euro Crates & Pallets' },
  { tag: 'PLASTIC', label: 'HDPE Sheets & Molded Bins' },
  { tag: 'FABRIC', label: 'Industrial Canvas & PET Felt' },
  { tag: 'PAPER', label: 'Overstock Kraft & Corrugated' },
  { tag: 'EQUIPMENT', label: 'SS-304 Prep Tables & Racks' },
  { tag: 'FIXTURES', label: 'Modular Event Trusses' },
  { tag: 'MATLOOP', label: 'Materials deserve another life.' },
];

export default function Marquee({ items = DEFAULT_ITEMS, dark = true, slow = false }) {
  const track = [...items, ...items];

  return (
    <div
      className={`marquee-wrapper relative w-full overflow-hidden border-y ${
        dark ? 'bg-[#0B0D0C] border-white/10 text-white' : 'bg-[#F0F1EC] border-[#DFDFD8] text-[#111413]'
      } py-4`}
      aria-label="Reusable material categories marquee"
    >
      <div className={slow ? 'animate-marquee-slow' : 'animate-marquee'}>
        {track.map((item, idx) => (
          <div key={idx} className="flex items-center gap-4 px-6 whitespace-nowrap">
            <span
              className={`font-mono-spec text-[11px] font-semibold tracking-widest px-2.5 py-1 rounded ${
                dark ? 'bg-white/10 text-[#A3E635]' : 'bg-[#111413] text-[#A3E635]'
              }`}
            >
              {item.tag}
            </span>
            <span className="text-sm font-medium tracking-tight opacity-90">{item.label}</span>
            <span className="text-[#A3E635]/60 text-xs">•</span>
          </div>
        ))}
      </div>
    </div>
  );
}
