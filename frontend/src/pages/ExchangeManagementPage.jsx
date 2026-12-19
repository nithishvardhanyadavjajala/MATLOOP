import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Upload,
  X,
  Truck,
  KeyRound,
  CreditCard,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import TrackingTimeline from '../components/TrackingTimeline';
import { TableSkeleton } from '../components/SkeletonLoader';
import { exchangeService } from '../services/exchangeService';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/constants';

export default function ExchangeManagementPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const inputClass =
    'w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm outline-none focus:border-[#234E4B] dark:focus:border-[#4D9185]';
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
  const [disputeForm, setDisputeForm] = useState({ reason: '', notes: '', photoUrl: '' });
  const [disputePhotoUploading, setDisputePhotoUploading] = useState(false);

  const [disputeRespondTarget, setDisputeRespondTarget] = useState(null);
  const [disputeRespondForm, setDisputeRespondForm] = useState({ action: 'REPLACE_EXCHANGE', responseMessage: '' });

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  // Delivery Tracking + OTP Modal State
  const [trackingTarget, setTrackingTarget] = useState(null);
  const [trackingData, setTrackingData] = useState(null);
  const [trackForm, setTrackForm] = useState({
    status: 'SHIPPED',
    fulfillmentMode: 'LOCAL_COLLECTION',
    carrierName: '',
    trackingReference: '',
    locationNote: '',
    notes: '',
  });
  const [otpInput, setOtpInput] = useState('');
  const [paymentConfig, setPaymentConfig] = useState({ stripeEnabled: false, webhookConfigured: false });
  const [paymentStatusMsg, setPaymentStatusMsg] = useState('');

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
    exchangeService
      .getPaymentConfig()
      .then((cfg) => setPaymentConfig(cfg || {}))
      .catch(() => {});
  }, [user?.role]);

  const allowedNextTrackingStatuses = (current, mode = 'LOCAL_COLLECTION') => {
    const opts = [];
    switch (current) {
      case 'ACCEPTED':
      case 'RESCHEDULED':
        opts.push('SHIPPED');
        if (mode === 'LOCAL_COLLECTION') {
          opts.push('OUT_FOR_DELIVERY', 'HANDOVER_PENDING');
        }
        break;
      case 'SHIPPED':
        opts.push('OUT_FOR_DELIVERY', 'HANDOVER_PENDING', 'DELIVERY_FAILED');
        break;
      case 'OUT_FOR_DELIVERY':
        opts.push('HANDOVER_PENDING', 'DELIVERY_FAILED');
        break;
      case 'HANDOVER_PENDING':
        opts.push('HANDOVER_SUCCESSFUL', 'DELIVERY_FAILED');
        break;
      case 'DELIVERY_FAILED':
        opts.push('OUT_FOR_DELIVERY', 'HANDOVER_PENDING');
        break;
      default:
        return [];
    }
    opts.push('RESCHEDULED', 'DISPUTED', 'CANCELLED');
    return opts;
  };

  const nextTrackingStatusFor = (current, mode = 'LOCAL_COLLECTION') => {
    const opts = allowedNextTrackingStatuses(current, mode);
    return opts[0] || '';
  };

  const openTrackingModal = async (ex) => {
    setError('');
    setOtpInput('');
    setTrackingTarget(ex);
    try {
      const summary = await exchangeService.getTracking(ex.id);
      setTrackingData(summary);
      setTrackForm((prev) => ({
        ...prev,
        status: nextTrackingStatusFor(summary.currentStatus, 'COURIER_SHIPPING'),
        fulfillmentMode: 'COURIER_SHIPPING',
        carrierName: summary.carrierName || '',
        trackingReference: summary.trackingReference || '',
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleOpenProof = async (proofUrl) => {
    try {
      const cleanPath = proofUrl.startsWith('/api') ? proofUrl.slice(4) : proofUrl;
      const res = await api.get(cleanPath, { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(res.data);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleInitiateTestPayment = async (exId) => {
    setError('');
    setPaymentStatusMsg('');
    try {
      const intent = await exchangeService.createPaymentIntent(exId);
      setPaymentStatusMsg(
        `Test-mode PaymentIntent ${intent.paymentIntentId} created (${intent.currency} ${intent.amount}). Webhook signature validation: ${
          paymentConfig.webhookConfigured ? 'Active' : 'Pending STRIPE_WEBHOOK_SECRET setup'
        }.`
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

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
    if (!disputeForm.photoUrl) {
      setError('Please upload a photo of the received product before submitting a dispute.');
      return;
    }
    setError('');
    try {
      await exchangeService.raiseDispute(disputeTarget.id, disputeForm);
      setFeedback(`Exchange #${disputeTarget.id} marked DISPUTED with product photo for Network Verifier review.`);
      setDisputeTarget(null);
      loadExchanges();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDisputeRespondSubmit = async (e) => {
    e.preventDefault();
    if (!disputeRespondTarget) return;
    setError('');
    try {
      await exchangeService.respondToDispute(disputeRespondTarget.id, disputeRespondForm);
      setFeedback(`Dispute response submitted for Exchange #${disputeRespondTarget.id}.`);
      setDisputeRespondTarget(null);
      loadExchanges();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setError('');
    setFeedback('');
    try {
      await exchangeService.cancelExchange(cancelTarget.id, cancelReason);
      setFeedback(t('exchangesPage.cancelSuccess'));
      setCancelTarget(null);
      setCancelReason('');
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
      title={t('exchangesPage.title')}
      subtitle={t('exchangesPage.subtitle')}
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</div>
      )}
      {feedback && (
        <div className="mb-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          {feedback}
        </div>
      )}
      {paymentStatusMsg && (
        <div className="mb-5 rounded-xl border border-[#234E4B]/25 bg-white dark:bg-[#1B2520] px-4 py-3 text-xs text-[#171B19] dark:text-[#F2F4EF]">
          {paymentStatusMsg}
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={4} />
      ) : exchanges.length === 0 ? (
        <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-12 text-center space-y-2">
          <p className="text-sm font-semibold">{t('exchangesPage.emptyTitle')}</p>
          <p className="text-xs text-[#737B76] dark:text-[#A8B2AA]">{t('exchangesPage.emptyDesc')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {exchanges.map((ex) => {
            const isSupplierActor = user?.id === ex.supplierId;
            const isBuyerActor = user?.id === ex.buyerId;
            const isParticipant = isSupplierActor || isBuyerActor;
            const isDeliveryTracked = ex.fulfillmentMode === 'COURIER_SHIPPING';
            const canSchedule =
              isParticipant &&
              (ex.status === 'RESERVED' || ex.status === 'SCHEDULED');
            const alreadyConfirmedByMe =
              (isSupplierActor && ex.supplierConfirmed) ||
              (isBuyerActor && ex.buyerConfirmed);
            const canConfirmHandover =
              isParticipant &&
              !alreadyConfirmedByMe &&
              ['RESERVED', 'SCHEDULED', 'SUPPLIER_HANDED_OVER', 'BUYER_COLLECTED'].includes(ex.status);
            const canCancelDelivery =
              isParticipant &&
              !['COMPLETED', 'VERIFIED', 'CANCELLED'].includes(ex.status);
            const buyerReceived =
              ex.buyerConfirmed ||
              ex.supplierConfirmed ||
              ['COMPLETED', 'SUPPLIER_HANDED_OVER', 'BUYER_COLLECTED'].includes(ex.status) ||
              ex.trackingStatus === 'HANDOVER_SUCCESSFUL';
            const canBuyerDispute =
              isBuyerActor &&
              buyerReceived &&
              !['VERIFIED', 'CANCELLED', 'DISPUTED'].includes(ex.status);
            const canVerify =
              user?.role === 'NETWORK_VERIFIER' && (ex.status === 'COMPLETED' || ex.status === 'DISPUTED');

            return (
              <div key={ex.id} className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="font-mono-spec text-[11px] text-[#737B76] dark:text-[#A8B2AA]">
                      EXCHANGE #{ex.id} · REQUEST #{ex.requestId}
                    </span>
                    <h3 className="font-display text-lg font-bold text-[#171B19] dark:text-[#F2F4EF] mt-0.5">{ex.listingTitle}</h3>
                    <div className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-0.5">
                      {t('requestsPage.supplierLabel')} <strong className="text-[#171B19] dark:text-[#F2F4EF]">{ex.supplierOrganization}</strong> → {t('requestsPage.buyerLabel')}{' '}
                      <strong className="text-[#171B19] dark:text-[#F2F4EF]">{ex.buyerOrganization}</strong>
                    </div>
                  </div>
                  <StatusBadge status={ex.status} />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 rounded-xl bg-[#F5F2EC] dark:bg-[#151D1A] border border-[#E2E3DC] dark:border-[#2D3932] p-4 text-xs">
                  <div>
                    <span className="text-[#737B76] dark:text-[#A8B2AA] block">Fulfillment &amp; Pricing</span>
                    <strong className="text-[#171B19] dark:text-[#F2F4EF] mt-0.5 block">
                      {isDeliveryTracked ? 'Carrier Shipping' : 'Buyer Pickup at Supplier'}
                    </strong>
                    <span className="text-[11px] font-mono-spec text-[#234E4B] dark:text-[#B5F36A]">
                      {ex.pricingMode === 'FREE'
                        ? 'Free Reusable'
                        : `${ex.currency || 'INR'} ${ex.quotedPrice ?? ex.unitPrice ?? 0} / ${ex.unit}`}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737B76] dark:text-[#A8B2AA] block">Order Quantity &amp; Specs</span>
                    <strong className="font-mono-spec text-[#171B19] dark:text-[#F2F4EF] mt-0.5 block">
                      {ex.agreedQty} {ex.unit}
                    </strong>
                    <span className="text-[11px] text-[#737B76] dark:text-[#A8B2AA]">
                      {ex.dimensions || 'Standard lot'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737B76] dark:text-[#A8B2AA] block">Schedule &amp; Location</span>
                    <strong className="text-[#171B19] dark:text-[#F2F4EF] mt-0.5 block">
                      {ex.pickupSlot ? formatDateTime(ex.pickupSlot) : (ex.preferredPickupDate || 'Awaiting Slot')}
                    </strong>
                    <span className="text-[11px] text-[#737B76] dark:text-[#A8B2AA]">{ex.collectionLocation || 'Supplier Dock'}</span>
                  </div>
                  <div>
                    <span className="text-[#737B76] dark:text-[#A8B2AA] block">Supplier Dispatch</span>
                    <strong className="font-mono-spec text-[#171B19] dark:text-[#F2F4EF] mt-0.5 block">
                      {ex.supplierConfirmed ? `Dispatched ${ex.supplierConfirmedQty} ${ex.unit}` : 'Awaiting Dispatch'}
                    </strong>
                    <span className="text-[11px] text-[#737B76] dark:text-[#A8B2AA]">
                      {ex.supplierConfirmedAt ? formatDateTime(ex.supplierConfirmedAt) : 'Supplier confirmation pending'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737B76] dark:text-[#A8B2AA] block">Buyer Receipt</span>
                    <strong className="font-mono-spec text-[#171B19] dark:text-[#F2F4EF] mt-0.5 block">
                      {ex.buyerConfirmed ? `Received ${ex.buyerConfirmedQty} ${ex.unit}` : 'Awaiting Receipt'}
                    </strong>
                    <span className="text-[11px] text-[#737B76] dark:text-[#A8B2AA]">
                      {ex.buyerConfirmedAt ? formatDateTime(ex.buyerConfirmedAt) : 'Buyer confirmation pending'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737B76] dark:text-[#A8B2AA] block">
                      {isDeliveryTracked ? 'Tracking & Verification' : 'Network Verification'}
                    </span>
                    {isDeliveryTracked ? (
                      <>
                        <strong className="font-mono-spec text-[#234E4B] dark:text-[#B5F36A] mt-0.5 block">
                          {t(`statuses.${ex.trackingStatus || 'ACCEPTED'}`, { defaultValue: ex.trackingStatus || 'ACCEPTED' })}
                        </strong>
                        <span className="text-[11px] text-[#737B76] dark:text-[#A8B2AA]">
                          {ex.otpVerified ? 'OTP Verified' : '10-min OTP Required'}
                          {ex.carrierName ? ` · ${ex.carrierName}` : ''}
                        </span>
                      </>
                    ) : (
                      <>
                        <strong className="font-mono-spec text-[#234E4B] dark:text-[#B5F36A] mt-0.5 block">
                          {ex.verifiedQty != null ? `Verified ${ex.verifiedQty} ${ex.unit}` : 'Awaiting Verifier'}
                        </strong>
                        <span className="text-[11px] text-[#737B76] dark:text-[#A8B2AA]">
                          {ex.completedAt ? 'Handover Complete' : 'In Progress'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {(ex.status === 'DISPUTED' || ex.disputePhotoUrl || ex.verifierIntimatedAt || ex.managementRefundIssued) && (
                  <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-4 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-red-800 dark:text-red-300 flex items-center gap-1.5">
                        <AlertTriangle size={14} /> Dispute &amp; Verifier Resolution Details
                      </strong>
                      {ex.disputeEscalationLevel > 0 && (
                        <span className="rounded-full bg-red-700 text-white px-2.5 py-0.5 text-[10px] font-mono-spec font-semibold">
                          {ex.disputeEscalationLevel === 1
                            ? '24h Warning Issued'
                            : ex.disputeEscalationLevel === 2
                            ? '48h 1-Month Ban Active'
                            : '7d Permanent Blacklist + Management Refund'}
                        </span>
                      )}
                    </div>
                    {ex.disputeReason && (
                      <div className="text-[#171B19] dark:text-[#F2F4EF]">
                        <strong>Buyer Reason:</strong> {ex.disputeReason}
                        {ex.disputeNotes ? ` — ${ex.disputeNotes}` : ''}
                      </div>
                    )}
                    {ex.disputePhotoUrl && (
                      <div>
                        <span className="text-[#737B76] dark:text-[#A8B2AA] block mb-1">Uploaded Product Photo:</span>
                        <img
                          src={ex.disputePhotoUrl}
                          alt="Disputed product"
                          className="h-28 w-40 object-cover rounded-lg border border-[#E2E3DC] dark:border-[#2D3932]"
                        />
                      </div>
                    )}
                    {ex.verifierIntimationMessage && (
                      <div className="rounded-lg bg-white/80 dark:bg-[#151D1A] border border-amber-200 dark:border-amber-800 p-2.5 text-amber-900 dark:text-amber-200">
                        <strong>Verifier Notice ({ex.verifierRequestedResolution || 'EXCHANGE_OR_REFUND'}):</strong>{' '}
                        {ex.verifierIntimationMessage}
                      </div>
                    )}
                    {ex.supplierDisputeResponse && (
                      <div className="rounded-lg bg-white/80 dark:bg-[#151D1A] border border-emerald-200 dark:border-emerald-800 p-2.5 text-emerald-900 dark:text-emerald-200">
                        <strong>Supplier Response ({ex.supplierDisputeAction}):</strong> {ex.supplierDisputeResponse}
                      </div>
                    )}
                    {ex.managementRefundIssued && (
                      <div className="rounded-lg bg-emerald-900 text-white p-2.5 font-semibold">
                        Management Refund Issued: {ex.currency || 'INR'} {ex.managementRefundAmount ?? 0}
                      </div>
                    )}
                  </div>
                )}

                {ex.handoverProof?.discrepancyDetected && !ex.disputePhotoUrl && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 flex items-center gap-2">
                    <AlertTriangle size={15} className="shrink-0" />
                    <span>
                      Quantity discrepancy or dispute recorded. Supplier: {ex.handoverProof.supplierQty ?? '—'}, Buyer:{' '}
                      {ex.handoverProof.buyerQty ?? '—'}. Notes: {ex.handoverProof.notes || 'None'}
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {isDeliveryTracked && (
                    <Button variant="outline" size="sm" onClick={() => openTrackingModal(ex)}>
                      <Truck size={14} /> {isSupplierActor ? t('exchangesPage.trackingBtn') : 'View Tracking & OTP'}
                    </Button>
                  )}
                  {user?.role === 'BUYER' && paymentConfig?.stripeEnabled && !['CANCELLED', 'VERIFIED'].includes(ex.status) && (
                    <Button variant="outline" size="sm" onClick={() => handleInitiateTestPayment(ex.id)}>
                      <CreditCard size={14} /> {t('exchangesPage.payBtn')}
                    </Button>
                  )}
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
                      <CalendarClock size={14} /> {t('exchangesPage.scheduleBtn')}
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
                      {isSupplierActor ? t('exchangesPage.supplierHandoverBtn') : t('exchangesPage.buyerConfirmBtn')}
                    </Button>
                  )}

                  {canCancelDelivery && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCancelTarget(ex);
                        setCancelReason('');
                      }}
                    >
                      <X size={14} /> {t('exchangesPage.cancelBtn')}
                    </Button>
                  )}

                  {canBuyerDispute && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          setDisputeTarget(ex);
                          setDisputeForm({ reason: 'Product quality or quantity feedback', notes: '', photoUrl: '' });
                        }}
                      >
                        <AlertTriangle size={14} /> {t('exchangesPage.disputeBtn')}
                      </Button>
                    )}

                  {isSupplierActor && ex.status === 'DISPUTED' && (
                    <Button
                      variant="dark"
                      size="sm"
                      onClick={() => {
                        setDisputeRespondTarget(ex);
                        setDisputeRespondForm({
                          action: ex.supplierDisputeAction || 'REPLACE_EXCHANGE',
                          responseMessage: ex.supplierDisputeResponse || '',
                        });
                      }}
                    >
                      <ShieldCheck size={14} /> Respond to Dispute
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
                      <ShieldCheck size={14} /> {t('verifier.verifyExchange')}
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
        <Modal title={`${t('exchangesPage.scheduleModalTitle')} — #${scheduleTarget.id}`} onClose={() => setScheduleTarget(null)}>
          <form onSubmit={handleScheduleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">{t('exchangesPage.pickupDateTime')}</label>
              <input
                type="datetime-local"
                value={scheduleForm.pickupSlot}
                onChange={(e) => setScheduleForm({ ...scheduleForm, pickupSlot: e.target.value })}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('exchangesPage.pickupLocation')}</label>
              <input
                value={scheduleForm.collectionLocation}
                onChange={(e) => setScheduleForm({ ...scheduleForm, collectionLocation: e.target.value })}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('common.notes')}</label>
              <textarea
                rows={2}
                value={scheduleForm.scheduleNotes}
                onChange={(e) => setScheduleForm({ ...scheduleForm, scheduleNotes: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setScheduleTarget(null)}>{t('common.cancel')}</Button>
              <Button type="submit" variant="dark" size="sm">{t('exchangesPage.scheduleSubmit')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Handover Modal */}
      {handoverTarget && (
        <Modal title={`${t('exchangesPage.handoverModalTitle')} — #${handoverTarget.id}`} onClose={() => setHandoverTarget(null)}>
          <form onSubmit={handleHandoverSubmit} className="space-y-3.5">
            <div className="rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 px-3 py-2.5 text-xs text-sky-900 dark:text-sky-200">
              {t('exchangesPage.reservedQty')} <strong>{handoverTarget.agreedQty} {handoverTarget.unit}</strong>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                {t('exchangesPage.actualQty')} ({handoverTarget.unit})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={handoverForm.confirmedQty}
                onChange={(e) => setHandoverForm({ ...handoverForm, confirmedQty: e.target.value })}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                <Upload size={13} /> {t('exchangesPage.proofUpload')}
              </label>
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => handleProofUpload(handoverTarget.id, e.target.files?.[0])}
                className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-xs"
              />
              {proofUploading && <span className="text-xs text-[#737B76] dark:text-[#A8B2AA]">{t('common.loading')}</span>}
              {handoverForm.proofUrl && <span className="text-xs text-[#234E4B] dark:text-[#B5F36A]">{handoverForm.proofUrl}</span>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('exchangesPage.notesOptional')}</label>
              <textarea
                rows={2}
                value={handoverForm.notes}
                onChange={(e) => setHandoverForm({ ...handoverForm, notes: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setHandoverTarget(null)}>{t('common.cancel')}</Button>
              <Button type="submit" variant="dark" size="sm" disabled={proofUploading}>{t('common.submit')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Dispute Modal (Buyer uploads photo + reason) */}
      {disputeTarget && (
        <Modal title={`${t('exchangesPage.disputeModalTitle')} — #${disputeTarget.id}`} onClose={() => setDisputeTarget(null)}>
          <form onSubmit={handleDisputeSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">{t('exchangesPage.disputeReason')} *</label>
              <input
                required
                value={disputeForm.reason}
                onChange={(e) => setDisputeForm({ ...disputeForm, reason: e.target.value })}
                placeholder="Describe damaged, wrong, or missing material"
                className={inputClass}
              />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                <Upload size={13} /> Upload Photo of Received Product *
              </label>
              <input
                type="file"
                accept="image/*"
                required={!disputeForm.photoUrl}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setDisputePhotoUploading(true);
                  setError('');
                  try {
                    const res = await exchangeService.uploadProof(disputeTarget.id, file);
                    setDisputeForm((prev) => ({ ...prev, photoUrl: res.proofUrl }));
                  } catch (err) {
                    setError(getErrorMessage(err));
                  } finally {
                    setDisputePhotoUploading(false);
                  }
                }}
                className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-xs"
              />
              {disputePhotoUploading && <span className="text-xs text-[#737B76]">Uploading product photo...</span>}
              {disputeForm.photoUrl && (
                <img src={disputeForm.photoUrl} alt="Uploaded dispute" className="mt-2 h-24 w-36 object-cover rounded-lg border border-[#E2E3DC]" />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('common.notes')}</label>
              <textarea
                rows={2}
                value={disputeForm.notes}
                onChange={(e) => setDisputeForm({ ...disputeForm, notes: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setDisputeTarget(null)}>{t('common.cancel')}</Button>
              <Button type="submit" variant="danger" size="sm" disabled={disputePhotoUploading}>
                {t('exchangesPage.disputeBtn')}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Supplier Dispute Response Panel */}
      {disputeRespondTarget && (
        <Modal title={`Supplier Dispute Response — Exchange #${disputeRespondTarget.id}`} onClose={() => setDisputeRespondTarget(null)}>
          <form onSubmit={handleDisputeRespondSubmit} className="space-y-3.5">
            {disputeRespondTarget.verifierIntimationMessage && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
                <strong>Verifier Intimation:</strong> {disputeRespondTarget.verifierIntimationMessage}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1">Resolution Action *</label>
              <select
                value={disputeRespondForm.action}
                onChange={(e) => setDisputeRespondForm({ ...disputeRespondForm, action: e.target.value })}
                className={inputClass}
              >
                <option value="REPLACE_EXCHANGE">Offer Replacement Exchange</option>
                <option value="ISSUE_REFUND">Approve Refund</option>
                <option value="CONTEST">Contest / Provide Evidence</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Response Message to Verifier &amp; Buyer *</label>
              <textarea
                rows={3}
                required
                value={disputeRespondForm.responseMessage}
                onChange={(e) => setDisputeRespondForm({ ...disputeRespondForm, responseMessage: e.target.value })}
                placeholder="Explain replacement schedule, refund confirmation, or evidence..."
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setDisputeRespondTarget(null)}>{t('common.cancel')}</Button>
              <Button type="submit" variant="dark" size="sm">Submit Dispute Response</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Cancel Delivery Modal */}
      {cancelTarget && (
        <Modal title={`${t('exchangesPage.cancelModalTitle')} — #${cancelTarget.id}`} onClose={() => setCancelTarget(null)}>
          <form onSubmit={handleCancelSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">{t('exchangesPage.cancelReason')}</label>
              <textarea
                rows={3}
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g., Secured a better circular reuse option or logistics changed"
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setCancelTarget(null)}>{t('common.cancel')}</Button>
              <Button type="submit" variant="danger" size="sm">{t('exchangesPage.cancelSubmit')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Verifier Modal */}
      {verifyTarget && (
        <Modal title={`${t('verifier.verifyExchange')} #${verifyTarget.id}`} onClose={() => setVerifyTarget(null)}>
          <form onSubmit={handleVerifySubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">{t('common.actions')} *</label>
              <select
                value={verifyForm.decision}
                onChange={(e) => setVerifyForm({ ...verifyForm, decision: e.target.value })}
                className={inputClass}
              >
                <option value="VERIFIED">{t('verifier.verifyExchange')}</option>
                <option value="DISPUTE_RESOLVED">{t('verifier.resolveDispute')}</option>
                <option value="REJECTED">{t('verifier.rejectExchange')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('reports.verifiedQty')} ({verifyTarget.unit}) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={verifyForm.verifiedQty}
                onChange={(e) => setVerifyForm({ ...verifyForm, verifiedQty: e.target.value })}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('common.notes')} *</label>
              <textarea
                rows={3}
                required
                value={verifyForm.notes}
                onChange={(e) => setVerifyForm({ ...verifyForm, notes: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setVerifyTarget(null)}>{t('common.cancel')}</Button>
              <Button type="submit" variant="primary" size="sm">{t('common.submit')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delivery Tracking & 6-Digit Handover OTP Modal */}
      {trackingTarget && (
        <Modal
          wide
          title={`Delivery Tracking & Handover OTP — Exchange #${trackingTarget.id}`}
          onClose={() => {
            setTrackingTarget(null);
            setTrackingData(null);
          }}
        >
          <div className="space-y-4 max-h-[78vh] overflow-y-auto pr-1 text-xs">
            <TrackingTimeline exchange={trackingTarget} trackingData={trackingData} />

            <div className="rounded-xl bg-[#F5F2EC] dark:bg-[#151D1A] border border-[#E2E3DC] dark:border-[#2D3932] p-3.5 flex items-center justify-between">
              <span className="text-[#737B76] dark:text-[#A8B2AA]">6-Digit Handover OTP Status</span>
              <strong className="text-[#171B19] dark:text-[#F2F4EF]">
                {trackingData?.otpStatus?.otpVerified
                  ? 'Verified during handover'
                  : trackingData?.otpStatus?.active
                  ? `Active (${trackingData.otpStatus.attemptCount}/${trackingData.otpStatus.maxAttempts} tries)`
                  : 'Not active'}
              </strong>
            </div>

            {user?.id === trackingTarget.supplierId && (
              <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-3.5 space-y-3">
                <div className="font-semibold text-[#171B19] dark:text-[#F2F4EF] flex items-center gap-1.5">
                  <KeyRound size={14} className="text-[#234E4B] dark:text-[#B5F36A]" /> Handover Security OTP
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      setError('');
                      try {
                        const res = await exchangeService.generateDeliveryOtp(trackingTarget.id);
                        setFeedback(`6-digit OTP sent to buyer (${res.sentToEmail}) via Email and In-App Notification.`);
                        openTrackingModal(trackingTarget);
                      } catch (err) {
                        setError(getErrorMessage(err));
                      }
                    }}
                  >
                    Email 6-Digit OTP to Buyer
                  </Button>
                </div>
                {!trackingData?.otpStatus?.otpVerified && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setError('');
                      try {
                        await exchangeService.verifyDeliveryOtp(trackingTarget.id, otpInput);
                        setFeedback(`Delivery OTP validated for Exchange #${trackingTarget.id}.`);
                        setOtpInput('');
                        openTrackingModal(trackingTarget);
                        loadExchanges();
                      } catch (err) {
                        setError(getErrorMessage(err));
                      }
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      maxLength={6}
                      pattern="[0-9]{6}"
                      required
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="Enter buyer's 6-digit OTP"
                      className="flex-1 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-1.5 text-sm font-mono-spec"
                    />
                    <Button type="submit" variant="dark" size="sm">Verify OTP</Button>
                  </form>
                )}
              </div>
            )}

            {user?.id === trackingTarget.buyerId && (
              <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] p-3.5 text-xs text-[#737B76] dark:text-[#A8B2AA]">
                <strong className="text-[#171B19] dark:text-[#F2F4EF] block mb-1">Buyer Handover Verification Code</strong>
                The supplier will send a 6-digit verification code to your Email and In-App Notifications (valid for 10 minutes). Tell that code to the supplier at physical handover to confirm delivery.
              </div>
            )}

            {user?.id === trackingTarget.supplierId &&
              !['VERIFIED', 'CANCELLED', 'COMPLETED'].includes(trackingTarget.status) &&
              !['CANCELLED', 'DISPUTED'].includes(trackingData?.currentStatus) && (
                <div className="space-y-3">
                  {trackingData?.currentStatus && trackingData.currentStatus !== 'ACCEPTED' && (
                    <div className="rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-950/30 p-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-amber-900 dark:text-amber-200">
                        Advanced tracking stage by mistake? Roll back one step to the previous stage.
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          setError('');
                          try {
                            await exchangeService.rollbackTracking(trackingTarget.id, 'Supplier corrected tracking stage');
                            setFeedback(`Tracking rolled back to previous stage for Exchange #${trackingTarget.id}.`);
                            openTrackingModal(trackingTarget);
                            loadExchanges();
                          } catch (err) {
                            setError(getErrorMessage(err));
                          }
                        }}
                      >
                        Roll Back Previous Stage
                      </Button>
                    </div>
                  )}
                  {trackingData?.currentStatus !== 'HANDOVER_SUCCESSFUL' && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setError('');
                        try {
                          await exchangeService.updateTracking(trackingTarget.id, { ...trackForm, fulfillmentMode: 'COURIER_SHIPPING' });
                          setFeedback(`Tracking updated to ${trackForm.status}.`);
                          openTrackingModal(trackingTarget);
                          loadExchanges();
                        } catch (err) {
                          setError(getErrorMessage(err));
                        }
                      }}
                      className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-semibold text-[#171B19] dark:text-[#F2F4EF]">{t('exchangesPage.trackingModalTitle')}</div>
                        <span className="rounded-md bg-[#234E4B] px-2 py-0.5 text-[11px] font-mono-spec text-[#A8E63A]">
                          Carrier Shipping
                        </span>
                      </div>
                      <select
                        value={trackForm.status}
                        onChange={(e) => setTrackForm({ ...trackForm, status: e.target.value })}
                        className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] px-2.5 py-1.5 bg-white dark:bg-[#151D1A]"
                      >
                        {allowedNextTrackingStatuses(trackingData?.currentStatus || 'ACCEPTED', 'COURIER_SHIPPING').map((st) => (
                          <option key={st} value={st}>
                            {t(`statuses.${st}`, { defaultValue: st })}
                          </option>
                        ))}
                      </select>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          placeholder="Carrier / Fleet (optional)"
                          value={trackForm.carrierName}
                          onChange={(e) => setTrackForm({ ...trackForm, carrierName: e.target.value })}
                          className="rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-2.5 py-1.5"
                        />
                        <input
                          placeholder="Tracking Ref (optional)"
                          value={trackForm.trackingReference}
                          onChange={(e) => setTrackForm({ ...trackForm, trackingReference: e.target.value })}
                          className="rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-2.5 py-1.5"
                        />
                      </div>
                      <input
                        placeholder="Notes (e.g. Dispatched from Peenya Dock)"
                        value={trackForm.notes}
                        onChange={(e) => setTrackForm({ ...trackForm, notes: e.target.value })}
                        className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-2.5 py-1.5"
                      />
                      <Button type="submit" variant="dark" size="sm" className="w-full">
                        Save Tracking Update
                      </Button>
                    </form>
                  )}
                </div>
              )}
          </div>
        </Modal>
      )}
    </DashboardLayout>
  );
}

function Modal({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className={`w-full ${
          wide ? 'max-w-2xl' : 'max-w-md'
        } rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] text-[#171B19] dark:text-[#F2F4EF] p-6 shadow-2xl`}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base font-bold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[#F5F2EC] dark:hover:bg-[#222F29] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
