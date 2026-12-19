import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Repeat2, PlusCircle, Check, X, CalendarClock, Truck, CheckCircle2, AlertTriangle } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { TableSkeleton } from '../components/SkeletonLoader';
import { exchangeService } from '../services/exchangeService';
import { materialService } from '../services/materialService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/constants';

export default function DirectExchangesPage() {
  const { t } = useTranslation();
  const { user, switchWorkspace } = useAuth();
  const [searchParams] = useSearchParams();
  const targetListingIdParam = searchParams.get('targetListingId') || '';

  const [exchanges, setExchanges] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [marketListings, setMarketListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showPropose, setShowPropose] = useState(Boolean(targetListingIdParam));
  const [form, setForm] = useState({
    offeredMaterialId: '',
    offeredQty: '',
    requestedMaterialId: targetListingIdParam,
    requestedQty: '',
    monetaryDifference: '',
    currency: 'INR',
    terms: 'Mutual dock pickup within 7 days',
    collectionArrangement: 'Shared van coordination',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [actingId, setActingId] = useState(null);

  const inputClass =
    'w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm outline-none focus:border-[#234E4B] dark:focus:border-[#4D9185]';

  const [counterTarget, setCounterTarget] = useState(null);
  const [counterForm, setCounterForm] = useState({
    offeredQty: '',
    requestedQty: '',
    monetaryDifference: '',
    terms: '',
    message: '',
  });

  const [schedTarget, setSchedTarget] = useState(null);
  const [schedForm, setSchedForm] = useState({ pickupSlot: '', collectionArrangement: '', message: '' });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [dxList, marketRes] = await Promise.all([
        exchangeService.getDirectExchanges(),
        materialService.search({ page: 0, size: 50, sort: 'newest' }),
      ]);
      setExchanges(dxList || []);
      const allMarket = marketRes?.content || [];
      setMarketListings(allMarket.filter((m) => m.supplierId !== user?.id));

      // Fetch user's own listings if currently in supplier mode, or search owned items
      if (user?.role === 'SUPPLIER') {
        const mine = await materialService.getMyListings();
        setMyListings((mine || []).filter((m) => ['ACTIVE', 'PARTIALLY_RESERVED'].includes(m.status)));
      } else {
        setMyListings(allMarket.filter((m) => m.supplierId === user?.id));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.role]);

  const handlePropose = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmitting(true);
    try {
      const res = await exchangeService.proposeDirectExchange({
        offeredMaterialId: Number(form.offeredMaterialId),
        offeredQty: Number(form.offeredQty),
        requestedMaterialId: Number(form.requestedMaterialId),
        requestedQty: Number(form.requestedQty),
        monetaryDifference: form.monetaryDifference !== '' ? Number(form.monetaryDifference) : null,
        currency: form.currency || 'INR',
        terms: form.terms,
        collectionArrangement: form.collectionArrangement || null,
        message: form.message || null,
      });
      setFeedback(t('directExchangesPage.proposedSuccess'));
      setShowPropose(false);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const runAction = async (id, payload, label) => {
    if (actingId) return;
    setError('');
    setFeedback('');
    setActingId(id);
    try {
      await exchangeService.actOnDirectExchange(id, payload);
      setFeedback(label || t('directExchangesPage.actionSuccess'));
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActingId(null);
    }
  };

  return (
    <DashboardLayout
      title={t('directExchangesPage.title')}
      subtitle={t('directExchangesPage.subtitle')}
      actions={
        user?.role !== 'NETWORK_VERIFIER' && (
          <Button variant="dark" size="sm" onClick={() => setShowPropose((s) => !s)}>
            <PlusCircle size={14} /> {showPropose ? t('common.close') : t('directExchangesPage.proposeNew')}
          </Button>
        )
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</div>
      )}
      {feedback && (
        <div className="mb-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      {showPropose && (
        <form onSubmit={handlePropose} className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 mb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#171B19] dark:text-[#F2F4EF]">{t('directExchangesPage.modalTitle')}</h2>
            {myListings.length === 0 && user?.role === 'BUYER' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => switchWorkspace('SUPPLIER')}
              >
                {t('directExchangesPage.switchToSupplierHint')}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{t('directExchangesPage.myOfferedSelect')}</label>
              <select
                required
                value={form.offeredMaterialId}
                onChange={(e) => setForm({ ...form, offeredMaterialId: e.target.value })}
                className={inputClass}
              >
                <option value="">{t('directExchangesPage.myOfferedSelect')}</option>
                {myListings.map((m) => (
                  <option key={m.id} value={m.id}>
                    #{m.id} · {m.title} ({m.availableQuantity} {m.unit})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('directExchangesPage.myOfferedQty')}</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.offeredQty}
                onChange={(e) => setForm({ ...form, offeredQty: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">{t('directExchangesPage.targetRequestedSelect')}</label>
              <select
                required
                value={form.requestedMaterialId}
                onChange={(e) => setForm({ ...form, requestedMaterialId: e.target.value })}
                className={inputClass}
              >
                <option value="">{t('directExchangesPage.targetRequestedSelect')}</option>
                {marketListings.map((m) => (
                  <option key={m.id} value={m.id}>
                    #{m.id} · {m.title} ({m.supplierOrganization} · {m.availableQuantity} {m.unit})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('directExchangesPage.targetRequestedQty')}</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.requestedQty}
                onChange={(e) => setForm({ ...form, requestedQty: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">{t('directExchangesPage.monetaryDiffInput')}</label>
              <input
                type="number"
                step="0.01"
                placeholder="0"
                value={form.monetaryDifference}
                onChange={(e) => setForm({ ...form, monetaryDifference: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('directExchangesPage.collectionInput')}</label>
              <input
                value={form.collectionArrangement}
                onChange={(e) => setForm({ ...form, collectionArrangement: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">{t('directExchangesPage.termsInput')} *</label>
            <textarea
              required
              rows={2}
              value={form.terms}
              onChange={(e) => setForm({ ...form, terms: e.target.value })}
              className={inputClass}
            />
          </div>

          <Button type="submit" variant="dark" disabled={submitting}>
            <Repeat2 size={15} /> {submitting ? t('common.saving') : t('directExchangesPage.sendProposal')}
          </Button>
        </form>
      )}

      {loading ? (
        <TableSkeleton rows={4} />
      ) : exchanges.length === 0 ? (
        <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-12 text-center text-sm text-[#737B76] dark:text-[#A8B2AA]">
          {t('directExchangesPage.noExchanges')}
        </div>
      ) : (
        <div className="space-y-4">
          {exchanges.map((de) => {
            const isMyTurn = de.waitingOnUserId === user?.id;
            const inNegotiation = de.status === 'PROPOSED' || de.status === 'NEGOTIATING';
            const isInitiator = de.initiatorId === user?.id;
            const alreadyConfirmed = isInitiator ? de.initiatorConfirmed : de.receiverConfirmed;

            return (
              <div key={de.id} className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="font-mono-spec text-[11px] text-[#737B76] dark:text-[#A8B2AA]">
                      DIRECT SWAP #{de.id} · {de.initiatorOrganization} ↔ {de.receiverOrganization}
                    </span>
                    <h3 className="font-display text-lg font-bold text-[#171B19] dark:text-[#F2F4EF] mt-0.5">
                      {de.offeredQty} {de.offeredUnit} {de.offeredMaterialTitle} ⇄ {de.requestedQty} {de.requestedUnit}{' '}
                      {de.requestedMaterialTitle}
                    </h3>
                  </div>
                  <StatusBadge status={de.status} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl bg-[#F5F2EC] dark:bg-[#151D1A] border border-[#E2E3DC] dark:border-[#2D3932] p-4 text-xs">
                  <div>
                    <span className="text-[#737B76] dark:text-[#A8B2AA] block">Monetary Balance</span>
                    <strong className="text-[#171B19] dark:text-[#F2F4EF]">
                      {de.monetaryDifference != null && Number(de.monetaryDifference) !== 0
                        ? `${de.currency || 'INR'} ${de.monetaryDifference}`
                        : 'Zero / Pure Swap'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#737B76] dark:text-[#A8B2AA] block">Arrangement</span>
                    <strong className="text-[#171B19] dark:text-[#F2F4EF]">{de.collectionArrangement || 'Pending'}</strong>
                  </div>
                  <div>
                    <span className="text-[#737B76] dark:text-[#A8B2AA] block">Pickup Slot</span>
                    <strong className="text-[#171B19] dark:text-[#F2F4EF]">{formatDateTime(de.pickupSlot)}</strong>
                  </div>
                  <div>
                    <span className="text-[#737B76] dark:text-[#A8B2AA] block">Dual Confirmation</span>
                    <strong className="text-[#234E4B]">
                      Init: {de.initiatorConfirmed ? 'Yes' : 'No'} · Recv: {de.receiverConfirmed ? 'Yes' : 'No'}
                    </strong>
                  </div>
                </div>

                <div className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
                  <strong className="text-[#171B19] dark:text-[#F2F4EF]">Terms:</strong> {de.terms}
                </div>

                {/* Action Controls */}
                <div className="flex flex-wrap gap-2">
                  {inNegotiation && isMyTurn && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={actingId === de.id}
                        onClick={() => runAction(de.id, { action: 'ACCEPT', message: 'Agreed & reserved both lots.' })}
                      >
                        <Check size={14} /> {t('directExchangesPage.acceptSwap')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={actingId === de.id}
                        onClick={() => {
                          setCounterTarget(de);
                          setCounterForm({
                            offeredQty: de.offeredQty,
                            requestedQty: de.requestedQty,
                            monetaryDifference: de.monetaryDifference ?? '',
                            terms: de.terms,
                            message: '',
                          });
                        }}
                      >
                        {t('directExchangesPage.counterSwap')}
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={actingId === de.id}
                        onClick={() => runAction(de.id, { action: 'REJECT', message: 'Swap declined.' })}
                      >
                        <X size={14} /> {t('directExchangesPage.rejectSwap')}
                      </Button>
                    </>
                  )}

                  {['ACCEPTED', 'RESERVED', 'SCHEDULED'].includes(de.status) && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={actingId === de.id}
                      onClick={() => {
                        setSchedTarget(de);
                        setSchedForm({
                          pickupSlot: de.pickupSlot ? de.pickupSlot.slice(0, 16) : '',
                          collectionArrangement: de.collectionArrangement || '',
                          message: '',
                        });
                      }}
                    >
                      <CalendarClock size={14} /> {t('directExchangesPage.scheduleSwap')}
                    </Button>
                  )}

                  {de.status === 'SCHEDULED' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={actingId === de.id}
                      onClick={() => runAction(de.id, { action: 'IN_PROGRESS', message: 'Materials dispatched for swap.' })}
                    >
                      <Truck size={14} /> {t('statuses.IN_PROGRESS')}
                    </Button>
                  )}

                  {['SCHEDULED', 'IN_PROGRESS', 'HANDOVER_PENDING'].includes(de.status) && !alreadyConfirmed && (
                    <Button
                      variant="dark"
                      size="sm"
                      disabled={actingId === de.id}
                      onClick={() =>
                        runAction(de.id, { action: 'CONFIRM_HANDOVER', message: 'Physical material swap confirmed.' })
                      }
                    >
                      <CheckCircle2 size={14} /> {t('directExchangesPage.confirmHandover')}
                    </Button>
                  )}

                  {!['COMPLETED', 'REJECTED', 'CANCELLED', 'VERIFIED'].includes(de.status) && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={actingId === de.id}
                        onClick={() => runAction(de.id, { action: 'CANCEL', message: 'Cancelled by organization.' })}
                      >
                        {t('common.cancel')}
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={actingId === de.id}
                        onClick={() => runAction(de.id, { action: 'DISPUTE', message: 'Quantity or condition discrepancy.' })}
                      >
                        <AlertTriangle size={14} /> {t('directExchangesPage.disputeSwap')}
                      </Button>
                    </>
                  )}
                </div>

                {/* Negotiation History */}
                {de.negotiations?.length > 0 && (
                  <div className="pt-3 border-t border-[#E2E3DC] dark:border-[#2D3932] space-y-2">
                    <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#737B76] dark:text-[#A8B2AA]">
                      {t('directExchangesPage.historyLabel')} ({de.negotiations.length})
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {de.negotiations.map((n) => (
                        <div key={n.id} className="rounded-lg bg-[#F5F2EC] dark:bg-[#151D1A] border border-[#E2E3DC] dark:border-[#2D3932] px-3 py-2 text-xs">
                          <div className="flex justify-between font-semibold text-[#171B19] dark:text-[#F2F4EF]">
                            <span>{n.senderName} ({n.actionType})</span>
                            <span className="text-[#737B76] dark:text-[#A8B2AA] font-mono-spec text-[10px]">
                              {n.offeredQty} ⇄ {n.requestedQty}
                            </span>
                          </div>
                          {n.message && <p className="text-[#737B76] dark:text-[#A8B2AA] mt-0.5">{n.message}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Counter Modal */}
      {counterTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await runAction(counterTarget.id, {
                action: 'COUNTER',
                offeredQty: Number(counterForm.offeredQty),
                requestedQty: Number(counterForm.requestedQty),
                monetaryDifference: counterForm.monetaryDifference !== '' ? Number(counterForm.monetaryDifference) : null,
                terms: counterForm.terms,
                message: counterForm.message,
              });
              setCounterTarget(null);
            }}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1B2520] p-6 space-y-4 border border-[#E2E3DC] dark:border-[#2D3932]"
          >
            <h3 className="font-display text-lg font-bold">Counter Direct Swap #{counterTarget.id}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">{t('directExchangesPage.myOfferedQty')}</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={counterForm.offeredQty}
                  onChange={(e) => setCounterForm({ ...counterForm, offeredQty: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t('directExchangesPage.targetRequestedQty')}</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={counterForm.requestedQty}
                  onChange={(e) => setCounterForm({ ...counterForm, requestedQty: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('directExchangesPage.termsLabel')}</label>
              <textarea
                rows={2}
                value={counterForm.terms}
                onChange={(e) => setCounterForm({ ...counterForm, terms: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('common.notes')}</label>
              <input
                value={counterForm.message}
                onChange={(e) => setCounterForm({ ...counterForm, message: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setCounterTarget(null)}>{t('common.cancel')}</Button>
              <Button type="submit" variant="dark" size="sm">{t('requestsPage.submitCounter')}</Button>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Modal */}
      {schedTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await runAction(schedTarget.id, {
                action: 'SCHEDULE',
                pickupSlot: schedForm.pickupSlot,
                collectionArrangement: schedForm.collectionArrangement,
                message: schedForm.message,
              });
              setSchedTarget(null);
            }}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1B2520] p-6 space-y-4 border border-[#E2E3DC] dark:border-[#2D3932]"
          >
            <h3 className="font-display text-lg font-bold">{t('directExchangesPage.scheduleSwap')} #{schedTarget.id}</h3>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('exchangesPage.pickupDateTime')}</label>
              <input
                type="datetime-local"
                required
                value={schedForm.pickupSlot}
                onChange={(e) => setSchedForm({ ...schedForm, pickupSlot: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('directExchangesPage.collectionPlan')}</label>
              <input
                value={schedForm.collectionArrangement}
                onChange={(e) => setSchedForm({ ...schedForm, collectionArrangement: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setSchedTarget(null)}>{t('common.cancel')}</Button>
              <Button type="submit" variant="dark" size="sm">{t('exchangesPage.scheduleSubmit')}</Button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
