import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#0B0D0C] text-[#A0A8A2] border-t border-white/10">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5 text-white">
              <div className="w-8 h-8 rounded-lg bg-[#A3E635] text-[#0B0D0C] flex items-center justify-center font-extrabold text-sm">
                M
              </div>
              <span className="font-display text-lg font-extrabold tracking-tight">MATLOOP</span>
            </div>
            <p className="text-sm leading-relaxed max-w-sm">
              Materials deserve another life. MATLOOP coordinates transparent B2B reuse exchanges—from structured condition grading to verified two-party handover.
            </p>
            <p className="text-xs text-[#6E7771] max-w-sm">
              Notice: MATLOOP is a reuse exchange coordination platform, not a payment gateway or regulated hazardous waste-disposal service.
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-mono-spec uppercase tracking-widest text-white">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/marketplace" className="hover:text-[#A3E635] transition-colors">Marketplace</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#A3E635] transition-colors">How It Works</Link></li>
              <li><Link to="/businesses" className="hover:text-[#A3E635] transition-colors">For Businesses</Link></li>
              <li><Link to="/about" className="hover:text-[#A3E635] transition-colors">About MATLOOP</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-mono-spec uppercase tracking-widest text-white">Accounts</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/register" className="hover:text-[#A3E635] transition-colors">Supplier Onboarding</Link></li>
              <li><Link to="/register" className="hover:text-[#A3E635] transition-colors">Buyer Registration</Link></li>
              <li><Link to="/login" className="hover:text-[#A3E635] transition-colors">Verifier Portal</Link></li>
              <li><Link to="/reports" className="hover:text-[#A3E635] transition-colors">Circularity Reports</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-mono-spec uppercase tracking-widest text-white">Architecture &amp; SDG</h4>
            <p className="text-xs leading-relaxed text-[#7E8781]">
              Aligned with SDG 12 (Responsible Consumption &amp; Production) and SDG 9 (Industry, Innovation &amp; Infrastructure). Metrics reflect recorded database events only.
            </p>
            <div className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-mono-spec text-[#A3E635]">
              Spring Boot · JWT · MySQL · React
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6E7771]">
          <span>© {new Date().getFullYear()} MATLOOP Circular Exchange. Built for verified local reuse.</span>
          <span>Hazardous, restricted, and legally controlled materials are strictly prohibited.</span>
        </div>
      </div>
    </footer>
  );
}
