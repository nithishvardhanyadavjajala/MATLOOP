import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PlusCircle, Edit3, Archive, Eye } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { TableSkeleton } from '../components/SkeletonLoader';
import { materialService } from '../services/materialService';
import { getErrorMessage } from '../services/api';
import { formatLabel } from '../utils/constants';

export default function ManageListingsPage() {
  const { t } = useTranslation();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);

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
    if (!archiveTarget || archiving) return;
    setError('');
    setFeedback('');
    setArchiving(true);
    try {
      await materialService.archive(archiveTarget.id);
      setFeedback(t('manageListings.archiveSuccess', { id: archiveTarget.id }));
      loadListings();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setArchiving(false);
      setArchiveTarget(null);
    }
  };

  return (
    <DashboardLayout
      title={t('manageListings.title')}
      subtitle={t('manageListings.subtitle')}
      actions={
        <Button to="/materials/new" variant="dark" size="sm">
          <PlusCircle size={15} /> {t('manageListings.addMaterial')}
        </Button>
      }
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</div>
      )}
      {feedback && (
        <div className="mb-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : listings.length === 0 ? (
        <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-12 text-center space-y-4">
          <p className="text-sm font-semibold">{t('manageListings.emptyTitle')}</p>
          <p className="text-xs text-[#737B76] dark:text-[#A8B2AA]">{t('manageListings.emptyDesc')}</p>
          <Button to="/materials/new" variant="dark">{t('manageListings.addMaterial')}</Button>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F2EC] dark:bg-[#151D1A] text-[11px] font-mono-spec uppercase text-[#737B76] dark:text-[#A8B2AA]">
              <tr>
                <th className="px-4 py-3">{t('manageListings.colMaterial')}</th>
                <th className="px-4 py-3">{t('manageListings.colCategoryGrade')}</th>
                <th className="px-4 py-3">{t('manageListings.colStock')}</th>
                <th className="px-4 py-3">{t('manageListings.colStatus')}</th>
                <th className="px-4 py-3">{t('manageListings.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E3DC] dark:divide-[#2D3932]">
              {listings.map((item) => {
                const committed = Number(item.reservedQuantity || 0) > 0;
                const pctAvail = item.quantity > 0 ? Math.round((item.availableQuantity / item.quantity) * 100) : 0;
                return (
                  <tr key={item.id}>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#171B19] dark:text-[#F2F4EF]">{item.title}</div>
                      <div className="text-xs text-[#737B76] dark:text-[#A8B2AA]">{item.location}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-medium mb-1">
                        {t(`categories.${item.category}`, { defaultValue: formatLabel(item.category) })}
                      </div>
                      <StatusBadge status={item.conditionGrade} />
                    </td>
                    <td className="px-4 py-3.5 min-w-[190px]">
                      <div className="text-xs mb-1.5">
                        <strong className="font-mono-spec">{item.availableQuantity}</strong> /{' '}
                        <strong className="font-mono-spec">{item.reservedQuantity}</strong> ({item.unit})
                      </div>
                      <div className="h-1.5 rounded-full bg-[#ECEAE3] dark:bg-[#222F29] overflow-hidden">
                        <div className="h-full bg-[#234E4B] dark:bg-[#4D9185]" style={{ width: `${pctAvail}%` }} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5"><StatusBadge status={item.status} /></td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/materials/${item.id}`}
                          className="p-2 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] hover:border-[#234E4B] dark:hover:border-[#4D9185]"
                          title={t('common.viewDetails')}
                        >
                          <Eye size={14} />
                        </Link>
                        {!committed && item.status !== 'ARCHIVED' && item.status !== 'SUSPENDED' && (
                          <>
                            <Link
                              to={`/materials/${item.id}/edit`}
                              className="p-2 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] hover:border-[#234E4B] dark:hover:border-[#4D9185]"
                              title={t('common.edit')}
                            >
                              <Edit3 size={14} />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setArchiveTarget(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer"
                              title="Withdraw / Delete Listing"
                            >
                              <Archive size={13} /> Withdraw / Delete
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
          <div className="w-full max-w-sm rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 shadow-2xl space-y-4">
            <h3 className="font-display text-base font-bold">{t('manageListings.confirmArchiveTitle')}</h3>
            <p className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
              <strong>{archiveTarget.title}</strong> — {t('manageListings.confirmArchiveDesc')}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setArchiveTarget(null)}>{t('common.cancel')}</Button>
              <Button variant="danger" size="sm" disabled={archiving} onClick={confirmArchive}>
                {t('manageListings.confirmArchive')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
