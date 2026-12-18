import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Package, MessageSquare, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { reportService } from '../services/reportService';
import { materialService } from '../services/materialService';
import { exchangeService } from '../services/exchangeService';
import { getErrorMessage } from '../services/api';

export default function SupplierDashboard() {
  const [summary, setSummary] = useState(null);
  const [listings, setListings] = useState([]);
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      reportService.getDashboardSummary(),
      materialService.getMyListings(),
      exchangeService.getRequests(),
    ])
      .then(([sumData, listData, reqData]) => {
        setSummary(sumData);
        setListings(listData || []);
        setRequests(reqData || []);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const m = summary?.metrics || {};

  return (
    <DashboardLayout
      title="Supplier Dashboard"
      subtitle="Monitor active reusable inventory, incoming buyer requests, and handover status"
      actions={
        <Button to="/materials/new" variant="dark" size="sm">
          <PlusCircle size={15} /> Create Listing
        </Button>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Active Listings', val: m.activeListings ?? 0 },
          { label: 'Available Stock Units', val: m.availableStockTotal ?? 0 },
          { label: 'Pending Requests', val: m.pendingRequests ?? 0 },
          { label: 'Verified Qty Exchanged', val: summary?.verifiedQuantity ?? 0, accent: true },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-xl border p-5 ${
              kpi.accent ? 'bg-[#111413] text-white border-[#111413]' : 'bg-white border-[#E2E4DE]'
            }`}
          >
            <div className={`text-[11px] font-mono-spec uppercase tracking-wider ${kpi.accent ? 'text-[#A3E635]' : 'text-[#5B635E]'}`}>
              {kpi.label}
            </div>
            <div className="font-display text-3xl font-extrabold mt-2">{loading ? '—' : kpi.val}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E2E4DE] bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold flex items-center gap-2">
              <MessageSquare size={17} className="text-[#16A34A]" /> Incoming Buyer Requests
            </h3>
            <Button to="/requests" variant="outline" size="sm">Manage All</Button>
          </div>
          {requests.length === 0 ? (
            <p className="text-sm text-[#5B635E]">No incoming requests yet.</p>
          ) : (
            <div className="space-y-3">
              {requests.slice(0, 5).map((r) => (
                <Link
                  key={r.id}
                  to="/requests"
                  className="rounded-lg border border-[#ECEEE8] p-3.5 flex items-center justify-between gap-3 hover:border-[#111413]/30 hover:bg-[#FAFAF8] transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#111413]">{r.listingTitle}</div>
                    <div className="text-xs text-[#5B635E]">
                      {r.buyerOrganization} · {r.requestedQty} {r.listingUnit}
                    </div>
                  </div>
                  <StatusBadge status={r.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E4DE] bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold flex items-center gap-2">
              <Package size={17} className="text-[#16A34A]" /> My Inventory Snapshot
            </h3>
            <Button to="/listings/manage" variant="outline" size="sm">Manage Listings</Button>
          </div>
          {listings.length === 0 ? (
            <p className="text-sm text-[#5B635E]">You have not listed any materials yet.</p>
          ) : (
            <div className="space-y-3">
              {listings.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#ECEEE8] p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <Link to={`/materials/${item.id}`} className="text-sm font-semibold text-[#111413] hover:text-[#16A34A]">
                      {item.title}
                    </Link>
                    <div className="text-xs text-[#5B635E]">
                      Available: {item.availableQuantity} / {item.quantity} {item.unit}
                    </div>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-[#E2E4DE] bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 size={21} className="text-[#16A34A]" />
          <div>
            <strong className="text-sm">Active Exchanges &amp; Handover Tracking</strong>
            <div className="text-xs text-[#5B635E]">
              {m.activeExchanges ?? 0} ongoing exchanges and {m.completedOrVerifiedExchanges ?? 0} completed/verified exchanges.
            </div>
          </div>
        </div>
        <Button to="/exchanges" variant="dark" size="sm">
          <ArrowLeftRight size={14} /> Open Exchanges
        </Button>
      </div>
    </DashboardLayout>
  );
}
