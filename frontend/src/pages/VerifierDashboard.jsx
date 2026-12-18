import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag, ShieldCheck, AlertTriangle, CheckCircle2, XCircle, BarChart3 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { reportService } from '../services/reportService';
import { exchangeService } from '../services/exchangeService';
import { getErrorMessage } from '../services/api';
import { formatLabel } from '../utils/constants';

export default function VerifierDashboard() {
  const [summary, setSummary] = useState(null);
  const [flags, setFlags] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [flagReviewTarget, setFlagReviewTarget] = useState(null);
  const [flagNotes, setFlagNotes] = useState('');

  const loadData = () => {
    setLoading(true);
    Promise.all([
      reportService.getDashboardSummary(),
      exchangeService.getFlags(),
      exchangeService.getExchanges(),
    ])
      .then(([sumData, flagData, exData]) => {
        setSummary(sumData);
        setFlags(flagData || []);
        setExchanges(exData || []);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const openFlagModal = (flag, decision) => {
    setFlagReviewTarget({ flag, decision });
    setFlagNotes(
      decision === 'APPROVE_LISTING'
        ? 'Material complies with reuse safety policy'
        : 'Failed safety or classification verification'
    );
  };

  const handleReviewFlagSubmit = async (e) => {
    e.preventDefault();
    if (!flagReviewTarget) return;
    setError('');
    setFeedback('');
    const { flag, decision } = flagReviewTarget;
    try {
      await exchangeService.reviewFlag(flag.id, { decision, resolutionNotes: flagNotes });
      setFeedback(`Flag #${flag.id} resolved (${decision}).`);
      setFlagReviewTarget(null);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const m = summary?.metrics || {};
  const openFlags = flags.filter((f) => f.status === 'OPEN' || f.status === 'UNDER_REVIEW');
  const reviewQueueExchanges = exchanges.filter((e) => e.status === 'COMPLETED' || e.status === 'DISPUTED');

  return (
    <DashboardLayout
      title="Network Verifier Dashboard"
      subtitle="Moderate flagged listings, resolve handover disputes, and certify completed exchanges"
      actions={
        <Button to="/reports" variant="dark" size="sm">
          <BarChart3 size={15} /> Circularity Reports
        </Button>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {feedback && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Open Flagged Listings', val: m.openFlaggedListings ?? 0 },
          { label: 'Disputed Exchanges', val: m.disputedExchanges ?? 0 },
          { label: 'Awaiting Verification', val: m.awaitingVerification ?? 0 },
          { label: 'Verified Qty Total', val: summary?.verifiedQuantity ?? 0, accent: true },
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

      {/* Moderation Queue */}
      <div className="rounded-xl border border-[#E2E4DE] bg-white p-6 mb-6">
        <h3 className="font-display text-base font-bold flex items-center gap-2 mb-4">
          <Flag size={17} className="text-red-600" /> Flagged Listings Moderation Queue ({openFlags.length} open)
        </h3>
        {flags.length === 0 ? (
          <p className="text-sm text-[#5B635E]">No flagged listings recorded.</p>
        ) : (
          <div className="overflow-x-auto border border-[#ECEEE8] rounded-xl">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F7F7F4] text-[11px] font-mono-spec uppercase text-[#5B635E]">
                <tr>
                  <th className="px-4 py-3">Listing</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Reason &amp; Details</th>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEE8]">
                {flags.map((f) => (
                  <tr key={f.id}>
                    <td className="px-4 py-3 font-semibold">
                      <Link to={`/materials/${f.listingId}`} className="hover:text-[#16A34A]">
                        {f.listingTitle}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5B635E]">{f.supplierOrganization}</td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-semibold">{formatLabel(f.reason)}</div>
                      <div className="text-xs text-[#5B635E]">{f.description || '—'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">{f.reporterName}</td>
                    <td className="px-4 py-3"><StatusBadge status={f.status} /></td>
                    <td className="px-4 py-3">
                      {f.status === 'OPEN' || f.status === 'UNDER_REVIEW' ? (
                        <div className="flex gap-2">
                          <Button variant="primary" size="sm" onClick={() => openFlagModal(f, 'APPROVE_LISTING')}>
                            <CheckCircle2 size={13} /> Approve
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => openFlagModal(f, 'REJECT_LISTING')}>
                            <XCircle size={13} /> Suspend
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#5B635E]">{f.resolutionNotes || 'Resolved'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Exchange Verification Queue */}
      <div className="rounded-xl border border-[#E2E4DE] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="font-display text-base font-bold flex items-center gap-2">
            <AlertTriangle size={17} className="text-amber-600" /> Exchanges Requiring Verification ({reviewQueueExchanges.length})
          </h3>
          <Button to="/exchanges" variant="outline" size="sm">
            <ShieldCheck size={14} /> Open Verification Console
          </Button>
        </div>

        {reviewQueueExchanges.length === 0 ? (
          <p className="text-sm text-[#5B635E]">All completed and disputed exchanges have been reviewed.</p>
        ) : (
          <div className="space-y-3">
            {reviewQueueExchanges.map((ex) => (
              <div
                key={ex.id}
                className="rounded-xl border border-[#ECEEE8] p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-sm text-[#111413]">
                    Exchange #{ex.id} — {ex.listingTitle}
                  </div>
                  <div className="text-xs text-[#5B635E] mt-0.5">
                    Supplier confirmed: <strong>{ex.supplierConfirmedQty ?? '—'}</strong> · Buyer confirmed:{' '}
                    <strong>{ex.buyerConfirmedQty ?? '—'}</strong> {ex.unit} (Agreed: {ex.agreedQty})
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={ex.status} />
                  <Button to="/exchanges" variant="dark" size="sm">Review &amp; Verify</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {flagReviewTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E4DE] bg-white p-6 shadow-2xl">
            <h3 className="font-display text-base font-bold mb-1">
              {flagReviewTarget.decision === 'APPROVE_LISTING' ? 'Approve Flagged Listing' : 'Suspend Flagged Listing'}
            </h3>
            <p className="text-xs text-[#5B635E] mb-4">
              Flag #{flagReviewTarget.flag.id} — {flagReviewTarget.flag.listingTitle}
            </p>
            <form onSubmit={handleReviewFlagSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Moderation Notes *</label>
                <textarea
                  rows={3}
                  required
                  value={flagNotes}
                  onChange={(e) => setFlagNotes(e.target.value)}
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setFlagReviewTarget(null)}>Cancel</Button>
                <Button
                  type="submit"
                  variant={flagReviewTarget.decision === 'APPROVE_LISTING' ? 'primary' : 'danger'}
                  size="sm"
                >
                  Confirm Decision
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
