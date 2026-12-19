import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  LayoutGrid,
  List as ListIcon,
  SlidersHorizontal,
  ShieldAlert,
  X,
  Send,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import MaterialCard from '../components/MaterialCard';
import Button from '../components/Button';
import StatusBadge from '../components/StatusBadge';
import { MaterialCardSkeleton } from '../components/SkeletonLoader';
import { materialService } from '../services/materialService';
import { exchangeService } from '../services/exchangeService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { MATERIAL_CATEGORIES, CONDITION_GRADES, formatLabel } from '../utils/constants';

const HUB_PRESETS = [
  { label: 'Bengaluru Central (MG Rd)', lat: '12.9716', lng: '77.5946' },
  { label: 'Peenya Industrial Hub', lat: '13.0285', lng: '77.5197' },
  { label: 'Whitefield Tech Hub', lat: '12.9698', lng: '77.7500' },
  { label: 'Electronic City', lat: '12.8452', lng: '77.6602' },
];

export default function Marketplace() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [filters, setFilters] = useState({
    q: '',
    category: '',
    condition: '',
    minQty: '',
    city: '',
    pickupDate: '',
    hubIndex: '',
    maxDistanceKm: '',
    sort: 'newest',
  });
  const [view, setView] = useState('grid');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick Request Modal State
  const [requestTarget, setRequestTarget] = useState(null);
  const [reqForm, setReqForm] = useState({
    requestedQty: '',
    quotedPrice: '',
    preferredPickupDate: '',
    fulfillmentMode: 'LOCAL_COLLECTION',
    proposedTerms: '',
    message: '',
  });
  const [reqStatus, setReqStatus] = useState({ loading: false, error: '', success: '' });

  const loadListings = (targetPage = page, activeFilters = filters) => {
    setLoading(true);
    setError('');
    const params = { page: targetPage, size: 9, sort: activeFilters.sort };
    if (activeFilters.q.trim()) params.q = activeFilters.q.trim();
    if (activeFilters.category) params.category = activeFilters.category;
    if (activeFilters.condition) params.condition = activeFilters.condition;
    if (activeFilters.minQty) params.minQty = activeFilters.minQty;
    if (activeFilters.city.trim()) params.city = activeFilters.city.trim();
    if (activeFilters.pickupDate) params.pickupDate = activeFilters.pickupDate;
    if (activeFilters.hubIndex !== '' && HUB_PRESETS[Number(activeFilters.hubIndex)]) {
      const hub = HUB_PRESETS[Number(activeFilters.hubIndex)];
      params.lat = hub.lat;
      params.lng = hub.lng;
      if (activeFilters.maxDistanceKm) params.maxDistanceKm = activeFilters.maxDistanceKm;
    }

    materialService
      .search(params)
      .then((res) => {
        setData(res);
        setIsPreviewMode(Boolean(res.isPreviewMode));
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadListings(page, filters);
  }, [page, filters.sort, filters.category, filters.condition]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    loadListings(0, filters);
  };

  const resetAll = () => {
    const clean = {
      q: '',
      category: '',
      condition: '',
      minQty: '',
      city: '',
      pickupDate: '',
      hubIndex: '',
      maxDistanceKm: '',
      sort: 'newest',
    };
    setFilters(clean);
    setPage(0);
    loadListings(0, clean);
  };

  const openQuickRequest = (item) => {
    if (!user || user.role === 'NETWORK_VERIFIER' || user.id === item.supplierId) {
      navigate(`/materials/${item.id}`);
      return;
    }
    setRequestTarget(item);
    setReqForm({
      requestedQty: Math.min(10, Number(item.availableQuantity || 1)).toString(),
      quotedPrice: '',
      preferredPickupDate: '',
      fulfillmentMode: 'LOCAL_COLLECTION',
      proposedTerms: '',
      message: '',
    });
    setReqStatus({ loading: false, error: '', success: '' });
  };

  const submitQuickRequest = async (e) => {
    e.preventDefault();
    if (!requestTarget) return;
    setReqStatus({ loading: true, error: '', success: '' });
    try {
      const res = await exchangeService.createRequest(requestTarget.id, {
        requestedQty: Number(reqForm.requestedQty),
        quotedPrice: reqForm.quotedPrice ? Number(reqForm.quotedPrice) : null,
        preferredPickupDate: reqForm.preferredPickupDate || null,
        fulfillmentMode: reqForm.fulfillmentMode || 'LOCAL_COLLECTION',
        proposedTerms: reqForm.proposedTerms || null,
        message: reqForm.message || null,
      });
      setReqStatus({
        loading: false,
        error: '',
        success: `Request #${res.id} submitted to ${requestTarget.supplierOrganization}.`,
      });
    } catch (err) {
      setReqStatus({ loading: false, error: getErrorMessage(err), success: '' });
    }
  };

  return (
    <PublicLayout>
      {/* Top Discovery Header */}
      <section className="matloop-hero-gradient text-white border-b border-white/15 py-12">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A8E63A] font-semibold">
                {t('nav.marketplace')}
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-1.5">
                {t('marketplace.title')}
              </h1>
              <p className="text-sm text-[#F3ECE9]/85 mt-2 max-w-2xl">
                {t('marketplace.subtitle')}
              </p>
            </div>

            <form onSubmit={handleSearchSubmit} className="flex w-full lg:w-[460px] gap-2">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#737B76] dark:text-[#A8B2AA]" />
                <input
                  type="text"
                  value={filters.q}
                  onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                  placeholder={t('marketplace.searchPlaceholder')}
                  className="w-full rounded-lg border border-white/20 bg-white dark:bg-[#1B2520] text-[#171B19] dark:text-[#F2F4EF] pl-10 pr-4 py-2.5 text-sm focus:outline-none"
                />
              </div>
              <Button type="submit" variant="primary" size="md">
                {t('common.search')}
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* Main Content: Filter Sidebar + Results */}
      <section className="py-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          {isPreviewMode && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-center justify-between gap-3">
              <span>
                Offline preview catalog active (Spring Boot backend unreachable). Connect MySQL + Spring Boot to query live inventory and submit requests.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Filter Sidebar */}
            <aside className="lg:col-span-3 rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-5 space-y-5 lg:sticky lg:top-24">
              <form onSubmit={handleSearchSubmit} className="space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#E2E3DC] dark:border-[#2D3932]">
                  <div className="flex items-center gap-2 font-display text-sm font-bold">
                    <SlidersHorizontal size={15} /> {t('common.filter')}
                  </div>
                  <button
                    type="button"
                    onClick={resetAll}
                    className="text-xs font-semibold text-[#234E4B] dark:text-[#B5F36A] hover:underline cursor-pointer"
                  >
                    {t('common.reset')}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#171B19] dark:text-[#F2F4EF] mb-1.5">{t('marketplace.category')}</label>
                  <select
                    value={filters.category}
                    onChange={(e) => {
                      setPage(0);
                      setFilters({ ...filters, category: e.target.value });
                    }}
                    className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm focus:bg-white dark:focus:bg-[#1B2520] focus:border-[#234E4B] dark:focus:border-[#4D9185] focus:outline-none"
                  >
                    <option value="">{t('reportsExtra.allCategories')}</option>
                    {MATERIAL_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{t(`categories.${c.value}`, { defaultValue: c.label })}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#171B19] dark:text-[#F2F4EF] mb-1.5">{t('marketplace.condition')}</label>
                  <select
                    value={filters.condition}
                    onChange={(e) => {
                      setPage(0);
                      setFilters({ ...filters, condition: e.target.value });
                    }}
                    className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm focus:bg-white dark:focus:bg-[#1B2520] focus:border-[#234E4B] dark:focus:border-[#4D9185] focus:outline-none"
                  >
                    <option value="">{t('common.all')}</option>
                    {CONDITION_GRADES.map((g) => (
                      <option key={g.value} value={g.value}>{t(`statuses.${g.value}`, { defaultValue: g.label })}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#171B19] dark:text-[#F2F4EF] mb-1.5">{t('marketplace.minQty')}</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={filters.minQty}
                    onChange={(e) => setFilters({ ...filters, minQty: e.target.value })}
                    placeholder="e.g. 20"
                    className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm focus:bg-white dark:focus:bg-[#1B2520] focus:border-[#234E4B] dark:focus:border-[#4D9185] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#171B19] dark:text-[#F2F4EF] mb-1.5">{t('marketplace.location')}</label>
                  <input
                    type="text"
                    value={filters.city}
                    onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                    placeholder="e.g. Bengaluru"
                    className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm focus:bg-white dark:focus:bg-[#1B2520] focus:border-[#234E4B] dark:focus:border-[#4D9185] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#171B19] dark:text-[#F2F4EF] mb-1.5">{t('materialDetails.pickupWindow')}</label>
                  <input
                    type="date"
                    value={filters.pickupDate}
                    onChange={(e) => setFilters({ ...filters, pickupDate: e.target.value })}
                    className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm focus:bg-white dark:focus:bg-[#1B2520] focus:border-[#234E4B] dark:focus:border-[#4D9185] focus:outline-none"
                  />
                </div>

                <Button type="submit" variant="dark" size="sm" className="w-full">
                  {t('common.filter')}
                </Button>
              </form>

              <div className="rounded-lg bg-[#F5F2EC] dark:bg-[#151D1A] border border-[#E2E3DC] dark:border-[#2D3932] p-3 text-[11px] text-[#737B76] dark:text-[#A8B2AA] flex items-start gap-2">
                <ShieldAlert size={15} className="text-[#16A34A] shrink-0 mt-0.5" />
                <span>Prohibited, hazardous, or legally controlled materials are excluded from MATLOOP.</span>
              </div>
            </aside>

            {/* Results Column */}
            <div className="lg:col-span-9">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="text-sm text-[#737B76] dark:text-[#A8B2AA]">
                  <strong className="text-[#171B19] dark:text-[#F2F4EF] font-mono-spec">{data.totalElements}</strong> {t('marketplace.listingsFound')}
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={filters.sort}
                    onChange={(e) => {
                      setPage(0);
                      setFilters({ ...filters, sort: e.target.value });
                    }}
                    className="rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-xs font-medium focus:outline-none"
                    aria-label={t('marketplace.sortBy')}
                  >
                    <option value="newest">{t('marketplace.sortNewest')}</option>
                    <option value="relevance">{t('marketplace.sortRelevance')}</option>
                    <option value="distance">{t('marketplace.proximityTitle')}</option>
                    <option value="quantity_desc">{t('marketplace.sortQuantity')}</option>
                  </select>

                  <div className="inline-flex rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-0.5">
                    <button
                      type="button"
                      onClick={() => setView('grid')}
                      className={`p-1.5 rounded-md cursor-pointer ${
                        view === 'grid' ? 'bg-[#234E4B] text-[#A8E63A]' : 'text-[#737B76] dark:text-[#A8B2AA]'
                      }`}
                      aria-label="Grid view"
                    >
                      <LayoutGrid size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('list')}
                      className={`p-1.5 rounded-md cursor-pointer ${
                        view === 'list' ? 'bg-[#234E4B] text-[#A8E63A]' : 'text-[#737B76] dark:text-[#A8B2AA]'
                      }`}
                      aria-label="List view"
                    >
                      <ListIcon size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <MaterialCardSkeleton key={n} />
                  ))}
                </div>
              ) : data.content.length === 0 ? (
                <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-12 text-center space-y-2">
                  <p className="text-sm font-semibold">{t('marketplace.emptyTitle')}</p>
                  <p className="text-xs text-[#737B76] dark:text-[#A8B2AA]">{t('marketplace.emptyDesc')}</p>
                  <Button variant="outline" size="sm" className="mt-4" onClick={resetAll}>
                    {t('common.clearFilters')}
                  </Button>
                </div>
              ) : view === 'list' ? (
                <div className="space-y-4">
                  {data.content.map((item) => (
                    <MaterialCard key={item.id} item={item} view="list" onRequestClick={openQuickRequest} />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {data.content.map((item) => (
                    <MaterialCard key={item.id} item={item} view="grid" onRequestClick={openQuickRequest} />
                  ))}
                </div>
              )}

              {data.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 0}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft size={15} /> Previous
                  </Button>
                  <span className="text-xs font-mono-spec text-[#737B76] dark:text-[#A8B2AA]">
                    Page {page + 1} / {data.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page + 1 >= data.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next <ChevronRight size={15} />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Quick Request Modal for Authenticated Buyers */}
      {requestTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E3DC] dark:border-[#2D3932]">
              <div>
                <span className="text-[11px] font-mono-spec uppercase text-[#234E4B] dark:text-[#B5F36A]">
                  {t(`categories.${requestTarget.category}`, { defaultValue: formatLabel(requestTarget.category) })}
                </span>
                <h3 className="font-display text-lg font-bold text-[#171B19] dark:text-[#F2F4EF] mt-0.5">{requestTarget.title}</h3>
                <div className="mt-1 flex items-center gap-2 text-xs text-[#737B76] dark:text-[#A8B2AA]">
                  <StatusBadge status={requestTarget.conditionGrade} />
                  <span>{t('components.availableQty')} {requestTarget.availableQuantity} {requestTarget.unit}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                className="p-1.5 rounded-lg hover:bg-[#F5F2EC] dark:hover:bg-[#222F29] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {reqStatus.error && (
              <div className="mt-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                {reqStatus.error}
              </div>
            )}

            {reqStatus.success ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
                  {reqStatus.success}
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setRequestTarget(null)}>{t('common.close')}</Button>
                  <Button to="/requests" variant="dark" size="sm">{t('workspace.requests')}</Button>
                </div>
              </div>
            ) : (
              <form onSubmit={submitQuickRequest} className="mt-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      {t('marketplace.requestedQty')} ({requestTarget.unit}) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={requestTarget.availableQuantity}
                      value={reqForm.requestedQty}
                      onChange={(e) => setReqForm({ ...reqForm, requestedQty: e.target.value })}
                      required
                      className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t('materialDetails.dateLabel')}</label>
                    <input
                      type="date"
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
                    <option value="COURIER_SHIPPING">2. Delivery to Buyer's Location (Supplier Tracking + 10-Min OTP)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{t('marketplace.proposedTerms')}</label>
                  <input
                    type="text"
                    value={reqForm.proposedTerms}
                    onChange={(e) => setReqForm({ ...reqForm, proposedTerms: e.target.value })}
                    placeholder="e.g. Van pickup Friday morning with pallet jack"
                    className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{t('materialDetails.msgLabel')}</label>
                  <textarea
                    rows={2}
                    value={reqForm.message}
                    onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })}
                    className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm"
                  />
                </div>

                <div className="pt-2 flex justify-between items-center">
                  <Link
                    to={`/materials/${requestTarget.id}`}
                    className="text-xs font-semibold text-[#737B76] dark:text-[#A8B2AA] hover:text-[#171B19] dark:hover:text-[#F2F4EF]"
                  >
                    {t('common.viewDetails')} →
                  </Link>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setRequestTarget(null)}>{t('common.cancel')}</Button>
                    <Button type="submit" variant="primary" size="sm" disabled={reqStatus.loading}>
                      <Send size={14} /> {reqStatus.loading ? t('common.saving') : t('marketplace.submitRequest')}
                    </Button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
