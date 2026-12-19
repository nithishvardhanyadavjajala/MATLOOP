import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useTranslation } from 'react-i18next';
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

const STEP_ICONS = [
  PackagePlus,
  SearchCheck,
  FileText,
  Handshake,
  CalendarClock,
  CheckCheck,
  ShieldAlert,
];

export default function HowItWorks() {
  const { t } = useTranslation();
  const bandRef = useRef(null);
  const timelineRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const translatedSteps = t('howItWorks.steps', { returnObjects: true }) || [];
  const translatedRoles = t('howItWorksExtra.roles', { returnObjects: true }) || [];
  const steps = STEP_ICONS.map((icon, idx) => ({
    num: String(idx + 1).padStart(2, '0'),
    icon,
    role: translatedRoles[idx] || '',
    title: translatedSteps[idx]?.title || '',
    summary: translatedSteps[idx]?.desc || '',
  }));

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
      <section className="matloop-hero-gradient text-white pt-32 pb-20 border-b border-white/10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-3xl space-y-5">
            <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A8E63A]">
              {t('howItWorks.badge')}
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {t('howItWorks.title')}
            </h1>
            <p className="text-base sm:text-lg text-[#D5DCD6] leading-relaxed">
              {t('howItWorks.subtitle')}
            </p>
          </div>

          <div className="mt-10 rounded-xl border border-[#A8E63A]/30 bg-[#A8E63A]/10 px-5 py-4 flex items-start gap-3 max-w-3xl">
            <Info size={19} className="text-[#A8E63A] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[#E4EAD8] leading-relaxed">
              {t('howItWorks.notice')}
            </p>
          </div>
        </div>
      </section>

      {/* Parallax Architectural Split */}
      <section ref={bandRef} className="py-16 bg-[#ECEAE3] dark:bg-[#151D1A] border-b border-[#E2E3DC] dark:border-[#2D3932] overflow-hidden">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-3">
              <span className="font-mono-spec text-xs uppercase tracking-widest text-[#234E4B] dark:text-[#B5F36A] font-semibold">
                {t('howItWorksExtra.sepTag')}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#171B19] dark:text-[#F2F4EF]">
                {t('howItWorksExtra.sepTitle')}
              </h2>
              <p className="text-sm text-[#737B76] dark:text-[#A8B2AA] leading-relaxed">
                {t('howItWorksExtra.sepDesc')}
              </p>
            </div>
            <motion.div
              style={prefersReduced ? undefined : { y: bandY }}
              className="lg:col-span-6 grid grid-cols-3 gap-3"
            >
              {[
                t('howItWorksExtra.boxNegotiation', { returnObjects: true }),
                t('howItWorksExtra.boxReservation', { returnObjects: true }),
                t('howItWorksExtra.boxAudit', { returnObjects: true }),
              ].map((box) => (
                <div key={box.title} className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-5 shadow-sm">
                  <span className="font-mono-spec text-[10px] uppercase text-[#234E4B] dark:text-[#B5F36A]">{box.label}</span>
                  <div className="font-display text-lg font-bold text-[#171B19] dark:text-[#F2F4EF] mt-2">{box.title}</div>
                  <div className="text-xs text-[#737B76] dark:text-[#A8B2AA] mt-1">{box.detail}</div>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* 7-Step Animated Connecting Timeline */}
      <section ref={timelineRef} className="py-24 bg-[#F5F2EC] dark:bg-[#101513]">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 relative">
          {/* Animated Vertical Progress Line */}
          <div className="hidden md:block absolute left-[43px] top-6 bottom-6 w-[2px] bg-[#ECEAE3] dark:bg-[#222F29]">
            <motion.div
              style={prefersReduced ? undefined : { scaleY: lineScroll, transformOrigin: 'top' }}
              className="w-full h-full bg-[#234E4B] dark:bg-[#4D9185]"
            />
          </div>

          <div className="space-y-8">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <ScrollReveal key={step.num} delay={idx * 0.04}>
                  <div className="relative md:pl-20">
                    <div className="hidden md:flex absolute left-4 top-6 w-12 h-12 rounded-xl bg-[#171B19] dark:bg-[#234E4B] text-[#A8E63A] items-center justify-center font-mono-spec text-xs font-bold shadow-md border-4 border-[#F5F2EC] dark:border-[#101513]">
                      {step.num}
                    </div>

                    <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 sm:p-8 shadow-xs hover:border-[#234E4B]/40 dark:hover:border-[#4D9185] transition-colors">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="md:hidden font-mono-spec text-xs font-bold text-[#234E4B] dark:text-[#B5F36A]">
                            {step.num}
                          </span>
                          <Icon size={18} className="text-[#234E4B] dark:text-[#B5F36A]" />
                          <span className="font-mono-spec text-[11px] uppercase tracking-widest text-[#737B76] dark:text-[#A8B2AA]">
                            {step.role}
                          </span>
                        </div>
                      </div>

                      <h3 className="font-display text-xl font-bold text-[#171B19] dark:text-[#F2F4EF]">{step.title}</h3>
                      <p className="text-sm text-[#737B76] dark:text-[#A8B2AA] mt-2 leading-relaxed">{step.summary}</p>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>

          <div className="mt-14 text-center">
            <Button to="/marketplace" variant="dark" size="lg">
              {t('howItWorksExtra.tryMarketplace')} <ArrowRight size={17} />
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
