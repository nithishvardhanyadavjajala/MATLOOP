import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
    if (!user) {
      navigate(`/materials/${item.id}`);
      return;
    }
    if (user.role !== 'BUYER') {
      navigate(`/materials/${item.id}`);
      return;
    }
    setRequestTarget(item);
    setReqForm({
      requestedQty: Math.min(10, Number(item.availableQuantity || 1)).toString(),
      quotedPrice: '',
      preferredPickupDate: '',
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
      <section className="bg-white border-b border-[#E2E4DE] py-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <span className="font-mono-spec text-xs uppercase tracking-widest text-[#16A34A] font-semibold">
                REUSABLE MATERIAL DISCOVERY
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#111413] mt-1.5">
                MATLOOP Marketplace
              </h1>
              <p className="text-sm text-[#5B635E] mt-2 max-w-2xl">
                Search verified industrial offcuts, reusable packaging, fixtures, and surplus equipment. Hazardous, restricted, or legally controlled materials are strictly prohibited.
              </p>
            </div>

            <form onSubmit={handleSearchSubmit} className="flex w-full lg:w-[460px] gap-2">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B746E]" />
                <input
                  type="text"
                  value={filters.q}
                  onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                  placeholder="Search birch, aluminum, crates, composition..."
                  className="w-full rounded-lg border border-[#D4D7D1] bg-[#F7F7F4] pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:border-[#111413] focus:outline-none"
                />
              </div>
              <Button type="submit" variant="dark" size="md">
                Search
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
            <aside className="lg:col-span-3 rounded-xl border border-[#E2E4DE] bg-white p-5 space-y-5 lg:sticky lg:top-24">
              <form onSubmit={handleSearchSubmit} className="space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#ECEEE8]">
                  <div className="flex items-center gap-2 font-display text-sm font-bold">
                    <SlidersHorizontal size={15} /> Filters
                  </div>
                  <button
                    type="button"
                    onClick={resetAll}
                    className="text-xs font-semibold text-[#16A34A] hover:underline cursor-pointer"
                  >
                    Reset all
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111413] mb-1.5">Category</label>
                  <select
                    value={filters.category}
                    onChange={(e) => {
                      setPage(0);
                      setFilters({ ...filters, category: e.target.value });
                    }}
                    className="w-full rounded-lg border border-[#D4D7D1] bg-[#F7F7F4] px-3 py-2 text-sm focus:bg-white focus:border-[#111413] focus:outline-none"
                  >
                    <option value="">All Categories</option>
                    {MATERIAL_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111413] mb-1.5">Condition Grade</label>
                  <select
                    value={filters.condition}
                    onChange={(e) => {
                      setPage(0);
                      setFilters({ ...filters, condition: e.target.value });
                    }}
                    className="w-full rounded-lg border border-[#D4D7D1] bg-[#F7F7F4] px-3 py-2 text-sm focus:bg-white focus:border-[#111413] focus:outline-none"
                  >
                    <option value="">All Conditions</option>
                    {CONDITION_GRADES.map((g) => (
                      <option key={g.value} value={g.value}>{g.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111413] mb-1.5">Minimum Available Quantity</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={filters.minQty}
                    onChange={(e) => setFilters({ ...filters, minQty: e.target.value })}
                    placeholder="e.g. 20"
                    className="w-full rounded-lg border border-[#D4D7D1] bg-[#F7F7F4] px-3 py-2 text-sm focus:bg-white focus:border-[#111413] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111413] mb-1.5">City / Hub Location</label>
                  <input
                    type="text"
                    value={filters.city}
                    onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                    placeholder="e.g. Bengaluru"
                    className="w-full rounded-lg border border-[#D4D7D1] bg-[#F7F7F4] px-3 py-2 text-sm focus:bg-white focus:border-[#111413] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111413] mb-1.5">Pickup Window Date</label>
                  <input
                    type="date"
                    value={filters.pickupDate}
                    onChange={(e) => setFilters({ ...filters, pickupDate: e.target.value })}
                    className="w-full rounded-lg border border-[#D4D7D1] bg-[#F7F7F4] px-3 py-2 text-sm focus:bg-white focus:border-[#111413] focus:outline-none"
                  />
                </div>

                <div className="pt-2 border-t border-[#ECEEE8] space-y-2.5">
                  <label className="block text-xs font-semibold text-[#111413]">Distance From Hub</label>
                  <select
                    value={filters.hubIndex}
                    onChange={(e) => setFilters({ ...filters, hubIndex: e.target.value })}
                    className="w-full rounded-lg border border-[#D4D7D1] bg-[#F7F7F4] px-3 py-2 text-xs focus:bg-white focus:border-[#111413] focus:outline-none"
                  >
                    <option value="">Any Distance</option>
                    {HUB_PRESETS.map((h, i) => (
                      <option key={h.label} value={i}>{h.label}</option>
                    ))}
                  </select>
                  {filters.hubIndex !== '' && (
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={filters.maxDistanceKm}
                      onChange={(e) => setFilters({ ...filters, maxDistanceKm: e.target.value })}
                      placeholder="Max distance (km), e.g. 15"
                      className="w-full rounded-lg border border-[#D4D7D1] bg-[#F7F7F4] px-3 py-2 text-xs focus:bg-white focus:border-[#111413] focus:outline-none"
                    />
                  )}
                </div>

                <Button type="submit" variant="dark" size="sm" className="w-full">
                  Apply Filters
                </Button>
              </form>

              <div className="rounded-lg bg-[#F7F7F4] border border-[#E2E4DE] p-3 text-[11px] text-[#5B635E] flex items-start gap-2">
                <ShieldAlert size={15} className="text-[#16A34A] shrink-0 mt-0.5" />
                <span>Prohibited, hazardous, or legally controlled materials are excluded from MATLOOP.</span>
              </div>
            </aside>

            {/* Results Column */}
            <div className="lg:col-span-9">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="text-sm text-[#5B635E]">
                  Showing <strong className="text-[#111413] font-mono-spec">{data.totalElements}</strong> active reusable lots
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={filters.sort}
                    onChange={(e) => {
                      setPage(0);
                      setFilters({ ...filters, sort: e.target.value });
                    }}
                    className="rounded-lg border border-[#D4D7D1] bg-white px-3 py-2 text-xs font-medium focus:outline-none"
                    aria-label="Sort listings"
                  >
                    <option value="newest">Sort: Newest</option>
                    <option value="relevance">Sort: Relevance</option>
                    <option value="distance">Sort: Nearest</option>
                    <option value="quantity_desc">Quantity: High to Low</option>
                    <option value="quantity_asc">Quantity: Low to High</option>
                  </select>

                  <div className="inline-flex rounded-lg border border-[#D4D7D1] bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setView('grid')}
                      className={`p-1.5 rounded-md cursor-pointer ${
                        view === 'grid' ? 'bg-[#111413] text-[#A3E635]' : 'text-[#5B635E]'
                      }`}
                      aria-label="Grid view"
                    >
                      <LayoutGrid size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('list')}
                      className={`p-1.5 rounded-md cursor-pointer ${
                        view === 'list' ? 'bg-[#111413] text-[#A3E635]' : 'text-[#5B635E]'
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
                    <div key={n} className="h-80 rounded-xl bg-white border border-[#E2E4DE] animate-pulse" />
                  ))}
                </div>
              ) : data.content.length === 0 ? (
                <div className="rounded-xl border border-[#E2E4DE] bg-white p-12 text-center">
                  <p className="text-sm text-[#5B635E]">No reusable materials matched your current filters.</p>
                  <Button variant="outline" size="sm" className="mt-4" onClick={resetAll}>
                    Clear Filters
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
                  <span className="text-xs font-mono-spec text-[#5B635E]">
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
          <div className="w-full max-w-lg rounded-2xl border border-[#E2E4DE] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ECEEE8]">
              <div>
                <span className="text-[11px] font-mono-spec uppercase text-[#16A34A]">
                  {formatLabel(requestTarget.category)}
                </span>
                <h3 className="font-display text-lg font-bold text-[#111413] mt-0.5">{requestTarget.title}</h3>
                <div className="mt-1 flex items-center gap-2 text-xs text-[#5B635E]">
                  <StatusBadge status={requestTarget.conditionGrade} />
                  <span>Available: {requestTarget.availableQuantity} {requestTarget.unit}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                className="p-1.5 rounded-lg hover:bg-[#F7F7F4] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {reqStatus.error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {reqStatus.error}
              </div>
            )}

            {reqStatus.success ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  {reqStatus.success}
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setRequestTarget(null)}>Close</Button>
                  <Button to="/requests" variant="dark" size="sm">Track in Requests</Button>
                </div>
              </div>
            ) : (
              <form onSubmit={submitQuickRequest} className="mt-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Requested Qty ({requestTarget.unit}) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={requestTarget.availableQuantity}
                      value={reqForm.requestedQty}
                      onChange={(e) => setReqForm({ ...reqForm, requestedQty: e.target.value })}
                      required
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
                  <label className="block text-xs font-semibold mb-1">Proposed Logistics / Pickup Terms</label>
                  <input
                    type="text"
                    value={reqForm.proposedTerms}
                    onChange={(e) => setReqForm({ ...reqForm, proposedTerms: e.target.value })}
                    placeholder="e.g. Van pickup Friday morning with pallet jack"
                    className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Message to Supplier</label>
                  <textarea
                    rows={2}
                    value={reqForm.message}
                    onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })}
                    className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                  />
                </div>

                <div className="pt-2 flex justify-between items-center">
                  <Link
                    to={`/materials/${requestTarget.id}`}
                    className="text-xs font-semibold text-[#5B635E] hover:text-[#111413]"
                  >
                    Open full spec page →
                  </Link>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setRequestTarget(null)}>Cancel</Button>
                    <Button type="submit" variant="primary" size="sm" disabled={reqStatus.loading}>
                      <Send size={14} /> {reqStatus.loading ? 'Sending...' : 'Submit Request'}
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
