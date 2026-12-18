import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';

export default function Register() {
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
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await authService.register(form);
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
      <div className="hidden lg:flex lg:col-span-4 bg-[#0B0D0C] text-white p-10 flex-col justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#A3E635] text-[#0B0D0C] flex items-center justify-center font-extrabold">
            M
          </div>
          <span className="font-display text-xl font-extrabold tracking-tight">MATLOOP</span>
        </Link>

        <div className="space-y-4">
          <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A3E635]">
            ORGANIZATION ONBOARDING
          </span>
          <h2 className="font-display text-3xl font-extrabold leading-tight">
            Select your circular exchange role.
          </h2>
          <p className="text-sm text-[#A0A8A2] leading-relaxed">
            Register as a Supplier to list surplus lots, a Buyer to request and collect reusable materials, or a Network Verifier to audit flagged listings and handover proofs.
          </p>
        </div>

        <div className="text-xs font-mono-spec text-[#6E7771]">
          Stored securely in MySQL via Spring Data JPA
        </div>
      </div>

      <div className="lg:col-span-8 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-2xl rounded-2xl border border-[#E2E4DE] bg-white p-8 shadow-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B635E] hover:text-[#111413] mb-5"
          >
            <ArrowLeft size={14} /> Back to MATLOOP
          </Link>

          <h1 className="font-display text-2xl font-extrabold text-[#111413]">Register Organization</h1>
          <p className="text-xs text-[#5B635E] mt-1 mb-6">Create your MATLOOP account</p>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Contact Full Name *</label>
                <input
                  value={form.name}
                  onChange={update('name')}
                  required
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm focus:border-[#111413] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Work Email *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={update('email')}
                  required
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm focus:border-[#111413] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Password (min 6 chars) *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    minLength={6}
                    value={form.password}
                    onChange={update('password')}
                    required
                    className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 pr-9 text-sm focus:border-[#111413] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5B635E] hover:text-[#111413] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Account Role *</label>
                <select
                  value={form.role}
                  onChange={update('role')}
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm bg-white focus:border-[#111413] focus:outline-none"
                >
                  <option value="SUPPLIER">Supplier (List reusable materials)</option>
                  <option value="BUYER">Buyer / Reuse Partner (Request materials)</option>
                  <option value="NETWORK_VERIFIER">Network Verifier (Audit &amp; verify)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Organization Name *</label>
                <input
                  value={form.organizationName}
                  onChange={update('organizationName')}
                  required
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm focus:border-[#111413] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Business Type</label>
                <input
                  value={form.businessType}
                  onChange={update('businessType')}
                  placeholder="Manufacturer, Event Organizer, Repair Studio..."
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm focus:border-[#111413] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Phone</label>
                <input
                  value={form.phone}
                  onChange={update('phone')}
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm focus:border-[#111413] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">City</label>
                <input
                  value={form.city}
                  onChange={update('city')}
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm focus:border-[#111413] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Service / Area Code</label>
                <input
                  value={form.serviceArea}
                  onChange={update('serviceArea')}
                  className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm focus:border-[#111413] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Facility Address</label>
              <input
                value={form.address}
                onChange={update('address')}
                className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm focus:border-[#111413] focus:outline-none"
              />
            </div>

            <Button type="submit" variant="dark" size="lg" className="w-full" disabled={submitting}>
              <UserPlus size={16} /> {submitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>

          <p className="text-center text-xs text-[#5B635E] mt-5">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#111413] hover:text-[#16A34A]">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
