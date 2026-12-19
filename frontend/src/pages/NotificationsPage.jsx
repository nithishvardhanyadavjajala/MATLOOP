import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  CheckCheck,
  Trash2,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Inbox,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/Button';
import { reportService } from '../services/reportService';
import { getErrorMessage } from '../services/api';

const CATEGORIES = [
  'ALL',
  'LISTING',
  'REQUEST',
  'NEGOTIATION',
  'EXCHANGE',
  'DELIVERY',
  'OTP',
  'PAYMENT',
  'DISPUTE',
  'VERIFICATION',
  'EMAIL_VERIFICATION',
  'SYSTEM',
];

function formatRelativeTime(iso, t) {
  if (!iso) return '';
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return t('notificationsExtra.justNow');
  if (diffSec < 3600) return t('notificationsExtra.minsAgo', { count: Math.floor(diffSec / 60) });
  if (diffSec < 86400) return t('notificationsExtra.hoursAgo', { count: Math.floor(diffSec / 3600) });
  return new Date(iso).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
  });
}

export default function NotificationsPage() {
  const { t } = useTranslation();
  const [filterType, setFilterType] = useState('ALL');
  const [pageData, setPageData] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const load = async (nextPage = page, nextType = filterType) => {
    setLoading(true);
    setError('');
    try {
      const res = await reportService.getNotificationsPaged({ type: nextType, page: nextPage, size: 15 });
      setPageData(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page, filterType);
  }, [page, filterType]);

  const handleOpen = async (notif) => {
    try {
      if (!notif.read) {
        await reportService.markNotificationRead(notif.id);
      }
    } catch {
      // Proceed cleanly
    }
    if (notif.actionRoute) {
      navigate(notif.actionRoute);
    } else {
      load(page, filterType);
    }
  };

  const handleMarkAll = async () => {
    try {
      await reportService.markAllNotificationsRead();
      load(page, filterType);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await reportService.deleteNotification(id);
      load(page, filterType);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const items = pageData.content || [];

  return (
    <DashboardLayout
      title={t('notifications.title')}
      subtitle={t('notifications.subtitle')}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => load(page, filterType)}>
            <RefreshCw size={14} /> {t('common.refresh')}
          </Button>
          <Button variant="dark" size="sm" onClick={handleMarkAll}>
            <CheckCheck size={14} /> {t('workspace.markAllRead')}
          </Button>
        </div>
      }
    >
      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5 mb-6">
        {CATEGORIES.map((cat) => {
          const active = filterType === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setFilterType(cat);
                setPage(0);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#234E4B] text-[#A8E63A] border-[#234E4B] dark:bg-[#4D9185] dark:text-[#101513] dark:border-[#4D9185]'
                  : 'bg-white dark:bg-[#1B2520] text-[#737B76] dark:text-[#A8B2AA] border-[#E2E3DC] dark:border-[#2D3932] hover:border-[#234E4B] dark:hover:border-[#4D9185]'
              }`}
            >
              {t(`notificationsExtra.categories.${cat}`, { defaultValue: cat.replace('_', ' ') })}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-4 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-20 rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-12 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#ECEAE3] dark:bg-[#222F29] text-[#234E4B] dark:text-[#B5F36A] flex items-center justify-center mx-auto mb-3">
            <Inbox size={22} />
          </div>
          <h3 className="font-display text-lg font-bold">{t('notifications.emptyTitle')}</h3>
          <p className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-1">
            {filterType === 'ALL'
              ? t('notifications.emptyDesc')
              : t('notificationsExtra.emptyFilter', {
                  category: t(`notificationsExtra.categories.${filterType}`, {
                    defaultValue: filterType.replace('_', ' '),
                  }),
                })}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => handleOpen(n)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleOpen(n)}
              className={`rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer flex items-start justify-between gap-4 ${
                n.read
                  ? 'bg-white dark:bg-[#1B2520] border-[#E2E3DC] dark:border-[#2D3932] hover:border-[#234E4B] dark:hover:border-[#4D9185]'
                  : 'bg-[#A8E63A]/10 dark:bg-[#B5F36A]/10 border-[#234E4B]/30 dark:border-[#B5F36A]/40 hover:border-[#234E4B]'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    n.read
                      ? 'bg-[#ECEAE3] dark:bg-[#222F29] text-[#737B76] dark:text-[#A8B2AA]'
                      : 'bg-[#234E4B] text-[#A8E63A]'
                  }`}
                >
                  <Bell size={16} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono-spec uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#ECEAE3] dark:bg-[#222F29] text-[#234E4B] dark:text-[#B5F36A] font-semibold">
                      {t(`notificationsExtra.categories.${n.category || n.type}`, {
                        defaultValue: n.category || n.type,
                      })}
                    </span>
                    <span className="text-[11px] font-mono-spec text-[#737B76] dark:text-[#A8B2AA]">
                      {formatRelativeTime(n.createdAt, t)}
                    </span>
                    {!n.read && (
                      <span className="inline-block w-2 h-2 rounded-full bg-[#234E4B] dark:bg-[#B5F36A]" />
                    )}
                  </div>
                  <h3 className="text-sm font-bold mt-1">{n.title}</h3>
                  <p className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-0.5 leading-relaxed">
                    {n.message}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.actionRoute && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#234E4B] dark:text-[#B5F36A]">
                    {t('notifications.openAction')} <ExternalLink size={12} />
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => handleDelete(e, n.id)}
                  className="p-2 rounded-lg text-[#737B76] dark:text-[#A8B2AA] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                  aria-label={t('notificationsExtra.deleteAria')}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pageData.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between text-xs text-[#737B76] dark:text-[#A8B2AA]">
          <span>
            {t('notificationsExtra.pageSummary', {
              page: pageData.page + 1,
              total: pageData.totalPages,
              count: pageData.totalElements,
            })}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              {t('common.previous')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pageData.totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
            >
              {t('common.next')}
            </Button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
