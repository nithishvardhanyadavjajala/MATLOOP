import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
  const { id } = useParams();
  const { user } = useAuth();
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
        proposedTerms: reqForm.proposedTerms || null,
        preferredPickupDate: reqForm.preferredPickupDate || null,
        message: reqForm.message || null,
      };
      const res = await exchangeService.createRequest(id, payload);
      setSuccess(`Request #${res.id} submitted to supplier! Track negotiation in Requests.`);
      setReqForm({ requestedQty: '', quotedPrice: '', proposedTerms: '', preferredPickupDate: '', message: '' });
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

  const mainVisual = item
    ? item.images && item.images.length > 0
      ? item.images[selectedImg]?.fileUrl
      : getMaterialVisual(item)
    : '';

  const content = loading ? (
    <div className="rounded-xl border border-[#E2E4DE] bg-white p-12 text-center text-sm text-[#5B635E]">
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
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D7D1] bg-white px-3.5 py-2 text-xs font-semibold hover:border-[#111413]"
        >
          <ArrowLeft size={14} /> Back to Marketplace
        </Link>
        {user && !isPreviewMode && (
          <Button variant="danger" size="sm" onClick={() => setShowFlagModal(true)}>
            <Flag size={14} /> Report / Flag Listing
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
          <div className="rounded-2xl border border-[#E2E4DE] bg-white overflow-hidden">
            <div className="h-80 bg-[#121614]">
              <img src={mainVisual} alt={item.title} className="w-full h-full object-cover" />
            </div>
            {item.images && item.images.length > 1 && (
              <div className="flex gap-2.5 p-3 overflow-x-auto bg-[#F7F7F4]">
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

          <div className="rounded-2xl border border-[#E2E4DE] bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#111413] px-2.5 py-1 text-[11px] font-mono-spec font-semibold text-[#A3E635]">
                {formatLabel(item.category)}
              </span>
              <StatusBadge status={item.conditionGrade} />
              <StatusBadge status={item.status} />
            </div>

            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111413]">{item.title}</h2>
              <p className="text-sm text-[#4A524D] mt-3 leading-relaxed">{item.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#ECEEE8] text-sm">
              <div>
                <div className="text-xs text-[#5B635E]">Composition</div>
                <div className="font-semibold text-[#111413] mt-0.5">{item.composition}</div>
              </div>
              <div>
                <div className="text-xs text-[#5B635E] flex items-center gap-1">
                  <Ruler size={13} /> Dimensions
                </div>
                <div className="font-semibold font-mono-spec text-[#111413] mt-0.5">
                  {item.dimensions || 'Not specified'}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#5B635E] flex items-center gap-1">
                  <Layers size={13} /> Stock Availability
                </div>
                <div className="font-semibold text-[#111413] mt-0.5">
                  <span className="font-mono-spec text-[#16A34A]">
                    {item.availableQuantity} {item.unit}
                  </span>{' '}
                  <span className="text-xs text-[#5B635E]">
                    ({item.reservedQuantity} reserved / {item.quantity} total)
                  </span>
                </div>
              </div>
              <div>
                <div className="text-xs text-[#5B635E] flex items-center gap-1">
                  <MapPin size={13} /> Pickup Location
                </div>
                <div className="font-semibold text-[#111413] mt-0.5">{item.location}</div>
              </div>
              <div>
                <div className="text-xs text-[#5B635E] flex items-center gap-1">
                  <Calendar size={13} /> Availability Window
                </div>
                <div className="font-semibold text-[#111413] mt-0.5">
                  {item.availabilityStart || 'Immediate'} to {item.availabilityEnd || 'Open'}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#5B635E] flex items-center gap-1">
                  <Building2 size={13} /> Supplier Organization
                </div>
                <div className="font-semibold text-[#111413] mt-0.5">{item.supplierOrganization}</div>
              </div>
            </div>

            <div className="rounded-xl bg-[#F7F7F4] border border-[#E2E4DE] p-4">
              <div className="text-xs font-mono-spec uppercase tracking-wider text-[#111413] font-semibold mb-1">
                Pickup &amp; Handling Terms
              </div>
              <div className="text-sm text-[#4A524D]">{item.pickupTerms}</div>
            </div>
          </div>
        </div>

        {/* Right: Request Quantity Form */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E2E4DE] bg-white p-6 sm:p-7 lg:sticky lg:top-24">
          <h3 className="font-display text-lg font-bold text-[#111413] flex items-center gap-2">
            <PackageCheck size={19} className="text-[#16A34A]" /> Request Material / Quote
          </h3>
          <p className="text-xs text-[#5B635E] mt-1.5 mb-5">
            Submit a quantity request or propose pickup logistics. Suppliers can accept, reject, or counter-offer.
          </p>

          {!user ? (
            <div className="rounded-xl border border-[#E2E4DE] bg-[#F7F7F4] p-4 space-y-3">
              <p className="text-xs text-[#4A524D]">
                Sign in with a Buyer account to request quantities from this supplier.
              </p>
              <Button to="/login" variant="dark" size="sm">Sign In to Request</Button>
            </div>
          ) : user.role !== 'BUYER' ? (
            <div className="rounded-xl border border-[#E2E4DE] bg-[#F7F7F4] p-4 space-y-3 text-xs text-[#4A524D]">
              <p>
                Signed in as <strong>{formatLabel(user.role)}</strong>. Only Buyer accounts can submit material requests.
              </p>
              {user.id === item.supplierId &&
                Number(item.reservedQuantity || 0) === 0 &&
                !['ARCHIVED', 'SUSPENDED'].includes(item.status) && (
                  <Button to={`/materials/${item.id}/edit`} variant="dark" size="sm">
                    Edit This Listing
                  </Button>
                )}
            </div>
          ) : item.status !== 'ACTIVE' && item.status !== 'PARTIALLY_RESERVED' ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
              This listing is currently <strong>{formatLabel(item.status)}</strong> and cannot accept requests.
            </div>
          ) : (
            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Requested Quantity ({item.unit}) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={item.availableQuantity}
                  value={reqForm.requestedQty}
                  onChange={(e) => setReqForm({ ...reqForm, requestedQty: e.target.value })}
                  required
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                />
                <span className="text-[11px] text-[#5B635E]">
                  Max available: {item.availableQuantity} {item.unit}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Optional Handling Quote</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0 for free"
                    value={reqForm.quotedPrice}
                    onChange={(e) => setReqForm({ ...reqForm, quotedPrice: e.target.value })}
                    className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Preferred Pickup Date</label>
                  <input
                    type="date"
                    value={reqForm.preferredPickupDate}
                    onChange={(e) => setReqForm({ ...reqForm, preferredPickupDate: e.target.value })}
                    className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Proposed Logistics Terms</label>
                <textarea
                  rows={2}
                  value={reqForm.proposedTerms}
                  onChange={(e) => setReqForm({ ...reqForm, proposedTerms: e.target.value })}
                  placeholder="e.g. Sending 1-ton van on Wednesday morning"
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Message to Supplier</label>
                <textarea
                  rows={2}
                  value={reqForm.message}
                  onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })}
                  placeholder="Briefly describe your reuse application..."
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                />
              </div>

              <Button type="submit" variant="dark" size="lg" className="w-full" disabled={submittingReq}>
                <Send size={15} /> {submittingReq ? 'Submitting...' : 'Submit Material Request'}
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* Flag Modal */}
      {showFlagModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E4DE] bg-white p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold mb-3">Flag Listing for Verifier Review</h3>
            <form onSubmit={handleFlagSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Reason *</label>
                <select
                  value={flagForm.reason}
                  onChange={(e) => setFlagForm({ ...flagForm, reason: e.target.value })}
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm bg-white"
                >
                  {FLAG_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Details *</label>
                <textarea
                  rows={3}
                  required
                  value={flagForm.description}
                  onChange={(e) => setFlagForm({ ...flagForm, description: e.target.value })}
                  placeholder="Explain why this listing violates safety or classification rules..."
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowFlagModal(false)}>Cancel</Button>
                <Button type="submit" variant="danger" size="sm">Submit Flag</Button>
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
