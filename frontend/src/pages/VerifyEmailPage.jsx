import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  MailCheck,
  AlertCircle,
  ArrowLeft,
  Clock,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import Button from '../components/Button';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function VerifyEmailPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const initialEmail = searchParams.get('email') || '';
  const navigate = useNavigate();

  const { user, refreshUser, dashboardPath } = useAuth();
  const [token, setToken] = useState(initialToken);
  const [resendEmail, setResendEmail] = useState(initialEmail || user?.email || '');
  const [phase, setPhase] = useState(initialToken ? 'verifying' : 'pending');
  // pending | verifying | verified | expired | invalid | already_verified | resend_success | resend_cooldown
  const [message, setMessage] = useState('');
  const [redirectSeconds, setRedirectSeconds] = useState(4);
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const classifyError = (err) => {
    const status = err?.response?.status;
    const msg = getErrorMessage(err);
    const lower = msg.toLowerCase();
    if (status === 409 || lower.includes('already been used')) {
      return { phase: 'already_verified', message: msg };
    }
    if (lower.includes('expired')) {
      return { phase: 'expired', message: msg };
    }
    return { phase: 'invalid', message: msg };
  };

  const submitToken = async (value) => {
    if (!value?.trim()) return;
    setPhase('verifying');
    setMessage('');
    try {
      const updated = await authService.verifyEmail(value.trim());
      if (user) {
        refreshUser(updated);
      }
      setPhase('verified');
      setRedirectSeconds(4);
    } catch (err) {
      const classified = classifyError(err);
      setPhase(classified.phase);
      setMessage(classified.message);
    }
  };

  useEffect(() => {
    if (initialToken) {
      submitToken(initialToken);
    }
  }, [initialToken]);

  useEffect(() => {
    if (phase !== 'verified' || user) return undefined;
    if (redirectSeconds <= 0) {
      navigate('/login');
      return undefined;
    }
    const timer = setTimeout(() => setRedirectSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, redirectSeconds, user, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleResend = async (e) => {
    e?.preventDefault();
    if (!resendEmail.trim() || cooldown > 0 || resending) return;
    setResending(true);
    try {
      const res = await authService.resendVerification(resendEmail.trim());
      setPhase('resend_success');
      setMessage(
        res?.message ||
          'If an unverified organization account matches this email, a fresh verification email has been sent.'
      );
      setCooldown(60);
    } catch (err) {
      if (err?.response?.status === 429) {
        setPhase('resend_cooldown');
        setCooldown(60);
      } else {
        setPhase('invalid');
      }
      setMessage(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-lg px-5 py-16">
        <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-8 shadow-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#737B76] dark:text-[#A8B2AA] hover:text-[#171B19] dark:hover:text-[#F2F4EF] mb-5"
          >
            <ArrowLeft size={14} /> {t('common.backToHome')}
          </Link>

          <div className="w-11 h-11 rounded-xl bg-[#234E4B] text-[#A8E63A] flex items-center justify-center mb-4">
            <MailCheck size={22} />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#171B19] dark:text-[#F2F4EF]">
            {t('auth.verifyPageTitle')}
          </h1>
          <p className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-1">
            {t('auth.verifyPageSubtitle')}
          </p>

          {phase === 'verifying' && (
            <div className="mt-5 rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] p-4 text-sm flex items-center gap-3">
              <Loader2 size={18} className="animate-spin text-[#234E4B] dark:text-[#B5F36A]" />
              <span>{t('authExtra.verifyingToken')}</span>
            </div>
          )}

          {phase === 'verified' && (
            <div className="mt-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-900 dark:text-emerald-100 flex items-start gap-2.5">
              <CheckCircle2 size={18} className="shrink-0 text-emerald-700 dark:text-emerald-400 mt-0.5" />
              <div>
                <strong>{t('auth.verifySuccessTitle')}</strong>
                <p className="text-xs mt-1">
                  {t('auth.verifySuccessDesc')}
                  {!user && ` ${t('auth.redirectingLogin', { seconds: redirectSeconds })}`}
                </p>
                <div className="mt-3">
                  <Button to={user ? dashboardPath : '/login'} variant="dark" size="sm">
                    {user ? t('auth.returnWorkspace') : t('auth.signInNow')}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {phase === 'already_verified' && (
            <div className="mt-5 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 p-4 text-xs text-teal-900 dark:text-teal-100 space-y-2">
              <div className="font-semibold flex items-center gap-2">
                <CheckCircle2 size={16} /> {t('authExtra.alreadyVerifiedTitle')}
              </div>
              <p>{message}</p>
              <Button to="/login" variant="dark" size="sm">
                {t('auth.signInNow')}
              </Button>
            </div>
          )}

          {(phase === 'expired' || phase === 'invalid') && (
            <div className="mt-5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              {phase === 'expired' ? (
                <Clock size={16} className="shrink-0 mt-0.5" />
              ) : (
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
              )}
              <div>
                <strong className="block">
                  {phase === 'expired' ? t('authExtra.expiredTitle') : t('authExtra.invalidTitle')}
                </strong>
                <p className="mt-0.5">{message}</p>
              </div>
            </div>
          )}

          {phase === 'resend_success' && (
            <div className="mt-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span>{message}</span>
            </div>
          )}

          {phase === 'resend_cooldown' && (
            <div className="mt-5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
              <Clock size={16} className="shrink-0 mt-0.5" />
              <span>{message || t('authExtra.resendDefaultWait')}</span>
            </div>
          )}

          {phase !== 'verified' && (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitToken(token);
                }}
                className="mt-6 space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1">{t('auth.verifyTokenLabel')}</label>
                  <input
                    type="text"
                    required
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder={t('authExtra.tokenPlaceholder')}
                    className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3.5 py-2.5 text-sm font-mono-spec outline-none focus:border-[#234E4B] dark:focus:border-[#4D9185]"
                  />
                </div>
                <Button type="submit" variant="dark" disabled={phase === 'verifying'} className="w-full">
                  {phase === 'verifying' ? t('auth.verifying') : t('auth.verifyButton')}
                </Button>
              </form>

              <form
                onSubmit={handleResend}
                className="mt-6 pt-5 border-t border-[#E2E3DC] dark:border-[#2D3932] space-y-3"
              >
                <div className="text-xs font-semibold">{t('auth.needNewLink')}</div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    placeholder="you@organization.com"
                    className="flex-1 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] px-3 py-2 text-xs outline-none focus:border-[#234E4B] dark:focus:border-[#4D9185]"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={cooldown > 0 || resending}
                  >
                    <RefreshCw size={13} className={resending ? 'animate-spin' : ''} />
                    {cooldown > 0 ? t('authExtra.waitCooldown', { seconds: cooldown }) : t('auth.resendLink')}
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
