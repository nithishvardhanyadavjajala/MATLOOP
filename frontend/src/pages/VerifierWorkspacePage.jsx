import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Flag,
  CheckCircle2,
  Activity,
  History,
  LayoutDashboard,
  RefreshCw,
  Mail,
  Send,
  AlertTriangle,
  Database,
  Server,
  HardDrive,
  CreditCard,
  Clock,
  Eye,
  X,
  Search,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { DashboardKpiSkeleton, TableSkeleton } from '../components/SkeletonLoader';
import { reportService } from '../services/reportService';
import { exchangeService } from '../services/exchangeService';
import api, { getErrorMessage } from '../services/api';
import { formatDateTime } from '../utils/constants';

const TABS = [
  { id: 'overview', key: 'verifier.tabOverview', icon: LayoutDashboard },
  { id: 'flags', key: 'verifier.tabFlags', icon: Flag },
  { id: 'verifications', key: 'verifier.tabVerifications', icon: CheckCircle2 },
  { id: 'health', key: 'verifier.tabHealth', icon: Activity },
  { id: 'audit', key: 'verifier.tabAudit', icon: History },
];

export default function VerifierWorkspacePage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(
    TABS.some((tab) => tab.id === initialTab) ? initialTab : 'overview'
  );

  const [summary, setSummary] = useState(null);
  const [flags, setFlags] = useState([]);
  const [flagFilter, setFlagFilter] = useState('ALL');
  const [exchanges, setExchanges] = useState([]);
  const [directExchanges, setDirectExchanges] = useState([]);
  const [health, setHealth] = useState(null);
  const [auditData, setAuditData] = useState({ logs: { content: [], page: 0, totalPages: 0, totalElements: 0 } });

  const [auditFilters, setAuditFilters] = useState({
    action: '',
    resourceType: '',
    search: '',
    startDate: '',
    endDate: '',
    page: 0,
  });

  const [testEmailInput, setTestEmailInput] = useState('');
  const [smtpTesting, setSmtpTesting] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState(null);

  const [flagModal, setFlagModal] = useState(null);
  const [flagForm, setFlagForm] = useState({ decision: 'APPROVE_LISTING', resolutionNotes: '' });

  const [verifyModal, setVerifyModal] = useState(null); // { kind: 'EXCHANGE' | 'DIRECT', item }
  const [verifyForm, setVerifyForm] = useState({ decision: 'VERIFIED', verifiedQty: '', notes: '' });

  const [intimateModal, setIntimateModal] = useState(null);
  const [intimateForm, setIntimateForm] = useState({
    requestedResolution: 'EXCHANGE_OR_REFUND',
    message: 'Please resolve the buyer dispute by offering a replacement exchange or refund within 24 hours. Failure to respond results in a warning at 24h, a 1-month selling ban with suspended listings at 48h, and permanent account blacklisting with management refund at 7 days.',
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const switchTab = (id) => {
    setActiveTab(id);
    setSearchParams({ tab: id });
  };

  const loadWorkspace = async (probeSmtp = false) => {
    setLoading(true);
    setError('');
    try {
      const [sum, fl, ex, dx, hl, aud] = await Promise.all([
        reportService.getDashboardSummary(),
        exchangeService.getFlags(),
        exchangeService.getExchanges(),
        exchangeService.getDirectExchanges(),
        exchangeService.getVerifierHealth(probeSmtp),
        exchangeService.getVerifierAuditHistory({ ...auditFilters, size: 15 }),
      ]);
      setSummary(sum);
      setFlags(fl || []);
      setExchanges(ex || []);
      setDirectExchanges(dx || []);
      setHealth(hl);
      setAuditData(aud || { logs: { content: [], page: 0, totalPages: 0, totalElements: 0 } });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const loadAuditOnly = async (nextFilters = auditFilters) => {
    setError('');
    try {
      const aud = await exchangeService.getVerifierAuditHistory({ ...nextFilters, size: 15 });
      setAuditData(aud);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    loadWorkspace(false);
  }, []);

  const handleReviewFlagSubmit = async (e) => {
    e.preventDefault();
    if (!flagModal || submitting) return;
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      await exchangeService.reviewFlag(flagModal.id, flagForm);
      setFeedback(`Moderation decision (${flagForm.decision}) recorded for Flag #${flagModal.id}.`);
      setFlagModal(null);
      await loadWorkspace(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!verifyModal || submitting) return;
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      if (verifyModal.kind === 'DIRECT') {
        await exchangeService.verifyDirectExchange(verifyModal.item.id, {
          decision: verifyForm.decision,
          verifiedQty: Number(verifyModal.item.offeredQty || 1),
          notes: verifyForm.notes,
        });
        setFeedback(`Direct Exchange DX-${verifyModal.item.id} updated (${verifyForm.decision}).`);
      } else {
        await exchangeService.verifyExchange(verifyModal.item.id, {
          decision: verifyForm.decision,
          verifiedQty: Number(verifyForm.verifiedQty || verifyModal.item.agreedQty),
          notes: verifyForm.notes,
        });
        setFeedback(`Exchange EX-${verifyModal.item.id} verification recorded (${verifyForm.decision}).`);
      }
      setVerifyModal(null);
      await loadWorkspace(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenProof = async (proofUrl) => {
    try {
      const cleanPath = proofUrl.startsWith('/api') ? proofUrl.slice(4) : proofUrl;
      const res = await api.get(cleanPath, { responseType: 'blob' });
      window.open(window.URL.createObjectURL(res.data), '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleRunSmtpTest = async (e) => {
    e.preventDefault();
    setSmtpTesting(true);
    setError('');
    try {
      const res = await exchangeService.testVerifierSmtp(testEmailInput.trim());
      setSmtpTestResult(res);
      await loadWorkspace(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSmtpTesting(false);
    }
  };

  const visibleFlags = flags.filter((f) => flagFilter === 'ALL' || f.status === flagFilter);
  const pendingExchanges = exchanges.filter((e) => e.status === 'COMPLETED' || e.status === 'DISPUTED');
  const pendingDirect = directExchanges.filter((d) => d.status === 'COMPLETED' || d.status === 'DISPUTED');
  const auditLogsPage = auditData?.logs || { content: [], page: 0, totalPages: 0, totalElements: 0 };

  const statusPillClass = (val = '') => {
    if (val.startsWith('Operational')) return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800';
    if (val.startsWith('Degraded')) return 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800';
    if (val.startsWith('Unavailable')) return 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900';
    return 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700';
  };

  return (
    <DashboardLayout
      title={t('verifier.title')}
      subtitle={t('verifier.subtitle')}
      actions={
        <Button variant="outline" size="sm" onClick={() => loadWorkspace(activeTab === 'health')}>
          <RefreshCw size={14} /> {t('common.refresh')}
        </Button>
      }
    >
      {/* Unified Workspace Tab Bar */}
      <div className="flex flex-wrap gap-1.5 mb-6 border-b border-[#E2E3DC] dark:border-[#2D3932] pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold border transition-all cursor-pointer ${
                active
                  ? 'bg-[#234E4B] text-[#A8E63A] border-[#234E4B] dark:bg-[#4D9185] dark:text-[#101513] dark:border-[#4D9185] shadow-xs'
                  : 'bg-white dark:bg-[#1B2520] text-[#737B76] dark:text-[#A8B2AA] border-[#E2E3DC] dark:border-[#2D3932] hover:border-[#234E4B] dark:hover:border-[#4D9185]'
              }`}
            >
              <Icon size={14} />
              <span>{t(tab.key)}</span>
              {tab.id === 'flags' && flags.filter((f) => f.status === 'OPEN' || f.status === 'UNDER_REVIEW').length > 0 && (
                <span className="rounded-full bg-[#A8E63A] text-[#171B19] px-1.5 py-0.2 text-[10px] font-bold">
                  {flags.filter((f) => f.status === 'OPEN' || f.status === 'UNDER_REVIEW').length}
                </span>
              )}
              {tab.id === 'verifications' && pendingExchanges.length + pendingDirect.length > 0 && (
                <span className="rounded-full bg-amber-300 text-[#171B19] px-1.5 py-0.2 text-[10px] font-bold">
                  {pendingExchanges.length + pendingDirect.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertTriangle size={16} /> <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="mb-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 size={16} /> <span>{feedback}</span>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {loading ? (
            <DashboardKpiSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: t('verifier.openFlags'), val: summary?.metrics?.openFlaggedListings ?? 0, tab: 'flags' },
                { label: t('verifier.awaitingVerification'), val: (summary?.metrics?.awaitingVerification ?? 0) + pendingDirect.length, tab: 'verifications' },
                { label: t('verifier.disputedExchanges'), val: summary?.metrics?.disputedExchanges ?? 0, tab: 'verifications' },
                { label: t('verifier.verifiedQuantity'), val: summary?.verifiedExchangedQuantity ?? 0, tab: 'audit', accent: true },
              ].map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => switchTab(card.tab)}
                  className={`text-left rounded-2xl border p-5 transition-all cursor-pointer ${
                    card.accent
                      ? 'matloop-cta-gradient text-white border-[#234E4B]'
                      : 'bg-white dark:bg-[#1B2520] border-[#E2E3DC] dark:border-[#2D3932] hover:border-[#234E4B]'
                  }`}
                >
                  <div className={`text-[11px] font-mono-spec uppercase tracking-wider ${card.accent ? 'text-[#A8E63A]' : 'text-[#737B76] dark:text-[#A8B2AA]'}`}>
                    {card.label}
                  </div>
                  <div className="font-display text-3xl font-extrabold mt-2">{card.val}</div>
                </button>
              ))}
            </div>
          )}

          {/* Quick Governance & Health Snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-bold">{t('verifier.tabFlags')}</h3>
                <Button variant="outline" size="sm" onClick={() => switchTab('flags')}>
                  {t('workspace.viewAll')}
                </Button>
              </div>
              {flags.filter((f) => f.status === 'OPEN' || f.status === 'UNDER_REVIEW').length === 0 ? (
                <p className="text-xs text-[#737B76] dark:text-[#A8B2AA]">{t('common.noRecords')}</p>
              ) : (
                <div className="space-y-2.5">
                  {flags
                    .filter((f) => f.status === 'OPEN' || f.status === 'UNDER_REVIEW')
                    .slice(0, 4)
                    .map((f) => (
                      <div
                        key={f.id}
                        onClick={() => {
                          setFlagModal(f);
                          setFlagForm({
                            decision: f.status === 'OPEN' ? 'APPROVE_LISTING' : 'APPROVE_LISTING',
                            resolutionNotes: '',
                          });
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setFlagModal(f);
                            setFlagForm({ decision: 'APPROVE_LISTING', resolutionNotes: '' });
                          }
                        }}
                        className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] p-3 flex items-center justify-between gap-3 hover:border-[#234E4B] dark:hover:border-[#4D9185] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-sm truncate">{f.listingTitle}</div>
                          <div className="text-xs text-[#737B76] dark:text-[#A8B2AA] truncate">
                            {f.supplierOrganization} · {f.reason}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusBadge status={f.status} />
                          <span className="rounded-lg bg-[#234E4B] text-[#A8E63A] px-2.5 py-1 text-[11px] font-semibold">
                            {t('verifier.reviewFlag')}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-bold">{t('verifier.tabHealth')}</h3>
                <Button variant="outline" size="sm" onClick={() => switchTab('health')}>
                  {t('verifier.probeSmtp')}
                </Button>
              </div>
              {health?.subsystems ? (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {Object.entries(health.subsystems).map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] p-3 flex items-center justify-between gap-2">
                      <span className="font-semibold capitalize">{k}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPillClass(String(v))}`}>
                        {String(v)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#737B76] dark:text-[#A8B2AA]">{t('common.loading')}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FLAGGED LISTINGS */}
      {activeTab === 'flags' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'OPEN', 'UNDER_REVIEW', 'APPROVED_LISTING', 'REJECTED_LISTING'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFlagFilter(st)}
                className={`rounded-full px-3 py-1 text-xs font-semibold border cursor-pointer ${
                  flagFilter === st
                    ? 'bg-[#234E4B] text-[#A8E63A] border-[#234E4B]'
                    : 'bg-white dark:bg-[#1B2520] text-[#737B76] dark:text-[#A8B2AA] border-[#E2E3DC] dark:border-[#2D3932]'
                }`}
              >
                {st === 'ALL' ? t('common.all') : t(`statuses.${st}`, st)}
              </button>
            ))}
          </div>

          {loading ? (
            <TableSkeleton rows={5} />
          ) : visibleFlags.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-10 text-center text-sm text-[#737B76] dark:text-[#A8B2AA]">
              {t('common.noRecords')}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleFlags.map((f) => (
                <div
                  key={f.id}
                  className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-spec text-xs text-[#737B76] dark:text-[#A8B2AA]">FLG-{f.id}</span>
                      <StatusBadge status={f.status} />
                      <StatusBadge status={f.listingStatus} />
                    </div>
                    <h4 className="font-display text-base font-bold">{f.listingTitle}</h4>
                    <div className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
                      Supplier: <strong>{f.supplierOrganization}</strong> · Reason: <strong>{f.reason}</strong> · Reported {formatDateTime(f.createdAt)}
                    </div>
                    <p className="text-xs text-[#4A524D] dark:text-[#D5DCD6]">{f.description}</p>
                    {f.resolutionNotes && (
                      <div className="text-xs text-[#234E4B] dark:text-[#B5F36A] font-medium">
                        Verifier notes: {f.resolutionNotes}
                      </div>
                    )}
                  </div>
                  <div className="shrink-0 flex gap-2">
                    {(f.status === 'OPEN' || f.status === 'UNDER_REVIEW') && (
                      <Button
                        variant="dark"
                        size="sm"
                        onClick={() => {
                          setFlagForm({ decision: 'APPROVE_LISTING', resolutionNotes: '' });
                          setFlagModal(f);
                        }}
                      >
                        {t('verifier.reviewFlag')}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: COMPLETED & DISPUTED EXCHANGES + DIRECT EXCHANGES */}
      {activeTab === 'verifications' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold">Standard Exchanges &amp; Disputes Requiring Review</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  setError('');
                  try {
                    const res = await exchangeService.runDisputeSla();
                    setFeedback(`Dispute SLA check completed (${res.escalatedCount} escalations applied).`);
                    loadWorkspace(false);
                  } catch (err) {
                    setError(getErrorMessage(err));
                  }
                }}
              >
                <Clock size={14} /> Run Dispute SLA Check (24h / 48h / 7d)
              </Button>
            </div>
            {loading ? (
              <TableSkeleton rows={4} />
            ) : pendingExchanges.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-8 text-center text-sm text-[#737B76] dark:text-[#A8B2AA]">
                {t('common.noRecords')}
              </div>
            ) : (
              pendingExchanges.map((ex) => (
                <div key={ex.id} className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-spec text-xs text-[#737B76] dark:text-[#A8B2AA]">EX-{ex.id}</span>
                        <StatusBadge status={ex.status} />
                        {ex.trackingStatus && <StatusBadge status={ex.trackingStatus} />}
                        {ex.disputeEscalationLevel > 0 && (
                          <span className="rounded-full bg-red-700 text-white px-2 py-0.5 text-[10px] font-mono-spec font-semibold">
                            {ex.disputeEscalationLevel === 1
                              ? '24h Warning'
                              : ex.disputeEscalationLevel === 2
                              ? '48h 1-Month Ban'
                              : '7d Blacklisted'}
                          </span>
                        )}
                      </div>
                      <h4 className="font-display text-base font-bold mt-1">{ex.listingTitle}</h4>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {ex.status === 'DISPUTED' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIntimateModal(ex)}
                          >
                            <Mail size={14} /> Intimate Supplier
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={async () => {
                              if (!window.confirm(`Issue management refund & close Exchange #${ex.id}?`)) return;
                              setError('');
                              try {
                                await exchangeService.issueManagementRefund(ex.id, 'Verifier issued management refund after dispute review.');
                                setFeedback(`Management refund issued for EX-${ex.id}.`);
                                loadWorkspace(false);
                              } catch (err) {
                                setError(getErrorMessage(err));
                              }
                            }}
                          >
                            Management Refund
                          </Button>
                        </>
                      )}
                      <Button
                        variant="dark"
                        size="sm"
                        onClick={() => {
                          setVerifyForm({
                            decision: ex.status === 'DISPUTED' ? 'DISPUTE_RESOLVED' : 'VERIFIED',
                            verifiedQty: String(ex.buyerConfirmedQty || ex.agreedQty),
                            notes: '',
                          });
                          setVerifyModal({ kind: 'EXCHANGE', item: ex });
                        }}
                      >
                        <ShieldCheck size={14} /> {ex.status === 'DISPUTED' ? t('verifier.resolveDispute') : t('verifier.verifyExchange')}
                      </Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-[#F5F2EC] dark:bg-[#151D1A] rounded-xl p-3">
                    <div><span className="text-[#737B76] dark:text-[#A8B2AA] block">Supplier Org</span><strong>{ex.supplierOrganization || ex.supplierName}</strong></div>
                    <div><span className="text-[#737B76] dark:text-[#A8B2AA] block">Buyer Org</span><strong>{ex.buyerOrganization || ex.buyerName}</strong></div>
                    <div><span className="text-[#737B76] dark:text-[#A8B2AA] block">Agreed / Supplier / Buyer Qty</span><strong className="font-mono-spec">{ex.agreedQty} / {ex.supplierConfirmedQty ?? '—'} / {ex.buyerConfirmedQty ?? '—'} {ex.unit}</strong></div>
                    <div><span className="text-[#737B76] dark:text-[#A8B2AA] block">Completed / Raised</span><strong>{ex.completedAt ? formatDateTime(ex.completedAt) : (ex.disputeRaisedAt ? formatDateTime(ex.disputeRaisedAt) : '—')}</strong></div>
                  </div>
                  {(ex.disputeReason || ex.disputePhotoUrl || ex.verifierIntimationMessage || ex.supplierDisputeResponse) && (
                    <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/25 p-3.5 space-y-2 text-xs">
                      {ex.disputeReason && (
                        <div>
                          <strong>Buyer Dispute Reason:</strong> {ex.disputeReason}
                          {ex.disputeNotes ? ` — ${ex.disputeNotes}` : ''}
                        </div>
                      )}
                      {ex.disputePhotoUrl && (
                        <div>
                          <span className="text-[#737B76] dark:text-[#A8B2AA] block mb-1">Buyer Uploaded Photo:</span>
                          <img
                            src={ex.disputePhotoUrl}
                            alt="Dispute evidence"
                            className="h-28 w-44 object-cover rounded-lg border border-[#E2E3DC] dark:border-[#2D3932]"
                          />
                        </div>
                      )}
                      {ex.verifierIntimationMessage && (
                        <div className="text-amber-900 dark:text-amber-200">
                          <strong>Verifier Intimated Supplier ({ex.verifierRequestedResolution}) at {formatDateTime(ex.verifierIntimatedAt)}:</strong>{' '}
                          {ex.verifierIntimationMessage}
                        </div>
                      )}
                      {ex.supplierDisputeResponse && (
                        <div className="text-emerald-900 dark:text-emerald-200">
                          <strong>Supplier Response ({ex.supplierDisputeAction}) at {formatDateTime(ex.supplierRespondedAt)}:</strong>{' '}
                          {ex.supplierDisputeResponse}
                        </div>
                      )}
                    </div>
                  )}
                  {ex.handoverProof?.notes && !ex.disputeReason && (
                    <div className="text-xs text-[#737B76] dark:text-[#A8B2AA] whitespace-pre-line">
                      Discrepancy / Handover Notes: {ex.handoverProof.notes}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-base font-bold">Direct Exchanges Awaiting Verification / Dispute Resolution</h3>
            {pendingDirect.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 text-center text-xs text-[#737B76] dark:text-[#A8B2AA]">
                {t('common.noRecords')}
              </div>
            ) : (
              pendingDirect.map((dx) => (
                <div key={dx.id} className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-spec text-xs">DX-{dx.id}</span>
                      <StatusBadge status={dx.status} />
                    </div>
                    <div className="text-sm font-bold">
                      {dx.initiatorOrg} ({dx.offeredQty} {dx.offeredUnit} {dx.offeredMaterialTitle}) ↔ {dx.receiverOrg} ({dx.requestedQty} {dx.requestedUnit} {dx.requestedMaterialTitle})
                    </div>
                    {dx.disputeNotes && <div className="text-xs text-red-600 dark:text-red-400">Dispute: {dx.disputeNotes}</div>}
                  </div>
                  <Button
                    variant="dark"
                    size="sm"
                    onClick={() => {
                      setVerifyForm({
                        decision: dx.status === 'DISPUTED' ? 'DISPUTE_RESOLVED' : 'VERIFIED',
                        verifiedQty: String(dx.offeredQty),
                        notes: '',
                      });
                      setVerifyModal({ kind: 'DIRECT', item: dx });
                    }}
                  >
                    <ShieldCheck size={14} /> {t('verifier.verifyExchange')}
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SYSTEM HEALTH & LIVE SMTP DIAGNOSTIC */}
      {activeTab === 'health' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Database', status: health?.subsystems?.database, icon: Database },
              { label: 'SMTP Mailer', status: health?.subsystems?.smtp, icon: Mail },
              { label: 'Scheduler', status: health?.subsystems?.scheduler, icon: Clock },
              { label: 'Storage & Stripe', status: `${health?.subsystems?.storage || '—'} · ${health?.subsystems?.payments || '—'}`, icon: Server },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#737B76] dark:text-[#A8B2AA]">
                    <span className="font-semibold">{item.label}</span>
                    <Icon size={16} className="text-[#234E4B] dark:text-[#B5F36A]" />
                  </div>
                  <div className="text-sm font-bold">{item.status || t('common.loading')}</div>
                </div>
              );
            })}
          </div>

          {health?.emailOutbox && (
            <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-display text-base font-bold">Email Outbox &amp; Scheduler Backlog</h3>
                  <p className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
                    SMTP Host: {health.emailOutbox.smtpHost}:{health.emailOutbox.smtpPort} · Sender: {health.emailOutbox.senderMasked || 'Not set'} · Storage Files: {health.storedFilesCount ?? 0}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => loadWorkspace(true)}>
                  <Activity size={14} /> {t('verifier.probeSmtp')}
                </Button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center text-xs">
                {[
                  ['PENDING', health.emailOutbox.pendingCount],
                  ['PROCESSING', health.emailOutbox.processingCount],
                  ['SENT', health.emailOutbox.sentCount],
                  ['FAILED', health.emailOutbox.failedCount],
                  ['SKIPPED', health.emailOutbox.skippedCount],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] p-3">
                    <div className="font-mono-spec text-[10px] text-[#737B76] dark:text-[#A8B2AA]">{k}</div>
                    <div className="font-display text-xl font-extrabold mt-1">{v}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Administrative Live Test Email Form */}
          <form onSubmit={handleRunSmtpTest} className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 space-y-4">
            <h3 className="font-display text-base font-bold flex items-center gap-2">
              <Mail size={16} className="text-[#234E4B] dark:text-[#B5F36A]" /> {t('verifier.smtpTestTitle')}
            </h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                value={testEmailInput}
                onChange={(e) => setTestEmailInput(e.target.value)}
                placeholder="Optional recipient email (defaults to verifier account email)"
                className="flex-1 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3.5 py-2 text-sm outline-none focus:border-[#234E4B]"
              />
              <Button type="submit" variant="dark" disabled={smtpTesting}>
                <Send size={14} /> {smtpTesting ? t('common.loading') : t('verifier.smtpTestButton')}
              </Button>
            </div>

            {(smtpTestResult || health?.smtpDiagnostics) && (
              <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] p-4 text-xs space-y-1.5">
                {Object.entries(smtpTestResult || health.smtpDiagnostics).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-[#E2E3DC]/60 dark:border-[#2D3932]/60 pb-1 last:border-0">
                    <span className="font-mono-spec text-[#737B76] dark:text-[#A8B2AA]">{k}</span>
                    <strong className="text-right break-all">{v === null || v === undefined ? '—' : String(v)}</strong>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {/* TAB 5: PAGINATED & FILTERED AUDIT HISTORY */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const next = { ...auditFilters, page: 0 };
              setAuditFilters(next);
              loadAuditOnly(next);
            }}
            className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold mb-1">{t('common.search')}</label>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737B76]" />
                <input
                  value={auditFilters.search}
                  onChange={(e) => setAuditFilters({ ...auditFilters, search: e.target.value })}
                  placeholder={t('verifier.auditSearchPlaceholder')}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] pl-8 pr-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">{t('verifier.auditFilterType')}</label>
              <select
                value={auditFilters.resourceType}
                onChange={(e) => setAuditFilters({ ...auditFilters, resourceType: e.target.value })}
                className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-xs"
              >
                <option value="">{t('common.all')}</option>
                <option value="EXCHANGE">EXCHANGE</option>
                <option value="DIRECT_EXCHANGE">DIRECT_EXCHANGE</option>
                <option value="LISTING_FLAG">LISTING_FLAG</option>
                <option value="LISTING">LISTING</option>
                <option value="MATERIAL_REQUEST">MATERIAL_REQUEST</option>
                <option value="USER">USER</option>
                <option value="SYSTEM">SYSTEM</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">{t('reports.fromDate')}</label>
              <input
                type="date"
                value={auditFilters.startDate}
                onChange={(e) => setAuditFilters({ ...auditFilters, startDate: e.target.value })}
                className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-xs"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" variant="dark" size="sm" className="flex-1">
                {t('common.filter')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const reset = { action: '', resourceType: '', search: '', startDate: '', endDate: '', page: 0 };
                  setAuditFilters(reset);
                  loadAuditOnly(reset);
                }}
              >
                {t('common.reset')}
              </Button>
            </div>
          </form>

          <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] text-[#737B76] dark:text-[#A8B2AA] font-mono-spec uppercase">
                <tr>
                  <th className="p-3.5">Ref / Resource</th>
                  <th className="p-3.5">Actor</th>
                  <th className="p-3.5">Action</th>
                  <th className="p-3.5">Transition</th>
                  <th className="p-3.5">Reason / Details</th>
                  <th className="p-3.5">Timestamp (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E3DC] dark:divide-[#2D3932]">
                {auditLogsPage.content.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-[#737B76] dark:text-[#A8B2AA]">
                      {t('common.noRecords')}
                    </td>
                  </tr>
                ) : (
                  auditLogsPage.content.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F5F2EC]/60 dark:hover:bg-[#222F29]/40">
                      <td className="p-3.5 font-mono-spec">
                        <strong>{row.referenceCode || `${row.resourceType}-${row.resourceId || ''}`}</strong>
                        <div className="text-[10px] text-[#737B76] dark:text-[#A8B2AA]">{row.resourceType}</div>
                      </td>
                      <td className="p-3.5">
                        <div>{row.actorEmail || 'SYSTEM'}</div>
                        <div className="text-[10px] text-[#737B76] dark:text-[#A8B2AA]">{row.actorRole}</div>
                      </td>
                      <td className="p-3.5 font-semibold">{row.action}</td>
                      <td className="p-3.5 font-mono-spec">
                        {row.previousState ? `${row.previousState} → ` : ''}{row.newState || '—'}
                      </td>
                      <td className="p-3.5 max-w-xs truncate">{row.reason || '—'}</td>
                      <td className="p-3.5 font-mono-spec whitespace-nowrap">{formatDateTime(row.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {auditLogsPage.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[#737B76] dark:text-[#A8B2AA]">
              <span>Page {auditLogsPage.page + 1} of {auditLogsPage.totalPages} ({auditLogsPage.totalElements} events)</span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={auditLogsPage.page <= 0}
                  onClick={() => {
                    const next = { ...auditFilters, page: auditLogsPage.page - 1 };
                    setAuditFilters(next);
                    loadAuditOnly(next);
                  }}
                >
                  {t('common.previous')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={auditLogsPage.page >= auditLogsPage.totalPages - 1}
                  onClick={() => {
                    const next = { ...auditFilters, page: auditLogsPage.page + 1 };
                    setAuditFilters(next);
                    loadAuditOnly(next);
                  }}
                >
                  {t('common.next')}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Flag Review Modal */}
      {flagModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">{t('verifier.reviewFlag')} — FLG-{flagModal.id}</h3>
              <button type="button" onClick={() => setFlagModal(null)} className="p-1 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleReviewFlagSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Decision</label>
                <select
                  value={flagForm.decision}
                  onChange={(e) => setFlagForm({ ...flagForm, decision: e.target.value })}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                >
                  <option value="APPROVE_LISTING">{t('verifier.approveListing')}</option>
                  <option value="UNDER_REVIEW">{t('verifier.requestInfo')}</option>
                  <option value="REJECT_LISTING">{t('verifier.rejectListing')}</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">{t('common.notes')}</label>
                <textarea
                  rows={3}
                  required
                  value={flagForm.resolutionNotes}
                  onChange={(e) => setFlagForm({ ...flagForm, resolutionNotes: e.target.value })}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setFlagModal(null)}>{t('common.cancel')}</Button>
                <Button type="submit" variant="dark" size="sm" disabled={submitting}>{t('common.submit')}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Intimate Supplier Dispute Modal */}
      {intimateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                Intimate Supplier — EX-{intimateModal.id}
              </h3>
              <button type="button" onClick={() => setIntimateModal(null)} className="p-1 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmitting(true);
                setError('');
                try {
                  await exchangeService.intimateSupplier(intimateModal.id, intimateForm);
                  setFeedback(`Supplier intimated on EX-${intimateModal.id}. 24h / 48h / 7d SLA clock started.`);
                  setIntimateModal(null);
                  loadWorkspace(false);
                } catch (err) {
                  setError(getErrorMessage(err));
                } finally {
                  setSubmitting(false);
                }
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">Requested Resolution</label>
                <select
                  value={intimateForm.requestedResolution}
                  onChange={(e) => setIntimateForm({ ...intimateForm, requestedResolution: e.target.value })}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                >
                  <option value="EXCHANGE_OR_REFUND">Exchange Replacement or Refund</option>
                  <option value="EXCHANGE">Replacement Exchange Only</option>
                  <option value="REFUND">Refund Only</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Intimation Message to Supplier *</label>
                <textarea
                  rows={4}
                  required
                  value={intimateForm.message}
                  onChange={(e) => setIntimateForm({ ...intimateForm, message: e.target.value })}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setIntimateModal(null)}>{t('common.cancel')}</Button>
                <Button type="submit" variant="dark" size="sm" disabled={submitting}>Send SLA Notice</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Verify Exchange Modal */}
      {verifyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {t('verifier.verifyExchange')} — {verifyModal.kind === 'DIRECT' ? `DX-${verifyModal.item.id}` : `EX-${verifyModal.item.id}`}
              </h3>
              <button type="button" onClick={() => setVerifyModal(null)} className="p-1 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleVerifySubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Decision</label>
                <select
                  value={verifyForm.decision}
                  onChange={(e) => setVerifyForm({ ...verifyForm, decision: e.target.value })}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                >
                  <option value="VERIFIED">{t('verifier.verifyExchange')}</option>
                  <option value="DISPUTE_RESOLVED">{t('verifier.resolveDispute')}</option>
                  <option value="REJECTED">{t('verifier.rejectExchange')}</option>
                </select>
              </div>
              {verifyModal.kind === 'EXCHANGE' && (
                <div>
                  <label className="block font-semibold mb-1">Verified Quantity ({verifyModal.item.unit})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={verifyForm.verifiedQty}
                    onChange={(e) => setVerifyForm({ ...verifyForm, verifiedQty: e.target.value })}
                    className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold mb-1">{t('common.notes')}</label>
                <textarea
                  rows={3}
                  required
                  value={verifyForm.notes}
                  onChange={(e) => setVerifyForm({ ...verifyForm, notes: e.target.value })}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setVerifyModal(null)}>{t('common.cancel')}</Button>
                <Button type="submit" variant="dark" size="sm" disabled={submitting}>{t('common.submit')}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
