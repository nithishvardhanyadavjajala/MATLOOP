import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Layers,
  Ruler,
  Flag,
  Send,
  Building2,
  PackageCheck,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import PublicLayout from '../layouts/PublicLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { materialService } from '../services/materialService';
import { exchangeService } from '../services/exchangeService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FLAG_REASONS, formatLabel } from '../utils/constants';
import { getMaterialVisual } from '../assets/materialVisuals';

export default function MaterialDetailsPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { user, switchWorkspace } = useAuth();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [selectedImg, setSelectedImg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [reqForm, setReqForm] = useState({
    requestedQty: '',
    quotedPrice: '',
    fulfillmentMode: 'LOCAL_COLLECTION',
    proposedTerms: '',
    preferredPickupDate: '',
    message: '',
  });
  const [submittingReq, setSubmittingReq] = useState(false);

  const [showFlagModal, setShowFlagModal] = useState(false);
  const [flagForm, setFlagForm] = useState({ reason: 'PROHIBITED_HAZARDOUS', description: '' });

  const loadItem = () => {
    setLoading(true);
    materialService
      .getById(id)
      .then((res) => {
        setItem(res.data);
        setIsPreviewMode(Boolean(res.isPreviewMode));
        setReqForm((prev) => ({
          ...prev,
          requestedQty: prev.requestedQty || Math.min(10, Number(res.data.availableQuantity || 1)).toString(),
        }));
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadItem();
  }, [id]);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmittingReq(true);
    try {
      const payload = {
        requestedQty: Number(reqForm.requestedQty),
        quotedPrice: reqForm.quotedPrice ? Number(reqForm.quotedPrice) : null,
        fulfillmentMode: reqForm.fulfillmentMode || 'LOCAL_COLLECTION',
        proposedTerms: reqForm.proposedTerms || null,
        preferredPickupDate: reqForm.preferredPickupDate || null,
        message: reqForm.message || null,
      };
      const res = await exchangeService.createRequest(id, payload);
      setSuccess(`Request #${res.id} submitted to supplier! Track negotiation in Requests.`);
      setReqForm({ requestedQty: '', quotedPrice: '', fulfillmentMode: 'LOCAL_COLLECTION', proposedTerms: '', preferredPickupDate: '', message: '' });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleFlagSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await materialService.flagListing(id, flagForm);
      setShowFlagModal(false);
      setSuccess('Listing flagged and routed to Network Verifier moderation queue.');
      loadItem();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const normOrg = (v) => (v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const isOwnListing = Boolean(
    user &&
      item &&
      (user.id === item.supplierId ||
        (normOrg(user.organizationName) && normOrg(user.organizationName) === normOrg(item.supplierOrganization)))
  );

  const handleWithdrawListing = async () => {
    if (!item || !window.confirm(`Withdraw / delete listing "${item.title}" from the marketplace?`)) return;
    setError('');
    try {
      await materialService.archive(item.id);
      navigate('/listings/manage');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const mainVisual = item
    ? item.images && item.images.length > 0
      ? item.images[selectedImg]?.fileUrl
      : getMaterialVisual(item)
    : '';

  const content = loading ? (
    <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-12 text-center text-sm text-[#737B76] dark:text-[#A8B2AA]">
      Loading material specifications...
    </div>
  ) : !item ? (
    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
      {error || 'Material listing not found'}
    </div>
  ) : (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] px-3.5 py-2 text-xs font-semibold hover:border-[#234E4B]"
        >
          <ArrowLeft size={14} /> {t('materialDetails.backToCatalog')}
        </Link>
        {user && !isPreviewMode && !isOwnListing && (
          <Button variant="danger" size="sm" onClick={() => setShowFlagModal(true)}>
            <Flag size={14} /> {t('materialDetails.flagListing')}
          </Button>
        )}
      </div>

      {isPreviewMode && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Preview item displayed because the backend server is offline. Connect Spring Boot + MySQL to submit live requests.
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between gap-3">
          <span>{success}</span>
          {user?.role === 'BUYER' && (
            <Button variant="dark" size="sm" onClick={() => navigate('/requests')}>
              Go to Requests
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Visual & Specs */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] overflow-hidden">
            <div className="h-80 bg-[#121614]">
              <img src={mainVisual} alt={item.title} className="w-full h-full object-cover" />
            </div>
            {item.images && item.images.length > 1 && (
              <div className="flex gap-2.5 p-3 overflow-x-auto bg-[#F5F2EC] dark:bg-[#151D1A]">
                {item.images.map((img, idx) => (
                  <img
                    key={img.id}
                    src={img.fileUrl}
                    alt=""
                    onClick={() => setSelectedImg(idx)}
                    className={`w-16 h-12 object-cover rounded-md cursor-pointer border-2 ${
                      idx === selectedImg ? 'border-[#16A34A]' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#234E4B] px-2.5 py-1 text-[11px] font-mono-spec font-semibold text-[#A8E63A]">
                {t(`categories.${item.category}`, { defaultValue: formatLabel(item.category) })}
              </span>
              <StatusBadge status={item.conditionGrade} />
              <StatusBadge status={item.status} />
            </div>

            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#171B19] dark:text-[#F2F4EF]">{item.title}</h2>
              <p className="text-sm text-[#737B76] dark:text-[#A8B2AA] mt-3 leading-relaxed">{item.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E2E3DC] dark:border-[#2D3932] text-sm">
              <div>
                <div className="text-xs text-[#737B76] dark:text-[#A8B2AA]">{t('materialDetails.composition')}</div>
                <div className="font-semibold text-[#171B19] dark:text-[#F2F4EF] mt-0.5">{item.composition}</div>
              </div>
              <div>
                <div className="text-xs text-[#737B76] dark:text-[#A8B2AA] flex items-center gap-1">
                  <Ruler size={13} /> {t('materialDetails.dimensions')}
                </div>
                <div className="font-semibold font-mono-spec text-[#171B19] dark:text-[#F2F4EF] mt-0.5">
                  {item.dimensions || '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#737B76] dark:text-[#A8B2AA] flex items-center gap-1">
                  <Layers size={13} /> {t('materialDetails.availableStock')}
                </div>
                <div className="font-semibold text-[#171B19] dark:text-[#F2F4EF] mt-0.5">
                  <span className="font-mono-spec text-[#234E4B] dark:text-[#B5F36A]">
                    {item.availableQuantity} {item.unit}
                  </span>{' '}
                  <span className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
                    ({item.reservedQuantity} / {item.quantity})
                  </span>
                </div>
              </div>
              <div>
                <div className="text-xs text-[#737B76] dark:text-[#A8B2AA] flex items-center gap-1">
                  <MapPin size={13} /> {t('marketplace.location')}
                </div>
                <div className="font-semibold text-[#171B19] dark:text-[#F2F4EF] mt-0.5">{item.location}</div>
              </div>
              <div>
                <div className="text-xs text-[#737B76] dark:text-[#A8B2AA] flex items-center gap-1">
                  <Calendar size={13} /> {t('materialDetails.pickupWindow')}
                </div>
                <div className="font-semibold text-[#171B19] dark:text-[#F2F4EF] mt-0.5">
                  {item.availabilityStart || 'Immediate'} — {item.availabilityEnd || 'Open'}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#737B76] dark:text-[#A8B2AA] flex items-center gap-1">
                  <Building2 size={13} /> {t('materialDetails.supplierOrg')}
                </div>
                <div className="font-semibold text-[#171B19] dark:text-[#F2F4EF] mt-0.5">{item.supplierOrganization}</div>
              </div>
            </div>

            <div className="rounded-xl bg-[#F5F2EC] dark:bg-[#151D1A] border border-[#E2E3DC] dark:border-[#2D3932] p-4">
              <div className="text-xs font-mono-spec uppercase tracking-wider text-[#171B19] dark:text-[#F2F4EF] font-semibold mb-1">
                Pricing &amp; Pickup Terms
              </div>
              <div className="text-xs font-semibold text-[#234E4B] mb-1.5">
                {item.pricingMode === 'FIXED'
                  ? `Fixed Price: ${item.currency || 'INR'} ${item.unitPrice} / ${item.unit}`
                  : item.pricingMode === 'NEGOTIABLE'
                  ? `Negotiable Price (${item.currency || 'INR'} ${item.unitPrice || '0'} target / ${item.unit})`
                  : 'Free / Reusable Exchange'}
              </div>
              <div className="text-sm text-[#171B19] dark:text-[#F2F4EF]">{item.pickupTerms}</div>
            </div>
          </div>
        </div>

        {/* Right: Request Quantity Form */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 sm:p-7 lg:sticky lg:top-24">
          <h3 className="font-display text-lg font-bold text-[#171B19] dark:text-[#F2F4EF] flex items-center gap-2">
            <PackageCheck size={19} className="text-[#234E4B] dark:text-[#B5F36A]" /> {t('materialDetails.requestTitle')}
          </h3>
          <p className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-1.5 mb-5">
            Submit a quantity request or propose pickup logistics. Suppliers can accept, reject, or counter-offer.
          </p>

          {!user ? (
            <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] p-4 space-y-3">
              <p className="text-xs text-[#4A524D] dark:text-[#A8B2AA]">
                Sign in with a Buyer account to request quantities from this supplier.
              </p>
              <Button to="/login" variant="dark" size="sm">Sign In to Request</Button>
            </div>
          ) : user.role === 'NETWORK_VERIFIER' || isOwnListing ? (
            <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] p-4 space-y-3 text-xs text-[#171B19] dark:text-[#F2F4EF]">
              <p>
                {isOwnListing
                  ? t('materialDetails.ownOrgWarning')
                  : t('errors.FORBIDDEN')}
              </p>
              <div className="flex flex-wrap gap-2">
                {isOwnListing &&
                  Number(item.reservedQuantity || 0) === 0 &&
                  !['ARCHIVED', 'SUSPENDED'].includes(item.status) && (
                    <>
                      <Button to={`/materials/${item.id}/edit`} variant="dark" size="sm">
                        {t('common.edit')}
                      </Button>
                      <Button variant="danger" size="sm" onClick={handleWithdrawListing}>
                        Withdraw / Delete Listing
                      </Button>
                    </>
                  )}
              </div>
            </div>
          ) : item.status !== 'ACTIVE' && item.status !== 'PARTIALLY_RESERVED' ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
              This listing is currently <strong>{formatLabel(item.status)}</strong> and cannot accept requests.
            </div>
          ) : (
            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {t('materialDetails.qtyLabel', { max: item.availableQuantity, unit: item.unit })}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={item.availableQuantity}
                  value={reqForm.requestedQty}
                  onChange={(e) => setReqForm({ ...reqForm, requestedQty: e.target.value })}
                  required
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {item.pricingMode === 'NEGOTIABLE' ? (
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Proposed Quote ({item.currency || 'INR'} / {item.unit})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder={item.unitPrice ? `Target ${item.unitPrice}` : '0'}
                      value={reqForm.quotedPrice}
                      onChange={(e) => setReqForm({ ...reqForm, quotedPrice: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                    />
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] px-3 py-2 flex flex-col justify-center">
                    <span className="text-[11px] text-[#737B76] dark:text-[#A8B2AA]">
                      {item.pricingMode === 'FIXED' ? 'Fixed Price Order' : 'Free Reusable Exchange'}
                    </span>
                    <strong className="font-mono-spec text-sm text-[#234E4B] dark:text-[#B5F36A]">
                      {item.pricingMode === 'FIXED'
                        ? `${item.currency || 'INR'} ${item.unitPrice} / ${item.unit}`
                        : 'Free (INR 0)'}
                    </strong>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('materialDetails.dateLabel')} *</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={reqForm.preferredPickupDate}
                    onChange={(e) => setReqForm({ ...reqForm, preferredPickupDate: e.target.value })}
                    className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Fulfillment Method *</label>
                <select
                  value={reqForm.fulfillmentMode}
                  onChange={(e) => setReqForm({ ...reqForm, fulfillmentMode: e.target.value })}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                >
                  <option value="LOCAL_COLLECTION">1. Buyer Pickup at Supplier's Place (No Tracking)</option>
                  <option value="COURIER_SHIPPING">2. Delivery to Buyer's Location (Carrier Shipping + 10-Min OTP)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{t('marketplace.proposedTerms')}</label>
                <textarea
                  rows={2}
                  value={reqForm.proposedTerms}
                  onChange={(e) => setReqForm({ ...reqForm, proposedTerms: e.target.value })}
                  placeholder="e.g. Sending 1-ton van on Wednesday morning"
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{t('materialDetails.msgLabel')}</label>
                <textarea
                  rows={2}
                  value={reqForm.message}
                  onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })}
                  placeholder={t('materialDetails.msgPlaceholder')}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                />
              </div>

              <Button type="submit" variant="dark" size="lg" className="w-full" disabled={submittingReq}>
                <Send size={15} /> {submittingReq ? t('common.saving') : t('materialDetails.submitRequest')}
              </Button>
              <div className="pt-2 border-t border-[#E2E3DC] dark:border-[#2D3932] flex items-center justify-between gap-2 text-xs">
                <span className="text-[#737B76] dark:text-[#A8B2AA]">Prefer material-for-material swap?</span>
                <Button to={`/direct-exchanges?targetListingId=${item.id}`} variant="outline" size="sm">
                  {t('directExchangesPage.proposeNew')}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Flag Modal */}
      {showFlagModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold mb-3">{t('materialDetails.flagModalTitle')}</h3>
            <form onSubmit={handleFlagSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{t('exchangesPage.flagReason')}</label>
                <select
                  value={flagForm.reason}
                  onChange={(e) => setFlagForm({ ...flagForm, reason: e.target.value })}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] px-3 py-2 text-sm bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF]"
                >
                  {FLAG_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t('common.notes')} *</label>
                <textarea
                  rows={3}
                  required
                  value={flagForm.description}
                  onChange={(e) => setFlagForm({ ...flagForm, description: e.target.value })}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] px-3 py-2 text-sm bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowFlagModal(false)}>{t('common.cancel')}</Button>
                <Button type="submit" variant="danger" size="sm">{t('materialDetails.flagSubmit')}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  if (user) {
    return (
      <DashboardLayout title="Material Specification" subtitle={item ? item.title : 'Inspect listing'}>
        {content}
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-10">{content}</div>
    </PublicLayout>
  );
}
