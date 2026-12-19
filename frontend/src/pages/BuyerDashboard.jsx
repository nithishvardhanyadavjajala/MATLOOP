import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, MessageSquare, ArrowLeftRight, CalendarCheck } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { DashboardKpiSkeleton, TableSkeleton } from '../components/SkeletonLoader';
import ScheduleCalendar from '../components/ScheduleCalendar';
import { reportService } from '../services/reportService';
import { exchangeService } from '../services/exchangeService';
import { getErrorMessage } from '../services/api';
import { formatDateTime } from '../utils/constants';

export default function BuyerDashboard() {
  const { t } = useTranslation();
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
      title={t('buyerDashboard.title')}
      subtitle={t('buyerDashboard.subtitle')}
      actions={
        <Button to="/marketplace" variant="dark" size="sm">
          <Search size={15} /> {t('buyerDashboard.browseMarketplace')}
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
            { label: t('buyerDashboard.requestsSubmitted'), val: m.totalRequestsSubmitted ?? 0 },
            { label: t('buyerDashboard.acceptedReserved'), val: m.scheduledOrActivePickups ?? 0 },
            { label: t('buyerDashboard.completedVerified'), val: m.completedOrVerifiedExchanges ?? 0 },
            { label: t('buyerDashboard.verifiedAcquired'), val: summary?.verifiedQuantity ?? 0, accent: true },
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
              <MessageSquare size={17} className="text-[#234E4B] dark:text-[#B5F36A]" /> {t('buyerDashboard.myRequestsTitle')}
            </h3>
            <Button to="/requests" variant="outline" size="sm">{t('buyerDashboard.viewAll')}</Button>
          </div>
          {loading ? (
            <TableSkeleton rows={3} />
          ) : requests.length === 0 ? (
            <p className="text-sm text-[#737B76] dark:text-[#A8B2AA]">{t('buyerDashboard.noRequests')}</p>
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
                      {r.supplierOrganization} · {t('buyerDashboard.requestedLabel')} {r.requestedQty} {r.listingUnit}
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
              <CalendarCheck size={17} className="text-[#234E4B] dark:text-[#B5F36A]" /> {t('buyerDashboard.exchangesTitle')}
            </h3>
            <Button to="/exchanges" variant="outline" size="sm">{t('buyerDashboard.manageAll')}</Button>
          </div>
          {loading ? (
            <TableSkeleton rows={3} />
          ) : exchanges.length === 0 ? (
            <p className="text-sm text-[#737B76] dark:text-[#A8B2AA]">{t('buyerDashboard.noExchanges')}</p>
          ) : (
            <div className="space-y-3">
              {exchanges.slice(0, 5).map((ex) => (
                <Link
                  key={ex.id}
                  to="/exchanges"
                  className="rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] p-3.5 flex items-center justify-between gap-3 hover:border-[#234E4B]/40 hover:bg-[#F5F2EC] dark:hover:bg-[#222F29] transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#171B19] dark:text-[#F2F4EF]">
                      #{ex.id} · {ex.listingTitle}
                    </div>
                    <div className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
                      {t('buyerDashboard.reservedLabel')} {ex.agreedQty} {ex.unit} · {formatDateTime(ex.pickupSlot)}
                    </div>
                  </div>
                  <StatusBadge status={ex.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <strong className="text-sm">{t('buyerDashboard.exchangesTitle')}: {m.scheduledOrActivePickups ?? 0}</strong>
          <div className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
            {t('buyerDashboard.subtitle')}
          </div>
        </div>
        <Button to="/exchanges" variant="dark" size="sm">
          <ArrowLeftRight size={14} /> {t('buyerDashboard.manageAll')}
        </Button>
      </div>

      {!loading && <ScheduleCalendar mode="buyer" exchanges={exchanges} requests={requests} />}
    </DashboardLayout>
  );
}
