import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { MapPin, Layers, ArrowUpRight, Truck, Tag } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatLabel } from '../utils/constants';
import { getMaterialVisual } from '../assets/materialVisuals';

function formatPriceTag(item, t) {
  if (!item.pricingMode || item.pricingMode === 'FREE') {
    return t('common.free');
  }
  const currency = item.currency || 'INR';
  const amount = item.unitPrice != null ? `${currency} ${item.unitPrice}` : '';
  return item.pricingMode === 'FIXED' ? `${amount} / ${item.unit}` : `${t('common.negotiable')} ${amount ? `(${amount})` : ''}`;
}

export default function MaterialCard({ item, view = 'grid', onRequestClick }) {
  const { t } = useTranslation();
  const imageSrc = getMaterialVisual(item);
  const displayLoc = item.publicLocationLabel || item.city || item.location;

  if (view === 'list') {
    return (
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
        className="group rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-4 sm:p-5 shadow-[0_2px_10px_rgba(23,27,25,0.03)] hover:border-[#234E4B]/40 dark:hover:border-[#4D9185]/60 hover:shadow-[0_10px_28px_rgba(35,78,75,0.1)] transition-all flex flex-col md:flex-row gap-5"
      >
        <div className="w-full md:w-56 h-44 md:h-auto rounded-lg overflow-hidden bg-[#153735] shrink-0 relative">
          <img
            src={imageSrc}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="absolute top-2.5 left-2.5 rounded-md bg-[#153735]/90 backdrop-blur px-2.5 py-1 text-[10px] font-mono-spec font-semibold text-[#A8E63A] uppercase">
            {t(`categories.${item.category}`, { defaultValue: formatLabel(item.category) })}
          </span>
        </div>

        <div className="flex-1 flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#171B19] dark:text-[#F2F4EF] group-hover:text-[#234E4B] dark:group-hover:text-[#B5F36A] transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-0.5">
                  {item.supplierOrganization} ·{' '}
                  <span className="text-[#234E4B] dark:text-[#B5F36A] font-medium">{item.composition}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={item.conditionGrade} />
                <StatusBadge status={item.status} />
              </div>
            </div>
            <p className="text-sm text-[#737B76] dark:text-[#A8B2AA] mt-2.5 line-clamp-2">{item.description}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-[#E2E3DC] dark:border-[#2D3932] text-xs text-[#737B76] dark:text-[#A8B2AA]">
            <div className="flex items-center gap-1.5">
              <Layers size={14} className="text-[#234E4B] dark:text-[#B5F36A] shrink-0" />
              <span>
                <strong className="font-mono-spec text-[#171B19] dark:text-[#F2F4EF]">
                  {item.availableQuantity} {item.unit}
                </strong>{' '}
                avail.
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Tag size={14} className="text-[#234E4B] dark:text-[#B5F36A] shrink-0" />
              <span className="font-medium text-[#171B19] dark:text-[#F2F4EF] truncate">{formatPriceTag(item, t)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin size={14} className="text-[#234E4B] dark:text-[#B5F36A] shrink-0" />
              <span className="truncate">{displayLoc}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Truck size={14} className="text-[#234E4B] dark:text-[#B5F36A] shrink-0" />
              <span className="truncate">{item.pickupTerms}</span>
            </div>
          </div>
        </div>

        <div className="flex md:flex-col justify-end gap-2 shrink-0">
          <Link
            to={`/materials/${item.id}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#222F29] px-4 py-2 text-xs font-semibold text-[#171B19] dark:text-[#F2F4EF] hover:border-[#234E4B] dark:hover:border-[#4D9185] transition-colors"
          >
            {t('common.viewDetails')} <ArrowUpRight size={14} />
          </Link>
          {onRequestClick ? (
            <button
              type="button"
              onClick={() => onRequestClick(item)}
              className="inline-flex items-center justify-center rounded-lg matloop-cta-gradient px-4 py-2 text-xs font-semibold text-[#A8E63A] hover:opacity-95 transition-opacity cursor-pointer"
            >
              {t('marketplace.requestMaterial')}
            </button>
          ) : (
            <Link
              to={`/materials/${item.id}`}
              className="inline-flex items-center justify-center rounded-lg matloop-cta-gradient px-4 py-2 text-xs font-semibold text-[#A8E63A] hover:opacity-95 transition-opacity"
            >
              {t('marketplace.requestMaterial')}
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
      className="group rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] overflow-hidden shadow-[0_2px_12px_rgba(23,27,25,0.03)] hover:border-[#234E4B]/40 dark:hover:border-[#4D9185]/60 hover:shadow-[0_14px_34px_rgba(35,78,75,0.1)] transition-all flex flex-col"
    >
      <div className="relative h-48 bg-[#153735] overflow-hidden">
        <img
          src={imageSrc}
          alt={item.title}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="rounded-md bg-[#153735]/90 backdrop-blur px-2.5 py-1 text-[10px] font-mono-spec font-semibold text-[#A8E63A] uppercase tracking-wider">
            {t(`categories.${item.category}`, { defaultValue: formatLabel(item.category) })}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <StatusBadge status={item.conditionGrade} />
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-base font-bold text-[#171B19] dark:text-[#F2F4EF] leading-snug group-hover:text-[#234E4B] dark:group-hover:text-[#B5F36A] transition-colors">
            {item.title}
          </h3>
          <StatusBadge status={item.status} />
        </div>

        <p className="text-[11px] text-[#737B76] dark:text-[#A8B2AA] mt-1 font-medium">
          {item.supplierOrganization} · {item.composition}
        </p>

        <p className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-2 line-clamp-2 leading-relaxed">
          {item.description}
        </p>

        <div className="mt-4 space-y-2 text-xs text-[#737B76] dark:text-[#A8B2AA]">
          <div className="flex items-center gap-2">
            <Layers size={14} className="text-[#234E4B] dark:text-[#B5F36A] shrink-0" />
            <span>
              {t('components.availableQty')}{' '}
              <strong className="font-mono-spec text-[#171B19] dark:text-[#F2F4EF]">
                {item.availableQuantity} {item.unit}
              </strong>{' '}
              <span className="text-[#737B76] dark:text-[#A8B2AA]">/ {item.quantity}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Tag size={14} className="text-[#234E4B] dark:text-[#B5F36A] shrink-0" />
            <span className="font-semibold text-[#234E4B] dark:text-[#B5F36A]">{formatPriceTag(item, t)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin size={14} className="text-[#234E4B] dark:text-[#B5F36A] shrink-0" />
            <span className="truncate">
              {displayLoc}
              {item.distanceKm != null ? ` (~${item.distanceKm} km)` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Truck size={14} className="text-[#234E4B] dark:text-[#B5F36A] shrink-0" />
            <span className="truncate">{item.pickupTerms}</span>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t border-[#E2E3DC] dark:border-[#2D3932] flex items-center justify-between gap-2">
          <Link
            to={`/materials/${item.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#171B19] dark:text-[#F2F4EF] hover:text-[#234E4B] dark:hover:text-[#B5F36A] transition-colors"
          >
            {t('common.viewDetails')} <ArrowUpRight size={14} />
          </Link>

          {onRequestClick ? (
            <button
              type="button"
              onClick={() => onRequestClick(item)}
              className="rounded-lg matloop-cta-gradient px-3.5 py-2 text-xs font-semibold text-[#A8E63A] hover:opacity-95 transition-opacity cursor-pointer"
            >
              {t('marketplace.requestMaterial')}
            </button>
          ) : (
            <Link
              to={`/materials/${item.id}`}
              className="rounded-lg matloop-cta-gradient px-3.5 py-2 text-xs font-semibold text-[#A8E63A] hover:opacity-95 transition-opacity"
            >
              {t('marketplace.requestMaterial')}
            </Link>
          )}
        </div>
      </div>
    </motion.div>
  );
}
