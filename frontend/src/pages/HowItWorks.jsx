import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  PackagePlus,
  SearchCheck,
  FileText,
  Handshake,
  CalendarClock,
  CheckCheck,
  ShieldAlert,
  ArrowRight,
  Info,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import ScrollReveal from '../components/ScrollReveal';
import Button from '../components/Button';

const STEPS = [
  {
    num: '01',
    role: 'SUPPLIER',
    icon: PackagePlus,
    title: 'Supplier creates a structured listing',
    summary:
      'Suppliers publish surplus offcuts, reusable packaging, event fixtures, or equipment with composition, dimensions, quantity, unit, condition grade, photos, and dock pickup rules.',
    guardrail: 'Automated compliance check rejects hazardous, toxic, or legally controlled materials.',
  },
  {
    num: '02',
    role: 'BUYER',
    icon: SearchCheck,
    title: 'Buyer discovers suitable materials',
    summary:
      'Buyers search and filter live inventory by category, condition grade, minimum available quantity, city, and availability window.',
    guardrail: 'Only active or partially reserved lots with positive remaining stock appear in open discovery.',
  },
  {
    num: '03',
    role: 'BUYER',
    icon: FileText,
    title: 'Buyer requests quantity or quote',
    summary:
      'Buyers submit a specific quantity request, optional handling quote, preferred pickup date, and logistics notes directly against the listing.',
    guardrail: 'Validation ensures a buyer can never request more than the listing’s remaining available stock.',
  },
  {
    num: '04',
    role: 'SUPPLIER + BUYER',
    icon: Handshake,
    title: 'Supplier accepts, rejects, or negotiates',
    summary:
      'Suppliers review incoming requests and either accept immediately, decline, or send a counter-offer with revised quantity or pickup terms. Buyers can accept or counter back.',
    guardrail: 'Every counter-offer is appended to an immutable negotiation timeline; accepted offers lock stock atomically.',
  },
  {
    num: '05',
    role: 'BUYER / SUPPLIER',
    icon: CalendarClock,
    title: 'Collection is scheduled',
    summary:
      'Once agreed stock is reserved into an Exchange record, either participant sets the collection timestamp, dock address, and gate instructions.',
    guardrail: 'Active listings with committed reservations cannot have core specs silently altered.',
  },
  {
    num: '06',
    role: 'BOTH PARTIES',
    icon: CheckCheck,
    title: 'Both parties confirm handover',
    summary:
      'At collection, the supplier confirms the quantity handed over and the buyer confirms the quantity received, optionally attaching a delivery receipt or photo proof.',
    guardrail: 'Matching quantities move to COMPLETED; any mismatch automatically escalates the exchange to DISPUTED.',
  },
  {
    num: '07',
    role: 'NETWORK VERIFIER',
    icon: ShieldAlert,
    title: 'Verifier reviews flags and disputes',
    summary:
      'Independent Network Verifiers moderate flagged listings, resolve disputed handover quantities, and record final verified exchange totals.',
    guardrail: 'Only VERIFIED exchanges count toward official circularity reuse totals.',
  },
];

export default function HowItWorks() {
  const bandRef = useRef(null);
  const timelineRef = useRef(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress: bandScroll } = useScroll({
    target: bandRef,
    offset: ['start end', 'end start'],
  });
  const bandY = useTransform(bandScroll, [0, 1], [30, -30]);

  const { scrollYProgress: lineScroll } = useScroll({
    target: timelineRef,
    offset: ['start 70%', 'end 70%'],
  });

  return (
    <PublicLayout darkHero>
      {/* Editorial Dark Hero */}
      <section className="bg-[#0B0D0C] text-white pt-32 pb-20 border-b border-white/10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-3xl space-y-5">
            <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A3E635]">
              WORKFLOW &amp; GOVERNANCE
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Seven auditable stages from surplus discovery to verified handover.
            </h1>
            <p className="text-base sm:text-lg text-[#A8B0AA] leading-relaxed">
              Every step on MATLOOP is backed by explicit state transitions and MySQL transactions—ensuring neither party loses track of committed quantities or negotiated terms.
            </p>
          </div>

          <div className="mt-10 rounded-xl border border-[#A3E635]/30 bg-[#A3E635]/10 px-5 py-4 flex items-start gap-3 max-w-3xl">
            <Info size={19} className="text-[#A3E635] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[#E4EAD8] leading-relaxed">
              <strong>Platform Scope Clarification:</strong> MATLOOP coordinates B2B reuse exchanges, negotiation logs, reservations, and handover evidence. It is <strong>not</strong> a payment gateway or a regulated waste-disposal service.
            </p>
          </div>
        </div>
      </section>

      {/* Parallax Architectural Split */}
      <section ref={bandRef} className="py-16 bg-[#F0F1EC] border-b border-[#E2E4DE] overflow-hidden">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-3">
              <span className="font-mono-spec text-xs uppercase tracking-widest text-[#16A34A] font-semibold">
                SEPARATION OF CONCERNS
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111413]">
                Why Requests, Exchanges, and Verifications are modeled separately.
              </h2>
              <p className="text-sm text-[#5B635E] leading-relaxed">
                Separating <code className="font-mono-spec text-xs bg-white px-1.5 py-0.5 rounded border">ExchangeRequest</code> from{' '}
                <code className="font-mono-spec text-xs bg-white px-1.5 py-0.5 rounded border">Exchange</code> preserves every counter-offer before reservation, while two-party handover confirmation ensures a verified exchange represents real physical transfer rather than an unfulfilled promise.
              </p>
            </div>
            <motion.div
              style={prefersReduced ? undefined : { y: bandY }}
              className="lg:col-span-6 grid grid-cols-3 gap-3"
            >
              {[
                { label: 'Negotiation', title: 'Request', detail: 'Counter-offer log' },
                { label: 'Reservation', title: 'Exchange', detail: 'Atomic qty lock' },
                { label: 'Audit', title: 'Proof', detail: '2-party signoff' },
              ].map((box) => (
                <div key={box.title} className="rounded-xl border border-[#D4D7D1] bg-white p-5 shadow-sm">
                  <span className="font-mono-spec text-[10px] uppercase text-[#16A34A]">{box.label}</span>
                  <div className="font-display text-lg font-bold text-[#111413] mt-2">{box.title}</div>
                  <div className="text-xs text-[#5B635E] mt-1">{box.detail}</div>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* 7-Step Animated Connecting Timeline */}
      <section ref={timelineRef} className="py-24 bg-[#F7F7F4]">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 relative">
          {/* Animated Vertical Progress Line */}
          <div className="hidden md:block absolute left-[43px] top-6 bottom-6 w-[2px] bg-[#E2E4DE]">
            <motion.div
              style={prefersReduced ? undefined : { scaleY: lineScroll, transformOrigin: 'top' }}
              className="w-full h-full bg-[#16A34A]"
            />
          </div>

          <div className="space-y-8">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <ScrollReveal key={step.num} delay={idx * 0.04}>
                  <div className="relative md:pl-20">
                    <div className="hidden md:flex absolute left-4 top-6 w-12 h-12 rounded-xl bg-[#111413] text-[#A3E635] items-center justify-center font-mono-spec text-xs font-bold shadow-md border-4 border-[#F7F7F4]">
                      {step.num}
                    </div>

                    <div className="rounded-2xl border border-[#E2E4DE] bg-white p-6 sm:p-8 shadow-xs hover:border-[#111413]/30 transition-colors">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="md:hidden font-mono-spec text-xs font-bold text-[#16A34A]">
                            {step.num}
                          </span>
                          <Icon size={18} className="text-[#16A34A]" />
                          <span className="font-mono-spec text-[11px] uppercase tracking-widest text-[#5B635E]">
                            {step.role}
                          </span>
                        </div>
                      </div>

                      <h3 className="font-display text-xl font-bold text-[#111413]">{step.title}</h3>
                      <p className="text-sm text-[#4A524D] mt-2 leading-relaxed">{step.summary}</p>

                      <div className="mt-4 rounded-lg bg-[#F7F7F4] border border-[#E2E4DE] px-3.5 py-2.5 text-xs text-[#2C332F]">
                        <strong className="text-[#111413]">Control Rule:</strong> {step.guardrail}
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>

          <div className="mt-14 text-center">
            <Button to="/marketplace" variant="dark" size="lg">
              Try the Live Marketplace <ArrowRight size={17} />
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
