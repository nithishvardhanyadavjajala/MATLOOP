import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  UserPlus,
  ArrowLeft,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import ThemeToggle from '../components/ThemeToggle';

export default function Register() {
  const { t } = useTranslation();
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'SUPPLIER',
    organizationName: '',
    businessType: 'Manufacturer',
    phone: '',
    address: '',
    city: '',
    serviceArea: '',
  });
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await authService.register(form);
      if (data?.token && data?.user) {
        loginSuccess(data);
        navigate(data.user.role === 'SUPPLIER' ? '/dashboard/supplier' : '/dashboard/buyer', { replace: true });
      } else {
        navigate('/login');
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-sm text-[#171B19] dark:text-[#F2F4EF] outline-none focus:border-[#234E4B] dark:focus:border-[#4D9185]';

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F5F2EC] dark:bg-[#101513] text-[#171B19] dark:text-[#F2F4EF]">
      <div className="hidden lg:flex lg:col-span-4 matloop-hero-gradient text-white p-10 flex-col justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#A8E63A] text-[#171B19] flex items-center justify-center font-extrabold">
            M
          </div>
          <span className="font-display text-xl font-extrabold tracking-tight">MATLOOP</span>
        </Link>

        <div className="space-y-4">
          <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A8E63A]">
            {t('authExtra.registerLeftTag')}
          </span>
          <h2 className="font-display text-3xl font-extrabold leading-tight">
            {t('authExtra.registerLeftTitle')}
          </h2>
          <p className="text-sm text-[#F5F2EC]/85 leading-relaxed">
            {t('authExtra.registerLeftDesc')}
          </p>
          <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 text-xs text-[#F5F2EC]/85 flex gap-2.5">
            <ShieldCheck size={16} className="text-[#A8E63A] shrink-0 mt-0.5" />
            <span>
              {t('authExtra.registerLeftNote')}
            </span>
          </div>
        </div>

        <div className="text-xs font-mono-spec text-[#F5F2EC]/70">
          {t('authExtra.registerLeftFooter')}
        </div>
      </div>

      <div className="lg:col-span-8 flex items-center justify-center p-6 sm:p-10 relative">
        <div className="absolute top-6 right-6">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-2xl rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-8 shadow-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#737B76] dark:text-[#A8B2AA] hover:text-[#171B19] dark:hover:text-[#F2F4EF] mb-5"
          >
            <ArrowLeft size={14} /> {t('common.backToHome')}
          </Link>

            <>
              <h1 className="font-display text-2xl font-extrabold">{t('auth.registerTitle')}</h1>
              <p className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-1">
                {t('auth.registerSubtitle')}
              </p>

              {error && (
                <div className="mt-4 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('auth.fullName')} *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={update('name')}
                    placeholder="Arjun Mehta"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{t('auth.workEmail')} *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={update('email')}
                    placeholder="team@organization.com"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{t('auth.passwordMin')} *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={form.password}
                      onChange={update('password')}
                      placeholder="••••••••"
                      className={`${inputClass} pr-9`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737B76] dark:text-[#A8B2AA] hover:text-[#171B19] dark:hover:text-[#F2F4EF] cursor-pointer"
                      aria-label={showPassword ? t('authExtra.hidePassword') : t('authExtra.showPassword')}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{t('auth.startingWorkspace')} *</label>
                  <select value={form.role} onChange={update('role')} className={inputClass}>
                    <option value="SUPPLIER">{t('authExtra.startingSupplierOption')}</option>
                    <option value="BUYER">{t('authExtra.startingBuyerOption')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{t('auth.orgName')} *</label>
                  <input
                    type="text"
                    required
                    value={form.organizationName}
                    onChange={update('organizationName')}
                    placeholder="GreenMill Woodworks Pvt Ltd"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{t('auth.businessType')}</label>
                  <input
                    type="text"
                    value={form.businessType}
                    onChange={update('businessType')}
                    placeholder="Manufacturer / Repair Workshop / Event Team"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{t('auth.city')}</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={update('city')}
                    placeholder="Bengaluru"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{t('auth.phone')}</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={update('phone')}
                    placeholder="+91-98450-00000"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">{t('auth.address')}</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={update('address')}
                    placeholder="Peenya Industrial Estate, Phase II"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2 pt-2">
                  <Button type="submit" variant="dark" disabled={submitting} className="w-full">
                    <UserPlus size={16} />
                    {submitting ? t('auth.creatingAccount') : t('auth.createAccount')}
                  </Button>
                </div>
              </form>

              <p className="text-center text-xs text-[#737B76] dark:text-[#A8B2AA] mt-6">
                {t('auth.alreadyRegistered')}{' '}
                <Link to="/login" className="font-semibold text-[#234E4B] dark:text-[#B5F36A] hover:underline">
                  {t('auth.signInInstead')}
                </Link>
              </p>
            </>
        </div>
      </div>
    </div>
  );
}
