import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Layers,
  ShieldCheck,
  Repeat,
  Lock,
  CheckCircle2,
  Factory,
  Handshake,
  ScanLine,
  FileCheck2,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import Button from '../components/Button';
import Marquee from '../components/Marquee';
import ScrollReveal from '../components/ScrollReveal';
import MaterialCard from '../components/MaterialCard';
import { materialService } from '../services/materialService';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user, dashboardPath } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const heroRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const cardFloatY = useTransform(scrollYProgress, [0, 1], [0, -45]);
  const secondaryFloatY = useTransform(scrollYProgress, [0, 1], [0, -75]);

  useEffect(() => {
    materialService
      .search({ page: 0, size: 6, sort: 'newest' })
      .then((res) => {
        setFeatured(res.content || []);
        setIsPreviewMode(Boolean(res.isPreviewMode));
      })
      .catch(() => setFeatured([]))
      .finally(() => setLoading(false));
  }, []);

  const listMaterialTarget =
    user?.role === 'SUPPLIER' ? '/materials/new' : user ? dashboardPath : '/register';

  return (
    <PublicLayout darkHero>
      {/* HERO SECTION */}
      <section
        ref={heroRef}
        className="relative overflow-hidden bg-[#0B0D0C] text-white pt-32 pb-24 sm:pt-36 sm:pb-32"
      >
        {/* Subtle Parallax Architectural Grid */}
        <motion.div
          style={prefersReduced ? undefined : { y: bgY }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
          />
          <div className="absolute -top-40 right-0 w-[620px] h-[620px] rounded-full bg-[#A3E635]/10 blur-[140px]" />
          <div className="absolute bottom-0 -left-24 w-[420px] h-[420px] rounded-full bg-emerald-500/10 blur-[130px]" />
        </motion.div>

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-7 space-y-7">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-mono-spec text-[#A3E635]"
              >
                <span className="h-2 w-2 rounded-full bg-[#A3E635]" />
                B2B REUSABLE MATERIALS INFRASTRUCTURE
              </motion.div>

              <motion.h1
                initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-extrabold tracking-tight leading-[1.03] text-white"
              >
                Materials deserve{' '}
                <span className="text-[#A3E635]">another life.</span>
              </motion.h1>

              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16 }}
                className="text-base sm:text-lg text-[#B5BDB8] max-w-xl leading-relaxed"
              >
                MATLOOP connects manufacturers, event organizers, and workshops holding surplus offcuts, packaging, fixtures, and equipment with businesses ready to reuse them—backed by condition grading, structured negotiation, atomic reservation, and two-party handover proof.
              </motion.p>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24 }}
                className="flex flex-wrap items-center gap-3.5 pt-1"
              >
                <Button to="/marketplace" variant="primary" size="lg">
                  Explore Materials <ArrowRight size={17} />
                </Button>
                <Button to={listMaterialTarget} variant="ghost" size="lg">
                  List Your Materials <ArrowUpRight size={17} />
                </Button>
              </motion.div>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.34 }}
                className="pt-4 grid grid-cols-3 gap-4 max-w-lg border-t border-white/10"
              >
                {[
                  { label: 'Grading', value: '5 Tiers' },
                  { label: 'Reservation', value: 'Atomic Lock' },
                  { label: 'Verification', value: '2-Party Proof' },
                ].map((spec) => (
                  <div key={spec.label} className="pt-2">
                    <div className="text-[11px] font-mono-spec uppercase tracking-wider text-[#7C857F]">
                      {spec.label}
                    </div>
                    <div className="text-sm font-semibold text-white mt-0.5">{spec.value}</div>
                  </div>
                ))}
              </motion.div>
            </div>

            {/* Right Asymmetrical Product Composition */}
            <div className="lg:col-span-5 relative">
              <motion.div
                style={prefersReduced ? undefined : { y: cardFloatY }}
                initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.65, delay: 0.18 }}
                className="rounded-2xl border border-white/15 bg-[#141816]/90 backdrop-blur-md p-6 shadow-2xl"
              >
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div>
                    <span className="text-[10px] font-mono-spec uppercase tracking-widest text-[#A3E635]">
                      EXCHANGE SPECIFICATION
                    </span>
                    <h3 className="font-display text-lg font-bold text-white mt-1">
                      Kiln-Dried Birch Offcuts
                    </h3>
                  </div>
                  <span className="rounded-full bg-[#A3E635]/15 border border-[#A3E635]/30 px-2.5 py-1 text-[11px] font-mono-spec text-[#A3E635]">
                    NEW_SURPLUS
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-white/5 p-3 border border-white/5">
                    <span className="text-[#8B948E] block">Available Stock</span>
                    <strong className="font-mono-spec text-base text-white mt-0.5 block">140 sheets</strong>
                  </div>
                  <div className="rounded-lg bg-white/5 p-3 border border-white/5">
                    <span className="text-[#8B948E] block">Dimensions</span>
                    <strong className="font-mono-spec text-sm text-white mt-1 block">1200×600×18mm</strong>
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-[#0B0D0C] border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#9CA59F]">1. Request &amp; Counter</span>
                    <span className="text-[#A3E635] font-mono-spec">LOGGED</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#9CA59F]">2. Quantity Reservation</span>
                    <span className="text-[#A3E635] font-mono-spec">LOCKED</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#9CA59F]">3. Handover Confirmation</span>
                    <span className="text-white/80 font-mono-spec">2-PARTY</span>
                  </div>
                </div>
              </motion.div>

              {/* Floating Secondary Chip */}
              <motion.div
                style={prefersReduced ? undefined : { y: secondaryFloatY }}
                initial={prefersReduced ? false : { opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.32 }}
                className="hidden sm:flex items-center gap-3 rounded-xl border border-white/15 bg-[#191F1C]/95 backdrop-blur px-4 py-3 shadow-xl absolute -bottom-8 -left-6"
              >
                <div className="w-9 h-9 rounded-lg bg-[#A3E635] text-[#0B0D0C] flex items-center justify-center">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">Hazardous Materials Blocked</div>
                  <div className="text-[11px] text-[#8B948E]">Automated screening + Verifier moderation</div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. INFINITE HORIZONTAL MARQUEE */}
      <Marquee dark />

      {/* 2. HOW MATLOOP WORKS (4 STEPS) */}
      <section className="py-24 bg-[#F7F7F4]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <ScrollReveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <div>
                <span className="font-mono-spec text-xs uppercase tracking-widest text-[#16A34A] font-semibold">
                  THE EXCHANGE PROTOCOL
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#111413] mt-2">
                  Structured from surplus to verified reuse.
                </h2>
              </div>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111413] hover:text-[#16A34A] transition-colors"
              >
                Read full 7-step protocol <ArrowRight size={16} />
              </Link>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                num: '01',
                icon: Layers,
                title: 'Structured Listing',
                desc: 'Suppliers publish composition, dimensions, condition grade, photos, and dock pickup terms.',
              },
              {
                num: '02',
                icon: Repeat,
                title: 'Quote & Counter-Offer',
                desc: 'Buyers request quantities; suppliers accept, reject, or propose revised terms with full history.',
              },
              {
                num: '03',
                icon: Lock,
                title: 'Atomic Reservation',
                desc: 'Accepted requests lock exact stock in MySQL so two buyers never claim the same units.',
              },
              {
                num: '04',
                icon: CheckCircle2,
                title: 'Verified Handover',
                desc: 'Pickup slot scheduling, two-party quantity confirmation, and independent verifier sign-off.',
              },
            ].map((step, i) => {
              const Icon = step.icon;
              return (
                <ScrollReveal key={step.num} delay={i * 0.08}>
                  <div className="h-full rounded-xl border border-[#E2E4DE] bg-white p-6 hover:border-[#111413]/30 transition-colors flex flex-col">
                    <div className="flex items-center justify-between mb-6">
                      <span className="font-mono-spec text-xs font-semibold text-[#5B635E]">{step.num}</span>
                      <div className="w-9 h-9 rounded-lg bg-[#F0F1EC] text-[#111413] flex items-center justify-center">
                        <Icon size={18} />
                      </div>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#111413]">{step.title}</h3>
                    <p className="text-sm text-[#5B635E] mt-2 leading-relaxed">{step.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. FEATURED MATERIAL LISTINGS */}
      <section className="py-20 bg-white border-y border-[#E2E4DE]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <ScrollReveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <span className="font-mono-spec text-xs uppercase tracking-widest text-[#16A34A] font-semibold">
                  LIVE CATALOG
                </span>
                <h2 className="font-display text-3xl font-extrabold text-[#111413] mt-2">
                  Available reusable materials
                </h2>
              </div>
              <Button to="/marketplace" variant="outline" size="md">
                Browse All Listings <ArrowRight size={15} />
              </Button>
            </div>
          </ScrollReveal>

          {isPreviewMode && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              Preview catalog shown because the Spring Boot backend is currently offline. Connect Spring Boot + MySQL to load live database records and submit requests.
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-80 rounded-xl bg-[#F0F1EC] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.map((item, idx) => (
                <ScrollReveal key={item.id} delay={idx * 0.05}>
                  <MaterialCard item={item} />
                </ScrollReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. WHY BUSINESSES USE MATLOOP */}
      <section className="py-24 bg-[#F7F7F4]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <ScrollReveal>
            <div className="max-w-2xl mb-14">
              <span className="font-mono-spec text-xs uppercase tracking-widest text-[#16A34A] font-semibold">
                DESIGNED FOR OPERATIONS
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#111413] mt-2">
                Built for real warehouse workflows, not classified ads.
              </h2>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <ScrollReveal className="lg:col-span-6">
              <div className="h-full rounded-2xl border border-[#E2E4DE] bg-white p-8 flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-[#111413] text-[#A3E635] flex items-center justify-center mb-5">
                    <Factory size={22} />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#111413]">
                    For Suppliers &amp; Manufacturers
                  </h3>
                  <p className="text-sm text-[#5B635E] mt-3 leading-relaxed">
                    Turn predictable production offcuts, surplus packaging, and retired event fixtures into discoverable inventory—with clear pickup windows and locked quantities once accepted.
                  </p>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-[#2C332F]">
                  <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-[#16A34A]" /> Edit specs safely until stock is committed</li>
                  <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-[#16A34A]" /> Partial-lot allocation across multiple buyers</li>
                  <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-[#16A34A]" /> Full counter-offer audit log per request</li>
                </ul>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.1} className="lg:col-span-6">
              <div className="h-full rounded-2xl border border-[#E2E4DE] bg-white p-8 flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-[#A3E635] text-[#0B0D0C] flex items-center justify-center mb-5">
                    <Handshake size={22} />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#111413]">
                    For Buyers, Workshops &amp; Repair Labs
                  </h3>
                  <p className="text-sm text-[#5B635E] mt-3 leading-relaxed">
                    Filter available materials by composition, condition grade, minimum volume, and city before requesting a lot or scheduling dock collection.
                  </p>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-[#2C332F]">
                  <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-[#16A34A]" /> Real-time remaining stock visibility</li>
                  <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-[#16A34A]" /> Transparent pickup &amp; loading requirements</li>
                  <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-[#16A34A]" /> Discrepancy protection at collection handover</li>
                </ul>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 5. TRUST & VERIFICATION DARK FEATURE SECTION */}
      <section className="py-24 bg-[#0B0D0C] text-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <ScrollReveal className="lg:col-span-5 space-y-5">
              <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A3E635]">
                TRUST &amp; MODERATION
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
                Verified exchanges, never inflated metrics.
              </h2>
              <p className="text-sm sm:text-base text-[#A0A8A2] leading-relaxed">
                MATLOOP separates listed stock from reserved lots and verified exchanges. Independent Network Verifiers review flagged listings and resolve quantity mismatches before any exchange enters circularity totals.
              </p>
              <Button to="/about" variant="ghost" size="md">
                Read Responsible Reporting Policy <ArrowRight size={15} />
              </Button>
            </ScrollReveal>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  icon: ScanLine,
                  title: 'Hazardous Screening',
                  desc: 'Automated rejection of asbestos, toxic chemicals, biohazards, and controlled materials.',
                },
                {
                  icon: Lock,
                  title: 'Pessimistic Stock Locks',
                  desc: 'Row-level database locks prevent double-booking when multiple buyers request the same lot.',
                },
                {
                  icon: FileCheck2,
                  title: 'Two-Party Handover Proof',
                  desc: 'Both supplier and buyer submit confirmed quantities; mismatches automatically escalate to DISPUTED.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Verifier Audit Trail',
                  desc: 'Network verifiers inspect flags, review proof documents, and record verified exchange quantities.',
                },
              ].map((card, i) => {
                const Icon = card.icon;
                return (
                  <ScrollReveal key={card.title} delay={i * 0.06}>
                    <div className="rounded-xl border border-white/10 bg-[#141816] p-6 h-full">
                      <Icon size={20} className="text-[#A3E635] mb-3" />
                      <h3 className="font-display text-base font-bold text-white">{card.title}</h3>
                      <p className="text-xs text-[#9AA39D] mt-2 leading-relaxed">{card.desc}</p>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. PLATFORM WORKFLOW VISUALIZATION */}
      <section className="py-24 bg-[#F7F7F4]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <ScrollReveal>
            <div className="rounded-2xl border border-[#E2E4DE] bg-white p-8 sm:p-12">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10">
                <div>
                  <span className="font-mono-spec text-xs uppercase tracking-widest text-[#16A34A] font-semibold">
                    STATUS-DRIVEN LIFECYCLE
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111413] mt-2">
                    Every state transition is auditable.
                  </h2>
                </div>
                <Button to="/how-it-works" variant="dark" size="sm">
                  Explore Workflow Details <ArrowRight size={14} />
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                {[
                  { state: 'ACTIVE', sub: 'Listed & searchable' },
                  { state: 'PENDING', sub: 'Buyer request sent' },
                  { state: 'COUNTERED', sub: 'Terms negotiated' },
                  { state: 'RESERVED', sub: 'Quantity locked' },
                  { state: 'SCHEDULED', sub: 'Collection slot set' },
                  { state: 'VERIFIED', sub: '2-party confirmed' },
                ].map((node, idx) => (
                  <div
                    key={node.state}
                    className="rounded-xl border border-[#E2E4DE] bg-[#F7F7F4] p-4 flex flex-col justify-between"
                  >
                    <span className="font-mono-spec text-[10px] text-[#5B635E]">0{idx + 1}</span>
                    <div className="mt-3">
                      <div className="font-mono-spec text-xs font-bold text-[#111413]">{node.state}</div>
                      <div className="text-[11px] text-[#5B635E] mt-0.5">{node.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 7. FINAL CTA SECTION */}
      <section className="py-20 bg-[#111413] text-white">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 text-center space-y-6">
          <ScrollReveal>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
              Ready to circulate surplus materials?
            </h2>
            <p className="text-sm sm:text-base text-[#A8B0AA] max-w-xl mx-auto mt-4">
              Create a Supplier, Buyer, or Network Verifier organization account to start listing, requesting, and verifying material exchanges.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3.5 mt-8">
              <Button to="/marketplace" variant="primary" size="lg">
                Browse Marketplace <ArrowRight size={17} />
              </Button>
              <Button to="/register" variant="ghost" size="lg">
                Register Organization
              </Button>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </PublicLayout>
  );
}
