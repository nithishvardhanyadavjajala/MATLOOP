import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Download, Filter, Info, Leaf, ArrowRight } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/Button';
import { reportService } from '../services/reportService';
import { getErrorMessage } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { MATERIAL_CATEGORIES, formatLabel } from '../utils/constants';

const PIE_COLORS = ['#234E4B', '#A8E63A', '#4D9185', '#0284C7', '#D97706', '#737B76'];

export default function ReportsAnalyticsPage() {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const { user } = useAuth();
  const [filters, setFilters] = useState({ startDate: '', endDate: '', category: '', status: '' });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = (currentFilters = filters) => {
    setLoading(true);
    setError('');
    const params = {};
    if (currentFilters.startDate) params.startDate = currentFilters.startDate;
    if (currentFilters.endDate) params.endDate = currentFilters.endDate;
    if (currentFilters.category) params.category = currentFilters.category;
    if (currentFilters.status) params.status = currentFilters.status;

    reportService
      .getCircularityReport(params)
      .then((data) => setReport(data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReport();
  }, []);

  const handleExportCsv = async () => {
    try {
      const params = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.category) params.category = filters.category;

      const blob = await reportService.exportCircularityCsv(params);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'matloop-circularity-report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleExportPdf = async () => {
    try {
      const params = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.category) params.category = filters.category;
      if (filters.status) params.status = filters.status;

      const blob = await reportService.exportCircularityPdf(params);
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'matloop-circularity-report.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const categoryData = (report?.byCategory || []).map((c) => ({
    name: t(`categories.${c.category}`, { defaultValue: formatLabel(c.category) }),
    Listed: Number(c.listedQuantity),
    Reserved: Number(c.reservedQuantity),
    Completed: Number(c.completedQuantity),
    Verified: Number(c.verifiedQuantity),
  }));

  const periodData = (report?.byPeriod || []).map((p) => ({
    period: p.period,
    VerifiedQty: Number(p.verifiedQuantity),
    ListingsCreated: p.listingsCreated,
  }));

  const pieData = Object.entries(report?.exchangeStatusBreakdown || {}).map(([k, v]) => ({
    name: t(`statuses.${k}`, { defaultValue: formatLabel(k) }),
    value: v,
  }));

  const isZeroActivity =
    !loading &&
    report &&
    Number(report.totalListings || 0) === 0 &&
    Number(report.totalListedQuantity || 0) === 0 &&
    Number(report.totalRequestedQuantity || 0) === 0 &&
    Number(report.totalVerifiedQuantity || 0) === 0 &&
    Number(report.totalExchanges || 0) === 0;

  const axisTickColor = isDark ? '#A8B2AA' : '#737B76';
  const tooltipStyle = isDark
    ? { backgroundColor: '#1B2520', borderColor: '#2D3932', color: '#F2F4EF', borderRadius: 10 }
    : { backgroundColor: '#FFFFFF', borderColor: '#E2E3DC', color: '#171B19', borderRadius: 10 };

  return (
    <DashboardLayout
      title={t('reports.title')}
      subtitle={t('reports.subtitle')}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download size={14} /> {t('common.exportCsv')}
          </Button>
          <Button variant="dark" size="sm" onClick={handleExportPdf}>
            <Download size={14} /> {t('common.exportPdf')}
          </Button>
        </div>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</div>
      )}

      {report?.measurementNote && (
        <div className="mb-5 rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] px-4 py-3 text-xs text-[#737B76] dark:text-[#A8B2AA] flex items-center gap-2.5">
          <Info size={16} className="text-[#234E4B] dark:text-[#B5F36A] shrink-0" />
          <span>{report.measurementNote}</span>
        </div>
      )}

      {/* Filter Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadReport(filters);
        }}
        className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-5 mb-6"
      >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold mb-1">{t('reports.fromDate')}</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('reports.toDate')}</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('marketplace.category')}</label>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
              >
                <option value="">{t('reportsExtra.allCategories')}</option>
                {MATERIAL_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {t(`categories.${c.value}`, { defaultValue: c.label })}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="flex-1 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
              >
                <option value="">{t('reportsExtra.allStatuses')}</option>
                <option value="VERIFIED">{t('statuses.VERIFIED')}</option>
                <option value="COMPLETED">{t('statuses.COMPLETED')}</option>
                <option value="DISPUTED">{t('statuses.DISPUTED')}</option>
                <option value="SCHEDULED">{t('statuses.SCHEDULED')}</option>
                <option value="RESERVED">{t('statuses.RESERVED')}</option>
              </select>
              <Button type="submit" variant="dark" size="md">
                <Filter size={14} /> {t('common.filter')}
              </Button>
            </div>
          </div>
      </form>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {[
          { label: t('reports.listedQty'), val: report?.totalListedQuantity ?? 0 },
          { label: t('reports.requestedQty'), val: report?.totalRequestedQuantity ?? 0 },
          { label: t('reports.acceptedQty'), val: report?.totalAcceptedQuantity ?? 0 },
          { label: t('reports.reservedQty'), val: report?.totalReservedQuantity ?? 0 },
          { label: t('reports.completedQty'), val: report?.totalCompletedQuantity ?? 0 },
          { label: t('reports.verifiedQty'), val: report?.totalVerifiedQuantity ?? 0, accent: true },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-xl border p-4 ${
              kpi.accent
                ? 'matloop-cta-gradient text-white border-[#234E4B]'
                : 'bg-white dark:bg-[#1B2520] border-[#E2E3DC] dark:border-[#2D3932]'
            }`}
          >
            <div
              className={`text-[10px] font-mono-spec uppercase tracking-wider ${
                kpi.accent ? 'text-[#A8E63A]' : 'text-[#737B76] dark:text-[#A8B2AA]'
              }`}
            >
              {kpi.label}
            </div>
            <div className="font-display text-2xl font-extrabold mt-2">{loading ? '—' : kpi.val}</div>
          </div>
        ))}
      </div>

      {isZeroActivity && (
        <div className="mb-6 rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#234E4B] text-[#A8E63A] flex items-center justify-center mx-auto mb-4">
            <Leaf size={22} />
          </div>
          <h3 className="font-display text-xl font-extrabold">{t('reports.emptyTitle')}</h3>
          <p className="text-sm text-[#737B76] dark:text-[#A8B2AA] max-w-lg mx-auto mt-2">
            {t('reportsExtra.emptyDesc')}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button to="/marketplace" variant="outline" size="md">
              {t('reports.emptyExplore')} <ArrowRight size={14} />
            </Button>
            {user?.role !== 'NETWORK_VERIFIER' && (
              <Button to="/materials/new" variant="dark" size="md">
                {t('reports.emptyList')}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6">
          <h3 className="font-display text-base font-bold mb-4">{t('reports.catChart')}</h3>
          {categoryData.length === 0 ? (
            <p className="text-sm text-[#737B76] dark:text-[#A8B2AA]">{t('reportsExtra.noCatData')}</p>
          ) : (
            <div className="w-full h-72">
              <ResponsiveContainer>
                <BarChart data={categoryData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: axisTickColor }} />
                  <YAxis tick={{ fontSize: 11, fill: axisTickColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                  <Bar dataKey="Listed" name={t('reportsExtra.seriesListed')} fill={isDark ? '#2D3932' : '#ECEAE3'} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Reserved" name={t('reportsExtra.seriesReserved')} fill={isDark ? '#B5F36A' : '#A8E63A'} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Verified" name={t('reportsExtra.seriesVerified')} fill={isDark ? '#4D9185' : '#234E4B'} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6">
          <h3 className="font-display text-base font-bold mb-4">{t('reports.statusChart')}</h3>
          {pieData.length === 0 ? (
            <p className="text-sm text-[#737B76] dark:text-[#A8B2AA]">{t('reportsExtra.noExchangeData')}</p>
          ) : (
            <div className="w-full h-72">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={95} label>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6">
        <h3 className="font-display text-base font-bold mb-4">{t('reports.periodChart')}</h3>
        {periodData.length === 0 ? (
          <p className="text-sm text-[#737B76] dark:text-[#A8B2AA]">{t('reportsExtra.noPeriodData')}</p>
        ) : (
          <div className="w-full h-64">
            <ResponsiveContainer>
              <AreaChart data={periodData}>
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: axisTickColor }} />
                <YAxis tick={{ fontSize: 12, fill: axisTickColor }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Area type="monotone" dataKey="VerifiedQty" name={t('reportsExtra.seriesVerifiedName')} stroke="#4D9185" fill="#A8E63A" fillOpacity={0.35} />
                <Area type="monotone" dataKey="ListingsCreated" name={t('reportsExtra.seriesListingsCreated')} stroke="#234E4B" fill="#4D9185" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
