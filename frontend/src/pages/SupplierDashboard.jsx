import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PlusCircle, Package, MessageSquare, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { DashboardKpiSkeleton, TableSkeleton } from '../components/SkeletonLoader';
import ScheduleCalendar from '../components/ScheduleCalendar';
import { reportService } from '../services/reportService';
import { materialService } from '../services/materialService';
import { exchangeService } from '../services/exchangeService';
import { getErrorMessage } from '../services/api';

export default function SupplierDashboard() {
  const { t } = useTranslation();
  const [summary, setSummary] = useState(null);
  const [listings, setListings] = useState([]);
  const [requests, setRequests] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      reportService.getDashboardSummary(),
      materialService.getMyListings(),
      exchangeService.getRequests(),
      exchangeService.getExchanges(),
    ])
      .then(([sumData, listData, reqData, exData]) => {
        setSummary(sumData);
        setListings(listData || []);
        setRequests(reqData || []);
        setExchanges(exData || []);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const m = summary?.metrics || {};

  return (
    <DashboardLayout
      title={t('supplierDashboard.title')}
      subtitle={t('supplierDashboard.subtitle')}
      actions={
        <Button to="/materials/new" variant="dark" size="sm">
          <PlusCircle size={15} /> {t('supplierDashboard.newListing')}
        </Button>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</div>
      )}

      {loading ? (
        <div className="mb-6">
          <DashboardKpiSkeleton count={4} />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: t('supplierDashboard.activeListings'), val: m.activeListings ?? 0 },
            { label: t('supplierDashboard.activeExchanges'), val: m.activeExchanges ?? 0 },
            { label: t('supplierDashboard.pendingRequests'), val: m.pendingRequests ?? 0 },
            { label: t('supplierDashboard.verifiedQuantity'), val: summary?.verifiedQuantity ?? 0, accent: true },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className={`rounded-xl border p-5 ${
                kpi.accent ? 'matloop-cta-gradient text-white border-[#234E4B]' : 'bg-white dark:bg-[#1B2520] border-[#E2E3DC] dark:border-[#2D3932]'
              }`}
            >
              <div className={`text-[11px] font-mono-spec uppercase tracking-wider ${kpi.accent ? 'text-[#A8E63A]' : 'text-[#737B76] dark:text-[#A8B2AA]'}`}>
                {kpi.label}
              </div>
              <div className="font-display text-3xl font-extrabold mt-2">{kpi.val}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold flex items-center gap-2">
              <MessageSquare size={17} className="text-[#234E4B] dark:text-[#B5F36A]" /> {t('supplierDashboard.recentRequests')}
            </h3>
            <Button to="/requests" variant="outline" size="sm">{t('supplierDashboard.manageAll')}</Button>
          </div>
          {loading ? (
            <TableSkeleton rows={3} />
          ) : requests.length === 0 ? (
            <p className="text-sm text-[#737B76] dark:text-[#A8B2AA]">{t('supplierDashboard.noRequests')}</p>
          ) : (
            <div className="space-y-3">
              {requests.slice(0, 5).map((r) => (
                <Link
                  key={r.id}
                  to="/requests"
                  className="rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] p-3.5 flex items-center justify-between gap-3 hover:border-[#234E4B]/40 hover:bg-[#F5F2EC] dark:hover:bg-[#222F29] transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#171B19] dark:text-[#F2F4EF]">{r.listingTitle}</div>
                    <div className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
                      {r.buyerOrganization} · {r.requestedQty} {r.listingUnit}
                    </div>
                  </div>
                  <StatusBadge status={r.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold flex items-center gap-2">
              <Package size={17} className="text-[#234E4B] dark:text-[#B5F36A]" /> {t('supplierDashboard.listingsInventory')}
            </h3>
            <Button to="/listings/manage" variant="outline" size="sm">{t('supplierDashboard.manageListings')}</Button>
          </div>
          {loading ? (
            <TableSkeleton rows={3} />
          ) : listings.length === 0 ? (
            <p className="text-sm text-[#737B76] dark:text-[#A8B2AA]">{t('supplierDashboard.noListings')}</p>
          ) : (
            <div className="space-y-3">
              {listings.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <Link to={`/materials/${item.id}`} className="text-sm font-semibold text-[#171B19] dark:text-[#F2F4EF] hover:text-[#234E4B] dark:hover:text-[#B5F36A]">
                      {item.title}
                    </Link>
                    <div className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
                      {item.availableQuantity} {t('supplierDashboard.remainingOf')} {item.quantity} {item.unit}
                    </div>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 size={21} className="text-[#234E4B] dark:text-[#B5F36A]" />
          <div>
            <strong className="text-sm">{t('supplierDashboard.exchangesTracking')}</strong>
            <div className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
              {t('supplierDashboard.exchangesDesc')}
            </div>
          </div>
        </div>
        <Button to="/exchanges" variant="dark" size="sm">
          <ArrowLeftRight size={14} /> {t('supplierDashboard.openExchanges')}
        </Button>
      </div>

      {!loading && <ScheduleCalendar mode="supplier" exchanges={exchanges} requests={requests} />}
    </DashboardLayout>
  );
}
