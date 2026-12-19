import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  ArrowUpRight,
  Layers,
  ShieldCheck,
  Repeat,
  Lock,
  CheckCircle2,
  Factory,
  Boxes,
  PackageCheck,
  FileCheck2,
  Recycle,
  Scale,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import Button from '../components/Button';
import Marquee from '../components/Marquee';
import ScrollReveal from '../components/ScrollReveal';
import { useAuth } from '../context/AuthContext';

const CATEGORY_STREAMS = [
  { key: 'WOOD', icon: Layers, unitLabel: 'kg / pallets' },
  { key: 'METAL', icon: Scale, unitLabel: 'kg / bars' },
  { key: 'PLASTIC', icon: Recycle, unitLabel: 'units / kg' },
  { key: 'PAPER_CARDBOARD', icon: Boxes, unitLabel: 'units / tons' },
  { key: 'PACKAGING', icon: PackageCheck, unitLabel: 'crates / reels' },
  { key: 'INDUSTRIAL_EQUIPMENT', icon: Factory, unitLabel: 'units / sets' },
];

export default function Home() {
  const { user, dashboardPath } = useAuth();
  const { t } = useTranslation();

  const heroRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const cardFloatY = useTransform(scrollYProgress, [0, 1], [0, -32]);

  const primaryCtaTarget = user ? dashboardPath : '/register';
  const secondaryCtaTarget = user ? '/how-it-works' : '/login';

  const workflowSteps = [
    { num: '01', icon: Layers, title: t('home.step1Title'), desc: t('home.step1Desc') },
    { num: '02', icon: Lock, title: t('home.step2Title'), desc: t('home.step2Desc') },
    { num: '03', icon: Repeat, title: t('home.step3Title'), desc: t('home.step3Desc') },
    { num: '04', icon: ShieldCheck, title: t('home.step4Title'), desc: t('home.step4Desc') },
  ];

  return (
    <PublicLayout darkHero>
      {/* HERO SECTION (Platform Narrative Only — No Marketplace Products Rendered Here) */}
      <section ref={heroRef} className="relative overflow-hidden matloop-hero-gradient text-white pt-32 pb-24 sm:pt-36 sm:pb-28">
        <motion.div
          style={prefersReduced ? undefined : { y: bgY }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
          />
        </motion.div>

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-7">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-mono-spec tracking-widest text-[#A8E63A]"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#A8E63A]" />
                {t('hero.badge')}
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06]"
              >
                {t('hero.headline')}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16 }}
                className="text-base sm:text-lg text-[#F5F2EC]/85 max-w-2xl leading-relaxed"
              >
                {t('hero.subtitle')}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24 }}
                className="flex flex-wrap items-center gap-3.5 pt-1"
              >
                <Button to={primaryCtaTarget} variant="primary" size="lg">
                  {user ? t('nav.openWorkspace') : t('nav.getStarted')} <ArrowRight size={17} />
                </Button>
                <Button to={secondaryCtaTarget} variant="ghost" size="lg">
                  {user ? t('nav.howItWorks') : t('nav.login')} <ArrowUpRight size={17} />
                </Button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.36 }}
                className="pt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#F5F2EC]/75"
              >
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-[#A8E63A]" /> {t('hero.trustPill1')}
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-[#A8E63A]" /> {t('hero.trustPill2')}
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-[#A8E63A]" /> {t('hero.trustPill3')}
                </span>
              </motion.div>
            </div>

            {/* Right Architectural Platform Architecture Card (No Live Inventory) */}
            <motion.div
              style={prefersReduced ? undefined : { y: cardFloatY }}
              className="lg:col-span-5"
            >
              <div className="rounded-2xl border border-white/15 bg-[#153735]/85 backdrop-blur-md p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                  <div>
                    <span className="text-[10px] font-mono-spec uppercase tracking-widest text-[#A8E63A]">
                      SDG 12 · SDG 9 PROTOCOL
                    </span>
                    <h2 className="font-display text-lg font-bold text-white mt-0.5">
                      Circular Governance Engine
                    </h2>
                  </div>
                  <ShieldCheck size={22} className="text-[#A8E63A]" />
                </div>

                <div className="space-y-3 text-xs">
                  {[
                    { code: 'GATE-01', title: 'Verified Organization Emails', sub: 'Mandatory SHA-256 verification before trading' },
                    { code: 'LOCK-02', title: 'MySQL Atomic Reservations', sub: 'Pessimistic row locking prevents over-allocation' },
                    { code: 'ISO-03', title: 'Same-Org Purchase Prevention', sub: 'Organizations cannot self-purchase own lots' },
                    { code: 'OTP-04', title: '6-Digit Handover & Verifier Audit', sub: 'Audited quantities only enter verified totals' },
                  ].map((item) => (
                    <div
                      key={item.code}
                      className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 flex items-start gap-3"
                    >
                      <span className="font-mono-spec text-[10px] text-[#A8E63A] font-semibold mt-0.5 shrink-0">
                        {item.code}
                      </span>
                      <div>
                        <div className="font-semibold text-white">{item.title}</div>
                        <div className="text-[#F5F2EC]/70 mt-0.5">{item.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* INFINITE SCROLLING MARQUEE */}
      <Marquee />

      {/* FOUR GOVERNED WORKFLOW STAGES */}
      <section className="py-20 bg-[#F5F2EC] dark:bg-[#101513]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <ScrollReveal>
            <div className="max-w-2xl mb-12">
              <span className="text-xs font-mono-spec uppercase tracking-widest text-[#234E4B] dark:text-[#B5F36A]">
                01 // LIFECYCLE
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold mt-2">{t('home.howTitle')}</h2>
              <p className="text-sm sm:text-base text-[#737B76] dark:text-[#A8B2AA] mt-2">{t('home.howSubtitle')}</p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {workflowSteps.map((st, idx) => {
              const Icon = st.icon;
              return (
                <ScrollReveal key={st.num} delay={idx * 0.06}>
                  <div className="h-full rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 flex flex-col justify-between shadow-xs hover:border-[#234E4B]/50 transition-colors">
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <span className="font-mono-spec text-xs font-bold text-[#234E4B] dark:text-[#B5F36A]">
                          {st.num}
                        </span>
                        <div className="w-10 h-10 rounded-xl bg-[#ECEAE3] dark:bg-[#222F29] text-[#234E4B] dark:text-[#B5F36A] flex items-center justify-center">
                          <Icon size={18} />
                        </div>
                      </div>
                      <h3 className="font-display text-lg font-bold">{st.title}</h3>
                      <p className="text-xs sm:text-sm text-[#737B76] dark:text-[#A8B2AA] mt-2 leading-relaxed">
                        {st.desc}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* SUPPORTED MATERIAL STREAMS (CAPABILITY SHOWCASE — NO FAKE/LIVE INVENTORY) */}
      <section className="py-20 bg-[#ECEAE3] dark:bg-[#151D1A] border-y border-[#E2E3DC] dark:border-[#2D3932]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs font-mono-spec uppercase tracking-widest text-[#234E4B] dark:text-[#B5F36A]">
                02 // {t('home.marqueeLabel')}
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold mt-2">{t('home.streamsTitle')}</h2>
              <p className="text-sm text-[#737B76] dark:text-[#A8B2AA] mt-2">{t('home.streamsSubtitle')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CATEGORY_STREAMS.map((stream, i) => {
              const Icon = stream.icon;
              return (
                <ScrollReveal key={stream.key} delay={i * 0.05}>
                  <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-[#234E4B] text-[#A8E63A] flex items-center justify-center shrink-0">
                      <Icon size={20} />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold">{t(`statuses.${stream.key}`)}</h3>
                      <div className="text-[11px] font-mono-spec text-[#737B76] dark:text-[#A8B2AA] mt-1">
                        {stream.unitLabel}
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* TRUST ARCHITECTURE & FINAL CTA */}
      <section className="py-20 bg-[#F5F2EC] dark:bg-[#101513]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="rounded-3xl matloop-cta-gradient text-white p-8 sm:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 shadow-xl">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-mono-spec text-[#A8E63A] uppercase tracking-widest">
                <FileCheck2 size={14} /> {t('home.whyTitle')}
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
                {t('home.ctaTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[#F5F2EC]/85">
                {t('home.ctaSubtitle')}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Button to="/register" variant="primary" size="lg">
                {t('home.ctaButton')} <ArrowRight size={16} />
              </Button>
              <Button to="/how-it-works" variant="ghost" size="lg">
                {t('nav.howItWorks')}
              </Button>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
