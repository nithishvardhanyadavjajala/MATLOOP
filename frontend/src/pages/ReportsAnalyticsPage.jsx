import React, { useEffect, useState } from 'react';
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
import { Download, Filter, Info } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/Button';
import { reportService } from '../services/reportService';
import { getErrorMessage } from '../services/api';
import { MATERIAL_CATEGORIES, formatLabel } from '../utils/constants';

const PIE_COLORS = ['#111413', '#16A34A', '#A3E635', '#0284C7', '#D97706', '#6B7280'];

export default function ReportsAnalyticsPage() {
  const [filters, setFilters] = useState({ startDate: '', endDate: '', category: '' });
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

  const categoryData = (report?.byCategory || []).map((c) => ({
    name: formatLabel(c.category),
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
    name: formatLabel(k),
    value: v,
  }));

  return (
    <DashboardLayout
      title="Circularity Reports & Analytics"
      subtitle="Auditable database totals separating listed, requested, reserved, and verified reuse"
      actions={
        <Button variant="dark" size="sm" onClick={handleExportCsv}>
          <Download size={14} /> Export CSV
        </Button>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {report?.measurementNote && (
        <div className="mb-5 rounded-xl border border-[#D4D7D1] bg-white px-4 py-3 text-xs text-[#2C332F] flex items-center gap-2.5">
          <Info size={16} className="text-[#16A34A] shrink-0" />
          <span>{report.measurementNote}</span>
        </div>
      )}

      {/* Filter Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadReport(filters);
        }}
        className="rounded-xl border border-[#E2E4DE] bg-white p-5 mb-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold mb-1">From Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">To Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="flex-1 rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm bg-white"
            >
              <option value="">All Categories</option>
              {MATERIAL_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <Button type="submit" variant="dark" size="md">
              <Filter size={14} /> Filter
            </Button>
          </div>
        </div>
      </form>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {[
          { label: 'Listed Quantity', val: report?.totalListedQuantity ?? 0 },
          { label: 'Requested Quantity', val: report?.totalRequestedQuantity ?? 0 },
          { label: 'Reserved Quantity', val: report?.totalReservedQuantity ?? 0 },
          { label: 'Completed (Unaudited)', val: report?.totalCompletedQuantity ?? 0 },
          { label: 'Verified Exchanged Qty', val: report?.totalVerifiedQuantity ?? 0, accent: true },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-xl border p-4 ${
              kpi.accent ? 'bg-[#111413] text-white border-[#111413]' : 'bg-white border-[#E2E4DE]'
            }`}
          >
            <div className={`text-[10px] font-mono-spec uppercase tracking-wider ${kpi.accent ? 'text-[#A3E635]' : 'text-[#5B635E]'}`}>
              {kpi.label}
            </div>
            <div className="font-display text-2xl font-extrabold mt-2">{loading ? '—' : kpi.val}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="rounded-xl border border-[#E2E4DE] bg-white p-6">
          <h3 className="font-display text-base font-bold mb-4">Category-Wise Quantities</h3>
          {categoryData.length === 0 ? (
            <p className="text-sm text-[#5B635E]">No category records in this filter range.</p>
          ) : (
            <div className="w-full h-72">
              <ResponsiveContainer>
                <BarChart data={categoryData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Listed" fill="#D4D7D1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Reserved" fill="#16A34A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Verified" fill="#111413" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E4DE] bg-white p-6">
          <h3 className="font-display text-base font-bold mb-4">Exchange Status Breakdown</h3>
          {pieData.length === 0 ? (
            <p className="text-sm text-[#5B635E]">No exchanges recorded yet.</p>
          ) : (
            <div className="w-full h-72">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={95} label>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E4DE] bg-white p-6">
        <h3 className="font-display text-base font-bold mb-4">Monthly Verified Reuse &amp; Listing Activity</h3>
        {periodData.length === 0 ? (
          <p className="text-sm text-[#5B635E]">No period activity recorded yet.</p>
        ) : (
          <div className="w-full h-64">
            <ResponsiveContainer>
              <AreaChart data={periodData}>
                <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="VerifiedQty" name="Verified Quantity" stroke="#111413" fill="#A3E635" fillOpacity={0.35} />
                <Area type="monotone" dataKey="ListingsCreated" name="Listings Created" stroke="#16A34A" fill="#16A34A" fillOpacity={0.12} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
