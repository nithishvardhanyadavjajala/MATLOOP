import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Edit3, Archive, Eye } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { materialService } from '../services/materialService';
import { getErrorMessage } from '../services/api';
import { formatLabel } from '../utils/constants';

export default function ManageListingsPage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [archiveTarget, setArchiveTarget] = useState(null);

  const loadListings = () => {
    setLoading(true);
    materialService
      .getMyListings()
      .then((data) => setListings(data || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadListings();
  }, []);

  const confirmArchive = async () => {
    if (!archiveTarget) return;
    setError('');
    setFeedback('');
    try {
      await materialService.archive(archiveTarget.id);
      setFeedback(`Listing "${archiveTarget.title}" archived.`);
      setArchiveTarget(null);
      loadListings();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Manage Material Listings"
      subtitle="Track available vs. reserved quantities and edit uncommitted inventory"
      actions={
        <Button to="/materials/new" variant="dark" size="sm">
          <PlusCircle size={15} /> Create Listing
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

      {loading ? (
        <div className="rounded-xl border border-[#E2E4DE] bg-white p-10 text-center text-sm text-[#5B635E]">
          Loading your listings...
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-xl border border-[#E2E4DE] bg-white p-12 text-center space-y-4">
          <p className="text-sm text-[#5B635E]">You have not created any material listings yet.</p>
          <Button to="/materials/new" variant="dark">Create Your First Listing</Button>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E2E4DE] bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F7F4] text-[11px] font-mono-spec uppercase text-[#5B635E]">
              <tr>
                <th className="px-4 py-3">Material</th>
                <th className="px-4 py-3">Category &amp; Grade</th>
                <th className="px-4 py-3">Quantity Allocation</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEE8]">
              {listings.map((item) => {
                const committed = Number(item.reservedQuantity || 0) > 0;
                const pctAvail = item.quantity > 0 ? Math.round((item.availableQuantity / item.quantity) * 100) : 0;
                return (
                  <tr key={item.id}>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#111413]">{item.title}</div>
                      <div className="text-xs text-[#5B635E]">{item.location}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-medium mb-1">{formatLabel(item.category)}</div>
                      <StatusBadge status={item.conditionGrade} />
                    </td>
                    <td className="px-4 py-3.5 min-w-[190px]">
                      <div className="text-xs mb-1.5">
                        <strong className="font-mono-spec">{item.availableQuantity}</strong> avail /{' '}
                        <strong className="font-mono-spec">{item.reservedQuantity}</strong> reserved ({item.unit})
                      </div>
                      <div className="h-1.5 rounded-full bg-[#ECEEE8] overflow-hidden">
                        <div className="h-full bg-[#16A34A]" style={{ width: `${pctAvail}%` }} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5"><StatusBadge status={item.status} /></td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/materials/${item.id}`}
                          className="p-2 rounded-lg border border-[#D4D7D1] hover:border-[#111413]"
                          title="View"
                        >
                          <Eye size={14} />
                        </Link>
                        {!committed && item.status !== 'ARCHIVED' && item.status !== 'SUSPENDED' && (
                          <>
                            <Link
                              to={`/materials/${item.id}/edit`}
                              className="p-2 rounded-lg border border-[#D4D7D1] hover:border-[#111413]"
                              title="Edit"
                            >
                              <Edit3 size={14} />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setArchiveTarget(item)}
                              className="p-2 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                              title="Archive"
                            >
                              <Archive size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {archiveTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#E2E4DE] bg-white p-6 shadow-2xl space-y-4">
            <h3 className="font-display text-base font-bold">Archive Material Listing?</h3>
            <p className="text-xs text-[#5B635E]">
              Archive <strong>{archiveTarget.title}</strong>? It will no longer appear in open marketplace search.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setArchiveTarget(null)}>Cancel</Button>
              <Button variant="danger" size="sm" onClick={confirmArchive}>Archive Listing</Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
