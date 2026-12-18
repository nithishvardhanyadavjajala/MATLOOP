import React, { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, AlertTriangle, ShieldCheck, Upload, X } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { exchangeService } from '../services/exchangeService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/constants';

export default function ExchangeManagementPage() {
  const { user } = useAuth();
  const [exchanges, setExchanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [scheduleTarget, setScheduleTarget] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({ pickupSlot: '', collectionLocation: '', scheduleNotes: '' });

  const [handoverTarget, setHandoverTarget] = useState(null);
  const [handoverForm, setHandoverForm] = useState({ confirmedQty: '', proofUrl: '', notes: '' });
  const [proofUploading, setProofUploading] = useState(false);

  const [verifyTarget, setVerifyTarget] = useState(null);
  const [verifyForm, setVerifyForm] = useState({ decision: 'VERIFIED', verifiedQty: '', notes: '' });

  const [disputeTarget, setDisputeTarget] = useState(null);
  const [disputeForm, setDisputeForm] = useState({ reason: '', notes: '' });

  const loadExchanges = () => {
    setLoading(true);
    exchangeService
      .getExchanges()
      .then((data) => setExchanges(data || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadExchanges();
  }, []);

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await exchangeService.scheduleCollection(scheduleTarget.id, scheduleForm);
      setFeedback(`Collection scheduled for Exchange #${scheduleTarget.id}.`);
      setScheduleTarget(null);
      loadExchanges();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleProofUpload = async (exchangeId, file) => {
    if (!file) return;
    setProofUploading(true);
    try {
      const res = await exchangeService.uploadProof(exchangeId, file);
      setHandoverForm((prev) => ({ ...prev, proofUrl: res.proofUrl }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProofUploading(false);
    }
  };

  const handleHandoverSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await exchangeService.confirmHandover(handoverTarget.id, {
        confirmedQty: Number(handoverForm.confirmedQty),
        proofUrl: handoverForm.proofUrl || null,
        notes: handoverForm.notes || null,
      });
      setFeedback(
        res.status === 'DISPUTED'
          ? `Quantity mismatch detected on Exchange #${handoverTarget.id}. Escalated to Network Verifier as DISPUTED.`
          : `Handover confirmation recorded for Exchange #${handoverTarget.id} (Status: ${res.status}).`
      );
      setHandoverTarget(null);
      loadExchanges();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDisputeSubmit = async (e) => {
    e.preventDefault();
    if (!disputeTarget) return;
    setError('');
    try {
      await exchangeService.raiseDispute(disputeTarget.id, disputeForm);
      setFeedback(`Exchange #${disputeTarget.id} marked DISPUTED for verifier review.`);
      setDisputeTarget(null);
      loadExchanges();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await exchangeService.verifyExchange(verifyTarget.id, {
        decision: verifyForm.decision,
        verifiedQty: Number(verifyForm.verifiedQty),
        notes: verifyForm.notes,
      });
      setFeedback(`Exchange #${verifyTarget.id} verification recorded.`);
      setVerifyTarget(null);
      loadExchanges();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Exchange Management & Handover"
      subtitle="Schedule collection slots, confirm two-party handover, and verify completed exchanges"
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
          Loading exchanges...
        </div>
      ) : exchanges.length === 0 ? (
        <div className="rounded-xl border border-[#E2E4DE] bg-white p-12 text-center text-sm text-[#5B635E]">
          No reserved or completed exchanges yet. Accept a material request to create an exchange.
        </div>
      ) : (
        <div className="space-y-4">
          {exchanges.map((ex) => {
            const canSchedule =
              (user?.role === 'BUYER' || user?.role === 'SUPPLIER') &&
              (ex.status === 'RESERVED' || ex.status === 'SCHEDULED');
            const alreadyConfirmedByMe =
              (user?.id === ex.supplierId && ex.supplierConfirmed) ||
              (user?.id === ex.buyerId && ex.buyerConfirmed);
            const canConfirmHandover =
              (user?.role === 'BUYER' || user?.role === 'SUPPLIER') &&
              !alreadyConfirmedByMe &&
              ['RESERVED', 'SCHEDULED', 'SUPPLIER_HANDED_OVER', 'BUYER_COLLECTED'].includes(ex.status);
            const canVerify =
              user?.role === 'NETWORK_VERIFIER' && (ex.status === 'COMPLETED' || ex.status === 'DISPUTED');

            return (
              <div key={ex.id} className="rounded-2xl border border-[#E2E4DE] bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="font-mono-spec text-[11px] text-[#5B635E]">
                      EXCHANGE #{ex.id} · REQUEST #{ex.requestId}
                    </span>
                    <h3 className="font-display text-lg font-bold text-[#111413] mt-0.5">{ex.listingTitle}</h3>
                    <div className="text-xs text-[#5B635E] mt-0.5">
                      Supplier: <strong className="text-[#111413]">{ex.supplierOrganization}</strong> → Buyer:{' '}
                      <strong className="text-[#111413]">{ex.buyerOrganization}</strong>
                    </div>
                  </div>
                  <StatusBadge status={ex.status} />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 rounded-xl bg-[#F7F7F4] border border-[#E2E4DE] p-4 text-xs">
                  <div>
                    <span className="text-[#5B635E] block">Agreed Qty</span>
                    <strong className="font-mono-spec text-[#111413] mt-0.5 block">
                      {ex.agreedQty} {ex.unit}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#5B635E] block">Scheduled Pickup</span>
                    <strong className="text-[#111413] mt-0.5 block">{formatDateTime(ex.pickupSlot)}</strong>
                    <span className="text-[11px] text-[#5B635E]">{ex.collectionLocation || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[#5B635E] block">Supplier Handover</span>
                    <strong className="font-mono-spec text-[#111413] mt-0.5 block">
                      {ex.supplierConfirmed ? `${ex.supplierConfirmedQty} ${ex.unit}` : 'Pending'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#5B635E] block">Buyer Collection</span>
                    <strong className="font-mono-spec text-[#111413] mt-0.5 block">
                      {ex.buyerConfirmed ? `${ex.buyerConfirmedQty} ${ex.unit}` : 'Pending'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#5B635E] block">Verified Qty</span>
                    <strong className="font-mono-spec text-[#16A34A] mt-0.5 block">
                      {ex.verifiedQty != null ? `${ex.verifiedQty} ${ex.unit}` : 'Pending'}
                    </strong>
                  </div>
                </div>

                {ex.handoverProof?.discrepancyDetected && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 flex items-center gap-2">
                    <AlertTriangle size={15} className="shrink-0" />
                    <span>
                      Quantity discrepancy or dispute recorded. Supplier: {ex.handoverProof.supplierQty ?? '—'}, Buyer:{' '}
                      {ex.handoverProof.buyerQty ?? '—'}. Notes: {ex.handoverProof.notes || 'None'}
                    </span>
                  </div>
                )}

                {ex.handoverProof?.proofUrl && (
                  <div className="text-xs">
                    <strong>Handover Proof:</strong>{' '}
                    <a
                      href={ex.handoverProof.proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#16A34A] underline"
                    >
                      View Attached Receipt
                    </a>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {canSchedule && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setScheduleTarget(ex);
                        setScheduleForm({
                          pickupSlot: ex.pickupSlot ? ex.pickupSlot.slice(0, 16) : '',
                          collectionLocation: ex.collectionLocation || '',
                          scheduleNotes: ex.scheduleNotes || '',
                        });
                      }}
                    >
                      <CalendarClock size={14} /> {ex.pickupSlot ? 'Reschedule Pickup' : 'Schedule Collection'}
                    </Button>
                  )}

                  {canConfirmHandover && (
                    <Button
                      variant="dark"
                      size="sm"
                      onClick={() => {
                        setHandoverTarget(ex);
                        setHandoverForm({ confirmedQty: ex.agreedQty, proofUrl: '', notes: '' });
                      }}
                    >
                      <CheckCircle2 size={14} />
                      {user?.role === 'SUPPLIER' ? 'Confirm Handover' : 'Confirm Collection'}
                    </Button>
                  )}

                  {(user?.role === 'SUPPLIER' || user?.role === 'BUYER') &&
                    !['VERIFIED', 'CANCELLED', 'DISPUTED'].includes(ex.status) && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          setDisputeTarget(ex);
                          setDisputeForm({ reason: 'Damaged or mismatched material quantity', notes: '' });
                        }}
                      >
                        <AlertTriangle size={14} /> Report Dispute
                      </Button>
                    )}

                  {canVerify && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setVerifyTarget(ex);
                        setVerifyForm({
                          decision: ex.status === 'DISPUTED' ? 'DISPUTE_RESOLVED' : 'VERIFIED',
                          verifiedQty: ex.buyerConfirmedQty || ex.supplierConfirmedQty || ex.agreedQty,
                          notes: '',
                        });
                      }}
                    >
                      <ShieldCheck size={14} /> Verify / Resolve
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Modal */}
      {scheduleTarget && (
        <Modal title={`Schedule Collection — Exchange #${scheduleTarget.id}`} onClose={() => setScheduleTarget(null)}>
          <form onSubmit={handleScheduleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Pickup Date &amp; Time *</label>
              <input
                type="datetime-local"
                value={scheduleForm.pickupSlot}
                onChange={(e) => setScheduleForm({ ...scheduleForm, pickupSlot: e.target.value })}
                required
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Collection Location *</label>
              <input
                value={scheduleForm.collectionLocation}
                onChange={(e) => setScheduleForm({ ...scheduleForm, collectionLocation: e.target.value })}
                required
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Gate / Dock Instructions</label>
              <textarea
                rows={2}
                value={scheduleForm.scheduleNotes}
                onChange={(e) => setScheduleForm({ ...scheduleForm, scheduleNotes: e.target.value })}
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setScheduleTarget(null)}>Cancel</Button>
              <Button type="submit" variant="dark" size="sm">Save Schedule</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Handover Modal */}
      {handoverTarget && (
        <Modal title={`Confirm Handover — Exchange #${handoverTarget.id}`} onClose={() => setHandoverTarget(null)}>
          <form onSubmit={handleHandoverSubmit} className="space-y-3.5">
            <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2.5 text-xs text-sky-900">
              Agreed quantity: <strong>{handoverTarget.agreedQty} {handoverTarget.unit}</strong>. If supplier and buyer enter different quantities, the exchange escalates to DISPUTED for verifier audit.
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Actual Handed Over / Collected Qty ({handoverTarget.unit}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={handoverForm.confirmedQty}
                onChange={(e) => setHandoverForm({ ...handoverForm, confirmedQty: e.target.value })}
                required
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                <Upload size={13} /> Delivery Note / Photo Proof (optional)
              </label>
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => handleProofUpload(handoverTarget.id, e.target.files?.[0])}
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-xs"
              />
              {proofUploading && <span className="text-xs text-[#5B635E]">Uploading proof...</span>}
              {handoverForm.proofUrl && <span className="text-xs text-[#16A34A]">Uploaded: {handoverForm.proofUrl}</span>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Handover Notes</label>
              <textarea
                rows={2}
                value={handoverForm.notes}
                onChange={(e) => setHandoverForm({ ...handoverForm, notes: e.target.value })}
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setHandoverTarget(null)}>Cancel</Button>
              <Button type="submit" variant="dark" size="sm" disabled={proofUploading}>Confirm Quantity</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Dispute Modal */}
      {disputeTarget && (
        <Modal title={`Report Dispute — Exchange #${disputeTarget.id}`} onClose={() => setDisputeTarget(null)}>
          <form onSubmit={handleDisputeSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Dispute Reason *</label>
              <input
                required
                value={disputeForm.reason}
                onChange={(e) => setDisputeForm({ ...disputeForm, reason: e.target.value })}
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Details</label>
              <textarea
                rows={2}
                value={disputeForm.notes}
                onChange={(e) => setDisputeForm({ ...disputeForm, notes: e.target.value })}
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setDisputeTarget(null)}>Cancel</Button>
              <Button type="submit" variant="danger" size="sm">Submit Dispute</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Verifier Modal */}
      {verifyTarget && (
        <Modal title={`Verify Exchange #${verifyTarget.id}`} onClose={() => setVerifyTarget(null)}>
          <form onSubmit={handleVerifySubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Verification Decision *</label>
              <select
                value={verifyForm.decision}
                onChange={(e) => setVerifyForm({ ...verifyForm, decision: e.target.value })}
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm bg-white"
              >
                <option value="VERIFIED">Verify Completed Exchange</option>
                <option value="DISPUTE_RESOLVED">Resolve Dispute &amp; Verify</option>
                <option value="REJECTED">Reject Exchange &amp; Release Stock</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Verified Quantity ({verifyTarget.unit}) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={verifyForm.verifiedQty}
                onChange={(e) => setVerifyForm({ ...verifyForm, verifiedQty: e.target.value })}
                required
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Verification Notes *</label>
              <textarea
                rows={3}
                required
                value={verifyForm.notes}
                onChange={(e) => setVerifyForm({ ...verifyForm, notes: e.target.value })}
                placeholder="Document evidence checked (weighbridge ticket, signed manifest, etc.)"
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setVerifyTarget(null)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm">Record Verification</Button>
            </div>
          </form>
        </Modal>
      )}
    </DashboardLayout>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E2E4DE] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base font-bold">{title}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-[#F7F7F4] cursor-pointer">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
