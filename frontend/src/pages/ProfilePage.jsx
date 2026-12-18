import React, { useEffect, useState } from 'react';
import { Save, Building2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatLabel } from '../utils/constants';

export default function ProfilePage() {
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
      setSuccess('Profile updated and saved in MySQL.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Organization Profile" subtitle="Manage your contact and facility metadata">
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {success && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {success}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E2E4DE] bg-white p-12 text-center text-sm text-[#5B635E]">
          Loading profile...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-xl border border-[#E2E4DE] bg-white p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#111413] text-[#A3E635] flex items-center justify-center">
                <Building2 size={22} />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#111413]">{meta?.organizationName}</h3>
                <div className="text-xs text-[#5B635E]">{meta?.email}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-[#F7F7F4] border border-[#E2E4DE] px-2.5 py-0.5 text-[11px] font-semibold">
                {formatLabel(meta?.role)}
              </span>
              <StatusBadge status={meta?.verificationStatus} />
            </div>

            <div className="text-xs text-[#4A524D] space-y-1.5 pt-2 border-t border-[#ECEEE8]">
              <div><strong className="text-[#111413]">Primary Contact:</strong> {meta?.name}</div>
              <div><strong className="text-[#111413]">Business Type:</strong> {meta?.businessType || '—'}</div>
              <div><strong className="text-[#111413]">City / Area:</strong> {meta?.city || '—'} ({meta?.serviceArea || '—'})</div>
              <div><strong className="text-[#111413]">Address:</strong> {meta?.address || '—'}</div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="lg:col-span-7 rounded-xl border border-[#E2E4DE] bg-white p-6 space-y-4">
            <h3 className="font-display text-base font-bold">Edit Profile Details</h3>
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <input
                value={form.name}
                onChange={update('name')}
                required
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Organization Name *</label>
                <input
                  value={form.organizationName}
                  onChange={update('organizationName')}
                  required
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Business Type</label>
                <input
                  value={form.businessType}
                  onChange={update('businessType')}
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Phone</label>
                <input
                  value={form.phone}
                  onChange={update('phone')}
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">City</label>
                <input
                  value={form.city}
                  onChange={update('city')}
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Service / Area Code</label>
                <input
                  value={form.serviceArea}
                  onChange={update('serviceArea')}
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Facility Address</label>
                <input
                  value={form.address}
                  onChange={update('address')}
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <Button type="submit" variant="dark" size="md" disabled={saving}>
              <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
