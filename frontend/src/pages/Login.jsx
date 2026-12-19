import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogIn, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import ThemeToggle from '../components/ThemeToggle';

const DEMO_ACCOUNTS = [
  { label: 'Supplier Demo', email: 'supplier@reloop.market', pass: 'Demo@1234' },
  { label: 'Buyer Demo', email: 'buyer@reloop.market', pass: 'Demo@1234' },
  { label: 'Verifier Demo', email: 'verifier@reloop.market', pass: 'Demo@1234' },
];

export default function Login() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { user, dashboardPath, loginSuccess } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await authService.login({ email, password });
      loginSuccess(data);
      const role = data.user.role;
      const defaultRoute =
        role === 'SUPPLIER'
          ? '/dashboard/supplier'
          : role === 'BUYER'
          ? '/dashboard/buyer'
          : '/verifier/workspace';
      navigate(
        fromPath && (role !== 'NETWORK_VERIFIER' || fromPath.startsWith('/verifier'))
          ? fromPath
          : defaultRoute,
        { replace: true }
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F5F2EC] dark:bg-[#101513] text-[#171B19] dark:text-[#F2F4EF]">
      <div className="hidden lg:flex lg:col-span-5 matloop-hero-gradient text-white p-12 flex-col justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#A8E63A] text-[#171B19] flex items-center justify-center font-extrabold">
            M
          </div>
          <span className="font-display text-xl font-extrabold tracking-tight">MATLOOP</span>
        </Link>

        <div className="space-y-4 max-w-md">
          <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A8E63A]">
            {t('authExtra.loginLeftTag')}
          </span>
          <h1 className="font-display text-4xl font-extrabold leading-tight">
            {t('hero.headline')}
          </h1>
          <p className="text-sm text-[#F5F2EC]/85 leading-relaxed">
            {t('authExtra.loginLeftDesc')}
          </p>
        </div>

        <div className="text-xs font-mono-spec text-[#F5F2EC]/70">
          {t('authExtra.loginLeftFooter')}
        </div>
      </div>

      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10 relative">
        <div className="absolute top-6 right-6">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-8 shadow-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#737B76] dark:text-[#A8B2AA] hover:text-[#171B19] dark:hover:text-[#F2F4EF] mb-6"
          >
            <ArrowLeft size={14} /> {t('common.backToHome')}
          </Link>

          <h2 className="font-display text-2xl font-extrabold text-[#171B19] dark:text-[#F2F4EF]">
            {t('auth.signInTitle')}
          </h2>
          <p className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-1">
            {t('auth.signInSubtitle')}
          </p>

          {user && (
            <div className="mt-4 rounded-lg border border-[#234E4B]/20 dark:border-[#4D9185]/30 bg-[#F5F2EC] dark:bg-[#222F29] p-3 text-xs flex items-center justify-between gap-2">
              <span>
                {t('auth.signedInAs')} <strong>{user.email}</strong>
              </span>
              <Link to={dashboardPath} className="font-semibold text-[#234E4B] dark:text-[#B5F36A] hover:underline shrink-0">
                {t('nav.openWorkspace')} →
              </Link>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{t('auth.workEmail')}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@organization.com"
                className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3.5 py-2.5 text-sm outline-none focus:border-[#234E4B] dark:focus:border-[#4D9185]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">{t('auth.password')}</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-[#234E4B] dark:focus:border-[#4D9185]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737B76] dark:text-[#A8B2AA] hover:text-[#171B19] dark:hover:text-[#F2F4EF] cursor-pointer"
                  aria-label={showPassword ? t('authExtra.hidePassword') : t('authExtra.showPassword')}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <Button type="submit" variant="dark" disabled={submitting} className="w-full">
              <LogIn size={16} />
              {submitting ? t('auth.signingIn') : t('auth.signInButton')}
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E2E3DC] dark:border-[#2D3932]">
            <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#737B76] dark:text-[#A8B2AA] mb-2.5">
              {t('auth.demoAccounts')}
            </div>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    setError('');
                  }}
                  className="rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#222F29] px-3 py-1.5 text-xs font-medium hover:border-[#234E4B] dark:hover:border-[#4D9185] transition-colors cursor-pointer"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-xs text-[#737B76] dark:text-[#A8B2AA] mt-6">
            {t('auth.newOrgPrompt')}{' '}
            <Link to="/register" className="font-semibold text-[#234E4B] dark:text-[#B5F36A] hover:underline">
              {t('auth.registerHere')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
