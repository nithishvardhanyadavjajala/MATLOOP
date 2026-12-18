import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';

const DEMO_ACCOUNTS = [
  { label: 'Supplier Demo', email: 'supplier@reloop.market', pass: 'Demo@1234' },
  { label: 'Buyer Demo', email: 'buyer@reloop.market', pass: 'Demo@1234' },
  { label: 'Verifier Demo', email: 'verifier@reloop.market', pass: 'Demo@1234' },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { user, dashboardPath, loginSuccess } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await authService.login({ email, password });
      loginSuccess(data);
      const role = data.user.role;
      navigate(
        role === 'SUPPLIER'
          ? '/dashboard/supplier'
          : role === 'BUYER'
          ? '/dashboard/buyer'
          : '/dashboard/verifier'
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F7F7F4]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#0B0D0C] text-white p-12 flex-col justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#A3E635] text-[#0B0D0C] flex items-center justify-center font-extrabold">
            M
          </div>
          <span className="font-display text-xl font-extrabold tracking-tight">MATLOOP</span>
        </Link>

        <div className="space-y-4">
          <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A3E635]">
            TRUSTED CIRCULAR EXCHANGE
          </span>
          <h2 className="font-display text-4xl font-extrabold leading-tight">
            Materials deserve another life.
          </h2>
          <p className="text-sm text-[#A0A8A2] leading-relaxed">
            Sign in with your organization account to list reusable materials, negotiate quotes, schedule pickups, or verify completed exchanges.
          </p>
        </div>

        <div className="text-xs font-mono-spec text-[#6E7771]">
          Spring Security JWT · BCrypt · Role-Based Access Control
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md rounded-2xl border border-[#E2E4DE] bg-white p-8 shadow-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B635E] hover:text-[#111413] mb-6"
          >
            <ArrowLeft size={14} /> Back to MATLOOP
          </Link>

          <h1 className="font-display text-2xl font-extrabold text-[#111413]">Sign in to workspace</h1>
          <p className="text-xs text-[#5B635E] mt-1 mb-6">
            Sign in with your registered organization email and password
          </p>

          {user && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center justify-between gap-2">
              <span>Signed in as <strong>{user.email}</strong></span>
              <Link to={dashboardPath} className="font-semibold underline shrink-0">Open Dashboard</Link>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#111413] mb-1.5" htmlFor="login-email">
                Work Email
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@organization.com"
                required
                className="w-full rounded-lg border border-[#D4D7D1] px-3.5 py-2.5 text-sm focus:border-[#111413] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111413] mb-1.5" htmlFor="login-password">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full rounded-lg border border-[#D4D7D1] px-3.5 py-2.5 pr-10 text-sm focus:border-[#111413] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5B635E] hover:text-[#111413] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <Button type="submit" variant="dark" size="lg" className="w-full" disabled={submitting}>
              <LogIn size={16} /> {submitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#ECEEE8]">
            <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#5B635E] mb-2.5">
              Seeded Backend Demo Accounts (Prefill):
            </div>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                  }}
                  className="rounded-lg border border-[#D4D7D1] bg-[#F7F7F4] px-3 py-1.5 text-xs font-medium hover:border-[#111413] cursor-pointer"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-xs text-[#5B635E] mt-6">
            New organization?{' '}
            <Link to="/register" className="font-semibold text-[#111413] hover:text-[#16A34A]">
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
