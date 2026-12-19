import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Factory,
  Wrench,
  CalendarDays,
  Users,
  CheckCircle2,
  Lock,
  Truck,
  FileCheck2,
  ArrowRight,
  Layers,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import ScrollReveal from '../components/ScrollReveal';
import Button from '../components/Button';

const ORG_ICONS = [Factory, Wrench, CalendarDays, Users];
const CAP_ICONS = [Layers, Lock, Truck, FileCheck2];

export default function Businesses() {
  const { t } = useTranslation();
  const participants = t('businesses.participants', { returnObjects: true }) || [];
  const supplierBenefits = t('businessesExtra.supplierBenefits', { returnObjects: true }) || [];
  const buyerBenefits = t('businessesExtra.buyerBenefits', { returnObjects: true }) || [];
  const capabilities = t('businessesExtra.capabilities', { returnObjects: true }) || [];

  return (
    <PublicLayout darkHero>
      {/* Enterprise Hero */}
      <section className="matloop-hero-gradient text-white pt-32 pb-20 border-b border-white/10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-3xl space-y-5">
            <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A8E63A]">
              {t('businesses.badge')}
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {t('businesses.title')}
            </h1>
            <p className="text-base sm:text-lg text-[#D5DCD6] leading-relaxed">
              {t('businesses.subtitle')}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Button to="/register" variant="primary" size="lg">
                {t('businesses.cta')} <ArrowRight size={17} />
              </Button>
              <Button to="/marketplace" variant="ghost" size="lg">
                {t('businessesExtra.inspectCatalog')}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Target Organization Profiles */}
      <section className="py-20 bg-[#F5F2EC] dark:bg-[#151D1A]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <ScrollReveal>
            <h2 className="font-display text-3xl font-extrabold text-[#171B19] dark:text-[#F2F4EF] mb-10">
              {t('businesses.participantsTitle')}
            </h2>
          </ScrollReveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {participants.map((org, idx) => {
              const Icon = ORG_ICONS[idx % ORG_ICONS.length];
              return (
                <ScrollReveal key={org.title} delay={idx * 0.06}>
                  <div className="h-full rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6">
                    <div className="w-10 h-10 rounded-lg bg-[#234E4B] text-[#A8E63A] flex items-center justify-center mb-4">
                      <Icon size={19} />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#171B19] dark:text-[#F2F4EF]">{org.title}</h3>
                    <p className="text-xs sm:text-sm text-[#737B76] dark:text-[#A8B2AA] mt-2 leading-relaxed">{org.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supplier vs Buyer Value Split */}
      <section className="py-20 bg-white dark:bg-[#1B2520] border-y border-[#E2E3DC] dark:border-[#2D3932]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <ScrollReveal>
              <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] p-8 h-full">
                <span className="font-mono-spec text-xs uppercase tracking-widest text-[#234E4B] dark:text-[#B5F36A] font-semibold">
                  {t('businesses.supplierBenefitsTitle')}
                </span>
                <h3 className="font-display text-2xl font-bold text-[#171B19] dark:text-[#F2F4EF] mt-2 mb-5">
                  {t('businessesExtra.supplierHeadline')}
                </h3>
                <ul className="space-y-3 text-sm text-[#4A524D] dark:text-[#D5DCD6]">
                  {supplierBenefits.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 size={17} className="text-[#234E4B] dark:text-[#B5F36A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.08}>
              <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] p-8 h-full">
                <span className="font-mono-spec text-xs uppercase tracking-widest text-[#234E4B] dark:text-[#B5F36A] font-semibold">
                  {t('businesses.buyerBenefitsTitle')}
                </span>
                <h3 className="font-display text-2xl font-bold text-[#171B19] dark:text-[#F2F4EF] mt-2 mb-5">
                  {t('businessesExtra.buyerHeadline')}
                </h3>
                <ul className="space-y-3 text-sm text-[#4A524D] dark:text-[#D5DCD6]">
                  {buyerBenefits.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 size={17} className="text-[#234E4B] dark:text-[#B5F36A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Enterprise Capability Grid */}
      <section className="py-20 bg-[#F5F2EC] dark:bg-[#151D1A]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {capabilities.map((cap, idx) => {
              const Icon = CAP_ICONS[idx % CAP_ICONS.length];
              return (
                <ScrollReveal key={cap.title} delay={idx * 0.06}>
                  <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 h-full">
                    <Icon size={20} className="text-[#234E4B] dark:text-[#B5F36A] mb-3" />
                    <h4 className="font-display text-base font-bold text-[#171B19] dark:text-[#F2F4EF]">{cap.title}</h4>
                    <p className="text-xs sm:text-sm text-[#737B76] dark:text-[#A8B2AA] mt-2 leading-relaxed">{cap.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Business CTA */}
      <section className="py-20 matloop-cta-gradient text-white">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 text-center space-y-5">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold">
            {t('businessesExtra.finalTitle')}
          </h2>
          <p className="text-sm sm:text-base text-[#D5DCD6]">
            {t('businessesExtra.finalSubtitle')}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Button to="/register" variant="primary" size="lg">
              {t('businesses.cta')} <ArrowRight size={17} />
            </Button>
            <Button to="/login" variant="ghost" size="lg">
              {t('businessesExtra.openDemo')}
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
