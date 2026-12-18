import React, { useEffect, useState } from 'react';
import { Check, X, Repeat, History, ArrowRight } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { exchangeService } from '../services/exchangeService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, formatLabel } from '../utils/constants';

export default function RequestsNegotiationPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [counterForm, setCounterForm] = useState({ proposedQty: '', proposedPrice: '', proposedTerms: '', message: '' });
  const [showCounter, setShowCounter] = useState(false);
  const [loading, setLoading] = useState(true);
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
    if (!selected) return;
    setError('');
    setFeedback('');
    try {
      const res = await exchangeService.actOnRequest(selected.id, { action, ...extra });
      setShowCounter(false);
      setFeedback(
        action === 'ACCEPT'
          ? `Request #${selected.id} accepted! Stock reserved and Exchange #${res.exchangeId} created.`
          : `Request #${selected.id} updated (${action}).`
      );
      loadRequests(selected.id);
    } catch (err) {
      setError(getErrorMessage(err));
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
      title="Requests & Negotiation"
      subtitle="Review material requests, propose counter-offers, and lock agreed quantities"
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {feedback && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E2E4DE] bg-white p-12 text-center text-sm text-[#5B635E]">
          Loading exchange requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-[#E2E4DE] bg-white p-12 text-center space-y-4">
          <p className="text-sm text-[#5B635E]">No material requests found for your account.</p>
          <Button to="/marketplace" variant="dark">Browse Marketplace</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Request List */}
          <div className="lg:col-span-5 rounded-xl border border-[#E2E4DE] bg-white p-3 space-y-2">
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
                    ? 'border-[#111413] bg-[#F7F7F4]'
                    : 'border-[#ECEEE8] bg-white hover:bg-[#FAFAF8]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <strong className="text-sm text-[#111413]">{r.listingTitle}</strong>
                  <StatusBadge status={r.status} />
                </div>
                <div className="text-xs text-[#5B635E] mt-1">
                  {user?.role === 'SUPPLIER' ? `Buyer: ${r.buyerOrganization}` : `Supplier: ${r.supplierOrganization}`}
                </div>
                <div className="text-xs font-mono-spec font-semibold text-[#16A34A] mt-1.5">
                  {r.requestedQty} {r.listingUnit} (Available: {r.listingAvailableQty})
                </div>
              </button>
            ))}
          </div>

          {/* Negotiation Workspace */}
          {selected && (
            <div className="lg:col-span-7 rounded-xl border border-[#E2E4DE] bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-mono-spec text-[11px] text-[#5B635E]">REQUEST #{selected.id}</span>
                  <h2 className="font-display text-xl font-bold text-[#111413] mt-0.5">{selected.listingTitle}</h2>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#F7F7F4] border border-[#E2E4DE] p-4 text-xs">
                <div>
                  <span className="text-[#5B635E] block">Proposed Qty</span>
                  <strong className="font-mono-spec text-sm text-[#111413] mt-0.5 block">
                    {selected.requestedQty} {selected.listingUnit}
                  </strong>
                </div>
                <div>
                  <span className="text-[#5B635E] block">Remaining Stock</span>
                  <strong className="font-mono-spec text-sm text-[#111413] mt-0.5 block">
                    {selected.listingAvailableQty} {selected.listingUnit}
                  </strong>
                </div>
                <div>
                  <span className="text-[#5B635E] block">Handling Quote</span>
                  <strong className="font-mono-spec text-sm text-[#111413] mt-0.5 block">
                    {selected.quotedPrice != null ? `$${selected.quotedPrice}` : 'Free / Reuse'}
                  </strong>
                </div>
              </div>

              {selected.proposedTerms && (
                <div className="text-xs text-[#4A524D]">
                  <strong className="text-[#111413]">Latest Terms:</strong> {selected.proposedTerms}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {permissions.accept && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => performAction('ACCEPT', { message: 'Terms accepted and quantity reserved.' })}
                  >
                    <Check size={14} /> Accept &amp; Reserve Stock
                  </Button>
                )}
                {permissions.counter && (
                  <Button variant="outline" size="sm" onClick={openCounterForm}>
                    <Repeat size={14} /> Send Counter-Offer
                  </Button>
                )}
                {permissions.reject && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => performAction('REJECT', { message: 'Declined during negotiation.' })}
                  >
                    <X size={14} /> Reject
                  </Button>
                )}
                {permissions.cancel && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => performAction('CANCEL', { message: 'Cancelled by buyer.' })}
                  >
                    Cancel Request
                  </Button>
                )}
                {selected.exchangeId && (
                  <Button to="/exchanges" variant="dark" size="sm">
                    Manage Exchange #{selected.exchangeId} <ArrowRight size={14} />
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
                  className="rounded-xl border border-[#16A34A]/30 bg-lime-50/50 p-4 space-y-3"
                >
                  <h4 className="font-display text-sm font-bold">Propose Revised Quantity / Terms</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Revised Qty ({selected.listingUnit}) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={selected.listingAvailableQty}
                        value={counterForm.proposedQty}
                        onChange={(e) => setCounterForm({ ...counterForm, proposedQty: e.target.value })}
                        required
                        className="w-full rounded-lg border border-[#D4D7D1] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Revised Fee / Quote</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={counterForm.proposedPrice}
                        onChange={(e) => setCounterForm({ ...counterForm, proposedPrice: e.target.value })}
                        className="w-full rounded-lg border border-[#D4D7D1] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Revised Pickup Terms</label>
                    <input
                      value={counterForm.proposedTerms}
                      onChange={(e) => setCounterForm({ ...counterForm, proposedTerms: e.target.value })}
                      className="w-full rounded-lg border border-[#D4D7D1] bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Message *</label>
                    <input
                      required
                      value={counterForm.message}
                      onChange={(e) => setCounterForm({ ...counterForm, message: e.target.value })}
                      placeholder="Explain counter-offer..."
                      className="w-full rounded-lg border border-[#D4D7D1] bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setShowCounter(false)}>Cancel</Button>
                    <Button type="submit" variant="dark" size="sm">Submit Counter-Offer</Button>
                  </div>
                </form>
              )}

              <div>
                <h4 className="font-display text-sm font-bold flex items-center gap-2 mb-3">
                  <History size={15} className="text-[#16A34A]" /> Negotiation Audit History ({selected.negotiations?.length || 0})
                </h4>
                <div className="space-y-2.5">
                  {(selected.negotiations || []).map((n) => (
                    <div
                      key={n.id}
                      className="rounded-lg border border-[#ECEEE8] border-l-4 border-l-[#111413] bg-[#F7F7F4] p-3 text-xs"
                    >
                      <div className="flex flex-wrap justify-between gap-2">
                        <strong className="text-[#111413]">
                          {n.senderName} ({formatLabel(n.senderRole)}) — {formatLabel(n.actionType)}
                        </strong>
                        <span className="text-[#5B635E]">{formatDateTime(n.createdAt)}</span>
                      </div>
                      <p className="text-[#4A524D] mt-1">{n.message}</p>
                      {n.proposedQty && (
                        <div className="mt-1 font-mono-spec text-[11px] font-semibold text-[#16A34A]">
                          Qty: {n.proposedQty} {selected.listingUnit}
                          {n.proposedTerms ? ` · Terms: ${n.proposedTerms}` : ''}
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
