import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Truck, Package } from 'lucide-react';
import StatusBadge from './StatusBadge';

function toDateKey(val) {
  if (!val) return null;
  const s = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function ScheduleCalendar({ mode = 'buyer', exchanges = [], requests = [] }) {
  const isSupplier = mode === 'supplier';
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => formatKey(today), [today]);

  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const eventsByDate = useMemo(() => {
    const map = {};
    const add = (key, item) => {
      if (!key) return;
      if (!map[key]) map[key] = [];
      map[key].push(item);
    };

    const linkedRequestIds = new Set();

    (exchanges || []).forEach((ex) => {
      if (ex.requestId) linkedRequestIds.add(ex.requestId);
      const key = toDateKey(ex.pickupSlot) || toDateKey(ex.preferredPickupDate) || toDateKey(ex.createdAt);
      add(key, {
        uid: `ex-${ex.id}`,
        kind: 'EXCHANGE',
        id: ex.id,
        title: ex.listingTitle,
        qty: `${ex.agreedQty} ${ex.unit}`,
        counterparty: isSupplier ? ex.buyerOrganization : ex.supplierOrganization,
        fulfillment: ex.fulfillmentMode === 'COURIER_SHIPPING' ? 'Carrier Shipping' : 'Buyer Pickup',
        status: ex.status,
        link: '/exchanges',
      });
    });

    (requests || []).forEach((r) => {
      if (linkedRequestIds.has(r.id) || r.exchangeId) return;
      const key = toDateKey(r.preferredPickupDate) || toDateKey(r.createdAt);
      add(key, {
        uid: `req-${r.id}`,
        kind: 'REQUEST',
        id: r.id,
        title: r.listingTitle,
        qty: `${r.requestedQty} ${r.listingUnit}`,
        counterparty: isSupplier ? r.buyerOrganization : r.supplierOrganization,
        fulfillment: r.fulfillmentMode === 'COURIER_SHIPPING' ? 'Carrier Shipping' : 'Buyer Pickup',
        status: r.status,
        link: '/requests',
      });
    });

    return map;
  }, [exchanges, requests, isSupplier]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  const selectedEvents = eventsByDate[selectedKey] || [];
  const selectedFormatted = new Date(`${selectedKey}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="mt-6 rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="font-display text-base font-bold flex items-center gap-2 text-[#171B19] dark:text-[#F2F4EF]">
            <CalendarIcon size={17} className="text-[#234E4B] dark:text-[#B5F36A]" />
            {isSupplier ? 'Delivery Schedule Calendar' : 'Orders & Pickup Calendar'}
          </h3>
          <p className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-0.5">
            {isSupplier
              ? 'View your scheduled deliveries and pending dispatches by date.'
              : 'Track your placed orders, scheduled pickups, and incoming deliveries by date.'}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month - 1, 1))}
            className="p-1.5 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] hover:bg-[#F5F2EC] dark:hover:bg-[#222F29] cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft size={15} />
          </button>
          <span className="px-3 text-xs font-semibold min-w-[125px] text-center text-[#171B19] dark:text-[#F2F4EF]">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month + 1, 1))}
            className="p-1.5 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] hover:bg-[#F5F2EC] dark:hover:bg-[#222F29] cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight size={15} />
          </button>
          <button
            type="button"
            onClick={() => {
              setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
              setSelectedKey(todayKey);
            }}
            className="ml-1 px-2.5 py-1.5 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] text-xs font-semibold hover:bg-[#F5F2EC] dark:hover:bg-[#222F29] cursor-pointer"
          >
            Today
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7">
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-mono-spec uppercase text-[#737B76] dark:text-[#A8B2AA] mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-14 rounded-lg" />;
              const key = formatKey(cell);
              const items = eventsByDate[key] || [];
              const isSelected = key === selectedKey;
              const isToday = key === todayKey;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedKey(key)}
                  className={`h-14 rounded-lg border p-1.5 flex flex-col justify-between text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#234E4B] dark:border-[#A8E63A] bg-[#234E4B]/10 dark:bg-[#234E4B]/30'
                      : 'border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC]/50 dark:bg-[#151D1A] hover:border-[#234E4B]/50'
                  }`}
                >
                  <span
                    className={`text-xs font-semibold leading-none ${
                      isToday
                        ? 'inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#234E4B] text-[#A8E63A]'
                        : 'text-[#171B19] dark:text-[#F2F4EF]'
                    }`}
                  >
                    {cell.getDate()}
                  </span>
                  {items.length > 0 && (
                    <span className="text-[10px] font-mono-spec font-semibold px-1.5 py-0.5 rounded bg-[#234E4B] text-[#A8E63A] self-end">
                      {items.length} {items.length === 1 ? (isSupplier ? 'del' : 'ord') : (isSupplier ? 'dels' : 'ords')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC]/70 dark:bg-[#151D1A] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E2E3DC] dark:border-[#2D3932] pb-2.5">
            <strong className="text-xs font-mono-spec uppercase tracking-wider text-[#234E4B] dark:text-[#B5F36A]">
              {selectedFormatted}
            </strong>
            <span className="text-[11px] text-[#737B76] dark:text-[#A8B2AA]">
              {selectedEvents.length} {selectedEvents.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          {selectedEvents.length === 0 ? (
            <p className="text-xs text-[#737B76] dark:text-[#A8B2AA] py-6 text-center">
              {isSupplier ? 'No deliveries scheduled for this date.' : 'No orders or pickups on this date.'}
            </p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {selectedEvents.map((ev) => (
                <Link
                  key={ev.uid}
                  to={ev.link}
                  className="block rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-3 hover:border-[#234E4B]/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-[#171B19] dark:text-[#F2F4EF] flex items-center gap-1.5">
                      {ev.kind === 'EXCHANGE' ? <Truck size={13} className="text-[#234E4B] dark:text-[#B5F36A]" /> : <Package size={13} className="text-[#234E4B] dark:text-[#B5F36A]" />}
                      {ev.title}
                    </span>
                    <StatusBadge status={ev.status} />
                  </div>
                  <div className="text-[11px] text-[#737B76] dark:text-[#A8B2AA] mt-1">
                    {isSupplier ? 'Buyer' : 'Supplier'}: {ev.counterparty} · <strong className="font-mono-spec text-[#171B19] dark:text-[#F2F4EF]">{ev.qty}</strong>
                  </div>
                  <div className="text-[10px] font-mono-spec text-[#234E4B] dark:text-[#B5F36A] mt-1">
                    {ev.kind === 'EXCHANGE' ? `Exchange #${ev.id}` : `Request #${ev.id}`} · {ev.fulfillment}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
