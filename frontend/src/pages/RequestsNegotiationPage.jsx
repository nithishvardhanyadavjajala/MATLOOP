import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, X, Repeat, History, ArrowRight } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { TableSkeleton } from '../components/SkeletonLoader';
import { exchangeService } from '../services/exchangeService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, formatLabel } from '../utils/constants';

export default function RequestsNegotiationPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [counterForm, setCounterForm] = useState({ proposedQty: '', proposedPrice: '', proposedTerms: '', message: '' });
  const [showCounter, setShowCounter] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadRequests = (keepId) => {
    setLoading(true);
    exchangeService
      .getRequests()
      .then((list) => {
        const items = list || [];
        setRequests(items);
        if (items.length > 0) {
          const match = keepId ? items.find((r) => r.id === keepId) : items[0];
          setSelected(match || items[0]);
        } else {
          setSelected(null);
        }
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const canAct = (req) => {
    if (!req || !user) return { accept: false, counter: false, reject: false, cancel: false };
    const isSupplier = user.id === req.supplierId;
    const isBuyer = user.id === req.buyerId;
    const supplierTurn = req.status === 'PENDING' || req.status === 'COUNTERED_BY_BUYER';
    const buyerTurn = req.status === 'COUNTERED_BY_SUPPLIER';
    const open = ['PENDING', 'COUNTERED_BY_SUPPLIER', 'COUNTERED_BY_BUYER'].includes(req.status);

    return {
      accept: open && ((isSupplier && supplierTurn) || (isBuyer && buyerTurn)),
      counter: open && ((isSupplier && supplierTurn) || (isBuyer && buyerTurn)),
      reject: open && ((isSupplier && supplierTurn) || (isBuyer && buyerTurn)),
      cancel: open && isBuyer,
    };
  };

  const performAction = async (action, extra = {}) => {
    if (!selected || submitting) return;
    setError('');
    setFeedback('');
    setSubmitting(true);
    try {
      const res = await exchangeService.actOnRequest(selected.id, { action, ...extra });
      setShowCounter(false);
      setFeedback(
        action === 'ACCEPT'
          ? t('requestsPage.acceptedSuccess')
          : action === 'COUNTER'
          ? t('requestsPage.counterSuccess')
          : t('requestsPage.rejectedSuccess')
      );
      loadRequests(selected.id);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openCounterForm = () => {
    setCounterForm({
      proposedQty: selected.requestedQty,
      proposedPrice: selected.quotedPrice ?? '',
      proposedTerms: selected.proposedTerms || '',
      message: '',
    });
    setShowCounter(true);
  };

  const permissions = canAct(selected);

  return (
    <DashboardLayout
      title={t('requestsPage.title')}
      subtitle={t('requestsPage.subtitle')}
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</div>
      )}
      {feedback && (
        <div className="mb-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-12 text-center space-y-4">
          <p className="text-sm text-[#737B76] dark:text-[#A8B2AA]">{t('requestsPage.noRequests')}</p>
          <Button to="/marketplace" variant="dark">{t('buyerDashboard.browseMarketplace')}</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Request List */}
          <div className="lg:col-span-5 rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-3 space-y-2">
            {requests.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelected(r);
                  setShowCounter(false);
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  selected?.id === r.id
                    ? 'border-[#234E4B] dark:border-[#4D9185] bg-[#F5F2EC] dark:bg-[#151D1A]'
                    : 'border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] hover:bg-[#F5F2EC] dark:hover:bg-[#222F29]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <strong className="text-sm text-[#171B19] dark:text-[#F2F4EF]">{r.listingTitle}</strong>
                  <StatusBadge status={r.status} />
                </div>
                <div className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-1">
                  {user?.id === r.supplierId
                    ? `${t('requestsPage.buyerLabel')} ${r.buyerOrganization}`
                    : `${t('requestsPage.supplierLabel')} ${r.supplierOrganization}`}
                </div>
                <div className="text-xs font-mono-spec font-semibold text-[#234E4B] dark:text-[#B5F36A] mt-1.5">
                  {r.requestedQty} {r.listingUnit} ({t('components.availableQty')} {r.listingAvailableQty})
                </div>
              </button>
            ))}
          </div>

          {/* Negotiation Workspace */}
          {selected && (
            <div className="lg:col-span-7 rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-mono-spec text-[11px] text-[#737B76] dark:text-[#A8B2AA]">REQUEST #{selected.id}</span>
                  <h2 className="font-display text-xl font-bold text-[#171B19] dark:text-[#F2F4EF] mt-0.5">{selected.listingTitle}</h2>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#F5F2EC] dark:bg-[#151D1A] border border-[#E2E3DC] dark:border-[#2D3932] p-4 text-xs">
                <div>
                  <span className="text-[#737B76] dark:text-[#A8B2AA] block">{t('requestsPage.proposedLabel')}</span>
                  <strong className="font-mono-spec text-sm text-[#171B19] dark:text-[#F2F4EF] mt-0.5 block">
                    {selected.requestedQty} {selected.listingUnit}
                  </strong>
                </div>
                <div>
                  <span className="text-[#737B76] dark:text-[#A8B2AA] block">{t('materialDetails.availableStock')}</span>
                  <strong className="font-mono-spec text-sm text-[#171B19] dark:text-[#F2F4EF] mt-0.5 block">
                    {selected.listingAvailableQty} {selected.listingUnit}
                  </strong>
                </div>
                <div>
                  <span className="text-[#737B76] dark:text-[#A8B2AA] block">{t('requestsPage.quoteLabel')}</span>
                  <strong className="font-mono-spec text-sm text-[#171B19] dark:text-[#F2F4EF] mt-0.5 block">
                    {selected.quotedPrice != null ? `INR ${selected.quotedPrice}` : t('common.free')}
                  </strong>
                </div>
              </div>

              {selected.proposedTerms && (
                <div className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
                  <strong className="text-[#171B19] dark:text-[#F2F4EF]">{t('marketplace.proposedTerms')}:</strong> {selected.proposedTerms}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {permissions.accept && (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={submitting}
                    onClick={() => performAction('ACCEPT', { message: 'Terms accepted and quantity reserved.' })}
                  >
                    <Check size={14} />{' '}
                    {user?.id === selected.supplierId ? t('requestsPage.acceptAndReserve') : t('common.submit')}
                  </Button>
                )}
                {permissions.counter && (
                  <Button variant="outline" size="sm" disabled={submitting} onClick={openCounterForm}>
                    <Repeat size={14} /> {t('requestsPage.counterOffer')}
                  </Button>
                )}
                {permissions.reject && (
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={submitting}
                    onClick={() => performAction('REJECT', { message: 'Declined during negotiation.' })}
                  >
                    <X size={14} /> {t('requestsPage.reject')}
                  </Button>
                )}
                {permissions.cancel && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={submitting}
                    onClick={() => performAction('CANCEL', { message: 'Cancelled by buyer.' })}
                  >
                    {t('requestsPage.withdraw')}
                  </Button>
                )}
                {selected.exchangeId && (
                  <Button to="/exchanges" variant="dark" size="sm">
                    {t('workspace.exchanges')} #{selected.exchangeId} <ArrowRight size={14} />
                  </Button>
                )}
              </div>

              {showCounter && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    performAction('COUNTER', {
                      proposedQty: Number(counterForm.proposedQty),
                      proposedPrice: counterForm.proposedPrice !== '' ? Number(counterForm.proposedPrice) : null,
                      proposedTerms: counterForm.proposedTerms,
                      message: counterForm.message,
                    });
                  }}
                  className="rounded-xl border border-[#234E4B]/30 dark:border-[#4D9185]/40 bg-[#F5F2EC] dark:bg-[#151D1A] p-4 space-y-3"
                >
                  <h4 className="font-display text-sm font-bold">{t('requestsPage.counterOffer')}</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        {t('requestsPage.counterQty')} ({selected.listingUnit}) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={selected.listingAvailableQty}
                        value={counterForm.proposedQty}
                        onChange={(e) => setCounterForm({ ...counterForm, proposedQty: e.target.value })}
                        required
                        className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        {t('requestsPage.counterQuote')}
                        {selected.pricingMode !== 'NEGOTIABLE' && ' (Locked)'}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        disabled={selected.pricingMode !== 'NEGOTIABLE'}
                        value={counterForm.proposedPrice}
                        onChange={(e) => setCounterForm({ ...counterForm, proposedPrice: e.target.value })}
                        className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm disabled:opacity-60"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t('marketplace.proposedTerms')}</label>
                    <input
                      value={counterForm.proposedTerms}
                      onChange={(e) => setCounterForm({ ...counterForm, proposedTerms: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t('requestsPage.counterMsg')}</label>
                    <input
                      required
                      value={counterForm.message}
                      onChange={(e) => setCounterForm({ ...counterForm, message: e.target.value })}
                      placeholder={t('requestsPage.counterMsgPlaceholder')}
                      className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setShowCounter(false)}>{t('common.cancel')}</Button>
                    <Button type="submit" variant="dark" size="sm" disabled={submitting}>{t('requestsPage.submitCounter')}</Button>
                  </div>
                </form>
              )}

              <div>
                <h4 className="font-display text-sm font-bold flex items-center gap-2 mb-3">
                  <History size={15} className="text-[#234E4B] dark:text-[#B5F36A]" /> {t('requestsPage.historyTitle')} ({selected.negotiations?.length || 0})
                </h4>
                <div className="space-y-2.5">
                  {(selected.negotiations || []).map((n) => (
                    <div
                      key={n.id}
                      className="rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] border-l-4 border-l-[#234E4B] dark:border-l-[#4D9185] bg-[#F5F2EC] dark:bg-[#151D1A] p-3 text-xs"
                    >
                      <div className="flex flex-wrap justify-between gap-2">
                        <strong className="text-[#171B19] dark:text-[#F2F4EF]">
                          {(() => {
                            const partyRole = n.senderId === selected.buyerId
                              ? 'BUYER'
                              : n.senderId === selected.supplierId
                              ? 'SUPPLIER'
                              : n.senderRole;
                            return `${n.senderName} (${t(`statuses.${partyRole}`, { defaultValue: formatLabel(partyRole) })}) — ${formatLabel(n.actionType)}`;
                          })()}
                        </strong>
                        <span className="text-[#737B76] dark:text-[#A8B2AA]">{formatDateTime(n.createdAt)}</span>
                      </div>
                      <p className="text-[#737B76] dark:text-[#A8B2AA] mt-1">{n.message}</p>
                      {n.proposedQty && (
                        <div className="mt-1 font-mono-spec text-[11px] font-semibold text-[#234E4B] dark:text-[#B5F36A]">
                          {t('requestsPage.proposedOffer')} {n.proposedQty} {selected.listingUnit}
                          {n.proposedTerms ? ` · ${n.proposedTerms}` : ''}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
