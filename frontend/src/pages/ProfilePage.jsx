import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Save, Building2, Palette } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import ThemeToggle from '../components/ThemeToggle';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatLabel } from '../utils/constants';

export default function ProfilePage() {
  const { t } = useTranslation();
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: '',
    organizationName: '',
    businessType: '',
    phone: '',
    address: '',
    city: '',
    serviceArea: '',
  });
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    authService
      .getProfile()
      .then((u) => {
        setMeta(u);
        setForm({
          name: u.name || '',
          organizationName: u.organizationName || '',
          businessType: u.businessType || '',
          phone: u.phone || '',
          address: u.address || '',
          city: u.city || '',
          serviceArea: u.serviceArea || '',
        });
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const update = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const updated = await authService.updateProfile(form);
      setMeta(updated);
      refreshUser(updated);
      setSuccess(t('profile.savedMsg'));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title={t('profile.title')} subtitle={t('profile.subtitle')}>
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</div>
      )}
      {success && (
        <div className="mb-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          {success}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-12 text-center text-sm text-[#737B76] dark:text-[#A8B2AA]">
          {t('profile.loadingProfile')}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#234E4B] text-[#A8E63A] flex items-center justify-center">
                  <Building2 size={22} />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#171B19] dark:text-[#F2F4EF]">{meta?.organizationName}</h3>
                  <div className="text-xs text-[#737B76] dark:text-[#A8B2AA]">{meta?.email}</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-[#F5F2EC] dark:bg-[#222F29] border border-[#E2E3DC] dark:border-[#2D3932] px-2.5 py-0.5 text-[11px] font-semibold">
                  {t(`statuses.${meta?.role}`, { defaultValue: formatLabel(meta?.role) })}
                </span>
                <StatusBadge status={meta?.verificationStatus} />
              </div>

              <div className="text-xs text-[#737B76] dark:text-[#A8B2AA] space-y-1.5 pt-2 border-t border-[#E2E3DC] dark:border-[#2D3932]">
                <div><strong className="text-[#171B19] dark:text-[#F2F4EF]">{t('profile.primaryContact')}:</strong> {meta?.name}</div>
                <div><strong className="text-[#171B19] dark:text-[#F2F4EF]">{t('auth.businessType')}:</strong> {meta?.businessType || '—'}</div>
                <div><strong className="text-[#171B19] dark:text-[#F2F4EF]">{t('profile.cityArea')}:</strong> {meta?.city || '—'} ({meta?.serviceArea || '—'})</div>
                <div><strong className="text-[#171B19] dark:text-[#F2F4EF]">{t('auth.address')}:</strong> {meta?.address || '—'}</div>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 space-y-3">
              <div className="flex items-center gap-2 font-display text-sm font-bold">
                <Palette size={16} className="text-[#234E4B] dark:text-[#B5F36A]" />
                <span>{t('profile.appearance')}</span>
              </div>
              <p className="text-xs text-[#737B76] dark:text-[#A8B2AA]">
                {t('profile.appearanceDesc')}
              </p>
              <ThemeToggle variant="segmented" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="lg:col-span-7 rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 space-y-4">
            <h3 className="font-display text-base font-bold">{t('profile.editTitle')}</h3>
            <div>
              <label className="block text-xs font-semibold mb-1">{t('auth.fullName')} *</label>
              <input
                value={form.name}
                onChange={update('name')}
                required
                className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{t('auth.orgName')} *</label>
                <input
                  value={form.organizationName}
                  onChange={update('organizationName')}
                  required
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t('auth.businessType')}</label>
                <input
                  value={form.businessType}
                  onChange={update('businessType')}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{t('auth.phone')}</label>
                <input
                  value={form.phone}
                  onChange={update('phone')}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t('auth.city')}</label>
                <input
                  value={form.city}
                  onChange={update('city')}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">{t('profile.serviceArea')}</label>
                <input
                  value={form.serviceArea}
                  onChange={update('serviceArea')}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t('profile.facilityAddress')}</label>
                <input
                  value={form.address}
                  onChange={update('address')}
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <Button type="submit" variant="dark" size="md" disabled={saving}>
              <Save size={14} /> {saving ? t('common.saving') : t('common.saveChanges')}
            </Button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
