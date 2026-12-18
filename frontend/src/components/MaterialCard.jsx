import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Layers, ArrowUpRight, Truck } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatLabel } from '../utils/constants';
import { getMaterialVisual } from '../assets/materialVisuals';

export default function MaterialCard({ item, view = 'grid', onRequestClick }) {
  const imageSrc = getMaterialVisual(item);

  if (view === 'list') {
    return (
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
        className="group rounded-xl border border-[#E2E4DE] bg-white p-4 sm:p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:border-[#111413]/30 hover:shadow-[0_10px_28px_rgba(0,0,0,0.06)] transition-all flex flex-col md:flex-row gap-5"
      >
        <div className="w-full md:w-56 h-44 md:h-auto rounded-lg overflow-hidden bg-[#121614] shrink-0 relative">
          <img
            src={imageSrc}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="absolute top-2.5 left-2.5 rounded-md bg-[#0B0D0C]/80 backdrop-blur px-2.5 py-1 text-[10px] font-mono-spec font-semibold text-[#A3E635] uppercase">
            {formatLabel(item.category)}
          </span>
        </div>

        <div className="flex-1 flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#111413] group-hover:text-[#15803D] transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs text-[#5B635E] mt-0.5">{item.supplierOrganization}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={item.conditionGrade} />
                <StatusBadge status={item.status} />
              </div>
            </div>
            <p className="text-sm text-[#4A524D] mt-2.5 line-clamp-2">{item.description}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#ECEEE8] text-xs text-[#5B635E]">
            <div className="flex items-center gap-1.5">
              <Layers size={14} className="text-[#16A34A] shrink-0" />
              <span>
                <strong className="font-mono-spec text-[#111413]">
                  {item.availableQuantity} {item.unit}
                </strong>{' '}
                available
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin size={14} className="text-[#16A34A] shrink-0" />
              <span className="truncate">{item.city || item.location}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Truck size={14} className="text-[#16A34A] shrink-0" />
              <span className="truncate">{item.pickupTerms}</span>
            </div>
          </div>
        </div>

        <div className="flex md:flex-col justify-end gap-2 shrink-0">
          <Link
            to={`/materials/${item.id}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D4D7D1] bg-white px-4 py-2 text-xs font-semibold text-[#111413] hover:border-[#111413] transition-colors"
          >
            View Details <ArrowUpRight size={14} />
          </Link>
          {onRequestClick ? (
            <button
              type="button"
              onClick={() => onRequestClick(item)}
              className="inline-flex items-center justify-center rounded-lg bg-[#111413] px-4 py-2 text-xs font-semibold text-[#A3E635] hover:bg-[#222825] transition-colors cursor-pointer"
            >
              Request Material
            </button>
          ) : (
            <Link
              to={`/materials/${item.id}`}
              className="inline-flex items-center justify-center rounded-lg bg-[#111413] px-4 py-2 text-xs font-semibold text-[#A3E635] hover:bg-[#222825] transition-colors"
            >
              Request Material
            </Link>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="group rounded-xl border border-[#E2E4DE] bg-white overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:border-[#111413]/30 hover:shadow-[0_14px_34px_rgba(0,0,0,0.07)] transition-all flex flex-col"
    >
      <div className="relative h-48 bg-[#121614] overflow-hidden">
        <img
          src={imageSrc}
          alt={item.title}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="rounded-md bg-[#0B0D0C]/85 backdrop-blur px-2.5 py-1 text-[10px] font-mono-spec font-semibold text-[#A3E635] uppercase tracking-wider">
            {formatLabel(item.category)}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <StatusBadge status={item.conditionGrade} />
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-base font-bold text-[#111413] leading-snug group-hover:text-[#15803D] transition-colors">
            {item.title}
          </h3>
          <StatusBadge status={item.status} />
        </div>

        <p className="text-xs text-[#5B635E] mt-2 line-clamp-2 leading-relaxed">{item.description}</p>

        <div className="mt-4 space-y-2 text-xs text-[#5B635E]">
          <div className="flex items-center gap-2">
            <Layers size={14} className="text-[#16A34A] shrink-0" />
            <span>
              Available:{' '}
              <strong className="font-mono-spec text-[#111413]">
                {item.availableQuantity} {item.unit}
              </strong>{' '}
              <span className="text-[#8B938E]">/ {item.quantity}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin size={14} className="text-[#16A34A] shrink-0" />
            <span className="truncate">
              {item.location}
              {item.distanceKm != null ? ` (${item.distanceKm} km)` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Truck size={14} className="text-[#16A34A] shrink-0" />
            <span className="truncate">{item.pickupTerms}</span>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t border-[#ECEEE8] flex items-center justify-between gap-2">
          <Link
            to={`/materials/${item.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#111413] hover:text-[#16A34A] transition-colors"
          >
            View Details <ArrowUpRight size={14} />
          </Link>

          {onRequestClick ? (
            <button
              type="button"
              onClick={() => onRequestClick(item)}
              className="rounded-lg bg-[#111413] px-3.5 py-2 text-xs font-semibold text-[#A3E635] hover:bg-[#222825] transition-colors cursor-pointer"
            >
              Request
            </button>
          ) : (
            <Link
              to={`/materials/${item.id}`}
              className="rounded-lg bg-[#111413] px-3.5 py-2 text-xs font-semibold text-[#A3E635] hover:bg-[#222825] transition-colors"
            >
              Request
            </Link>
          )}
        </div>
      </div>
    </motion.div>
  );
}
