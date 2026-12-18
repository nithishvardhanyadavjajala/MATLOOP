import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MessageSquare, ArrowLeftRight, CalendarCheck } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { reportService } from '../services/reportService';
import { exchangeService } from '../services/exchangeService';
import { getErrorMessage } from '../services/api';
import { formatDateTime } from '../utils/constants';

export default function BuyerDashboard() {
  const [summary, setSummary] = useState(null);
  const [requests, setRequests] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      reportService.getDashboardSummary(),
      exchangeService.getRequests(),
      exchangeService.getExchanges(),
    ])
      .then(([sumData, reqData, exData]) => {
        setSummary(sumData);
        setRequests(reqData || []);
        setExchanges(exData || []);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const m = summary?.metrics || {};

  return (
    <DashboardLayout
      title="Buyer Dashboard"
      subtitle="Browse reusable inventory, respond to counter-offers, and schedule collection"
      actions={
        <Button to="/marketplace" variant="dark" size="sm">
          <Search size={15} /> Browse Marketplace
        </Button>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Marketplace Listings', val: m.availableMarketplaceListings ?? 0 },
          { label: 'My Submitted Requests', val: m.totalRequestsSubmitted ?? 0 },
          { label: 'Counter-Offers Awaiting', val: m.counterOffersAwaitingReply ?? 0 },
          { label: 'Verified Qty Collected', val: summary?.verifiedQuantity ?? 0, accent: true },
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
              <MessageSquare size={17} className="text-[#16A34A]" /> My Requests &amp; Quotes
            </h3>
            <Button to="/requests" variant="outline" size="sm">Open Requests</Button>
          </div>
          {requests.length === 0 ? (
            <p className="text-sm text-[#5B635E]">No requests submitted yet.</p>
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
                      {r.supplierOrganization} · {r.requestedQty} {r.listingUnit}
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
              <CalendarCheck size={17} className="text-[#16A34A]" /> Accepted &amp; Scheduled Exchanges
            </h3>
            <Button to="/exchanges" variant="outline" size="sm">Manage Exchanges</Button>
          </div>
          {exchanges.length === 0 ? (
            <p className="text-sm text-[#5B635E]">No accepted exchanges yet.</p>
          ) : (
            <div className="space-y-3">
              {exchanges.slice(0, 5).map((ex) => (
                <Link
                  key={ex.id}
                  to="/exchanges"
                  className="rounded-lg border border-[#ECEEE8] p-3.5 flex items-center justify-between gap-3 hover:border-[#111413]/30 hover:bg-[#FAFAF8] transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#111413]">
                      #{ex.id} · {ex.listingTitle}
                    </div>
                    <div className="text-xs text-[#5B635E]">
                      {ex.agreedQty} {ex.unit} · Pickup: {formatDateTime(ex.pickupSlot)}
                    </div>
                  </div>
                  <StatusBadge status={ex.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-[#E2E4DE] bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <strong className="text-sm">Scheduled / Active Pickups: {m.scheduledOrActivePickups ?? 0}</strong>
          <div className="text-xs text-[#5B635E]">
            Schedule collection slots and confirm receipt when material handover completes.
          </div>
        </div>
        <Button to="/exchanges" variant="dark" size="sm">
          <ArrowLeftRight size={14} /> Go to Exchanges
        </Button>
      </div>
    </DashboardLayout>
  );
}
