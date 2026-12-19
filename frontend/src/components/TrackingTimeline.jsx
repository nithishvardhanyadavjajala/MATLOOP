import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  Circle,
  Truck,
  PackageCheck,
  MapPin,
  Clock,
  AlertTriangle,
  CalendarClock,
} from 'lucide-react';
import { formatDateTime } from '../utils/constants';

const EXCEPTIONAL_STATES = new Set(['CANCELLED', 'DELIVERY_FAILED', 'DISPUTED', 'RESCHEDULED']);

export default function TrackingTimeline({ exchange, trackingData }) {
  const { t } = useTranslation();
  const PRIMARY_STEPS = [
    { key: 'ACCEPTED', label: t('tracking.milestoneAccepted'), hint: 'Agreed quantity locked' },
    { key: 'SHIPPED', label: t('tracking.milestoneShipped'), hint: 'Material left source' },
    { key: 'OUT_FOR_DELIVERY', label: t('tracking.milestoneOutForDelivery'), hint: 'In transit / pickup window' },
    { key: 'HANDOVER_PENDING', label: t('tracking.milestoneHandoverPending'), hint: t('tracking.otpActive') },
    { key: 'HANDOVER_SUCCESSFUL', label: t('tracking.milestoneSuccessful'), hint: 'Physical transfer verified' },
  ];
  const currentStatus = trackingData?.currentStatus || exchange?.trackingStatus || 'ACCEPTED';
  const events = trackingData?.events || [];
  const isException = EXCEPTIONAL_STATES.has(currentStatus);

  // Determine highest primary milestone reached from status & events
  const reachedSet = new Set(events.map((ev) => ev.status));
  if (!isException) {
    reachedSet.add(currentStatus);
  }
  let highestIdx = PRIMARY_STEPS.findIndex((s) => s.key === currentStatus);
  if (highestIdx < 0) {
    highestIdx = PRIMARY_STEPS.reduce((acc, s, idx) => (reachedSet.has(s.key) ? idx : acc), 0);
  }

  return (
    <div className="space-y-4">
      {/* Exchange & Schedule Summary */}
      <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-mono-spec uppercase tracking-widest text-[#737B76] dark:text-[#A8B2AA]">
              Exchange EX-{exchange?.id}
            </span>
            <h4 className="font-display text-sm font-bold text-[#171B19] dark:text-[#F2F4EF]">
              {exchange?.listingTitle} · {exchange?.agreedQty} {exchange?.unit}
            </h4>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-mono-spec font-semibold ${
              isException
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                : 'bg-[#234E4B] text-[#A8E63A]'
            }`}
          >
            {t(`statuses.${currentStatus}`, { defaultValue: currentStatus.replace(/_/g, ' ') })}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-2 border-t border-[#E2E3DC] dark:border-[#2D3932]">
          <div className="flex items-start gap-2">
            <Truck size={14} className="shrink-0 mt-0.5 text-[#234E4B] dark:text-[#B5F36A]" />
            <div>
              <span className="text-[#737B76] dark:text-[#A8B2AA] block">Parties</span>
              <strong>{exchange?.supplierName}</strong> → <strong>{exchange?.buyerName}</strong>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <CalendarClock size={14} className="shrink-0 mt-0.5 text-[#234E4B] dark:text-[#B5F36A]" />
            <div>
              <span className="text-[#737B76] dark:text-[#A8B2AA] block">Scheduled Slot (Asia/Kolkata)</span>
              <strong>{exchange?.pickupSlot ? formatDateTime(exchange.pickupSlot) : 'Not scheduled'}</strong>
            </div>
          </div>
          <div className="flex items-start gap-2 sm:col-span-2">
            <MapPin size={14} className="shrink-0 mt-0.5 text-[#234E4B] dark:text-[#B5F36A]" />
            <div>
              <span className="text-[#737B76] dark:text-[#A8B2AA] block">Pickup / Delivery Location</span>
              <strong>{exchange?.collectionLocation || 'Coordinate in schedule settings'}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Exceptional State Banner */}
      {isException && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-100 flex items-center gap-2.5">
          <AlertTriangle size={16} className="shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <strong>Status Attention: {currentStatus.replace(/_/g, ' ')}</strong>
            <div className="opacity-85">
              {currentStatus === 'RESCHEDULED'
                ? 'Schedule updated — any prior unverified 6-digit handover OTP has been invalidated.'
                : 'Coordinate with the counterparty or escalate to a Network Verifier if unresolved.'}
            </div>
          </div>
        </div>
      )}

      {/* Visual Milestone Stepper */}
      <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-4">
        <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#737B76] dark:text-[#A8B2AA] mb-3">
          Fulfillment Milestones
        </div>
        <div className="space-y-3">
          {PRIMARY_STEPS.map((step, idx) => {
            const done = !isException && idx <= highestIdx;
            const current = !isException && idx === highestIdx;
            const matchedEvent = [...events].reverse().find((ev) => ev.status === step.key);

            return (
              <div key={step.key} className="flex items-start gap-3">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-[#234E4B] text-[#A8E63A] dark:bg-[#4D9185] dark:text-[#101513]'
                        : 'bg-[#ECEAE3] dark:bg-[#222F29] text-[#737B76] dark:text-[#A8B2AA]'
                    } ${current ? 'ring-2 ring-[#A8E63A]' : ''}`}
                  >
                    {done ? (
                      idx === PRIMARY_STEPS.length - 1 ? <PackageCheck size={13} /> : <CheckCircle2 size={13} />
                    ) : (
                      <Circle size={12} />
                    )}
                  </div>
                  {idx < PRIMARY_STEPS.length - 1 && (
                    <div
                      className={`w-0.5 h-5 mt-1 ${
                        done && idx < highestIdx ? 'bg-[#234E4B] dark:bg-[#4D9185]' : 'bg-[#E2E3DC] dark:bg-[#2D3932]'
                      }`}
                    />
                  )}
                </div>

                <div className="flex-1 min-w-0 pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        done ? 'text-[#171B19] dark:text-[#F2F4EF]' : 'text-[#737B76] dark:text-[#A8B2AA]'
                      }`}
                    >
                      {step.label}
                    </span>
                    {matchedEvent?.occurredAt && (
                      <span className="text-[10px] font-mono-spec text-[#737B76] dark:text-[#A8B2AA] flex items-center gap-1">
                        <Clock size={10} /> {formatDateTime(matchedEvent.occurredAt)}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#737B76] dark:text-[#A8B2AA]">{step.hint}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Audit Timeline Log */}
      <div className="space-y-2">
        <div className="font-semibold text-[#171B19] dark:text-[#F2F4EF]">{t('tracking.title')}</div>
        {events.length === 0 ? (
          <p className="text-[#737B76] dark:text-[#A8B2AA]">{t('tracking.noEvents')}</p>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-2.5"
            >
              <div className="flex justify-between font-semibold text-[#171B19] dark:text-[#F2F4EF]">
                <span>{ev.status}</span>
                <span className="text-[10px] font-mono-spec text-[#737B76] dark:text-[#A8B2AA]">
                  {formatDateTime(ev.occurredAt)}
                </span>
              </div>
              {ev.locationNote && (
                <div className="text-[#737B76] dark:text-[#A8B2AA] text-[11px] mt-0.5">Location: {ev.locationNote}</div>
              )}
              {ev.notes && <div className="text-[#737B76] dark:text-[#A8B2AA] mt-0.5">{ev.notes}</div>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
