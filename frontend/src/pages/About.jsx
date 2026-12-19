import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, BarChart3, Scale, Compass, ArrowRight } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import ScrollReveal from '../components/ScrollReveal';
import Button from '../components/Button';

export default function About() {
  const { t } = useTranslation();

  return (
    <PublicLayout darkHero>
      {/* Editorial Mission Hero */}
      <section className="matloop-hero-gradient text-white pt-32 pb-20 border-b border-white/10">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 space-y-5">
          <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A8E63A]">
            {t('about.badge')}
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            {t('about.title')}
          </h1>
          <p className="text-base sm:text-lg text-[#D5DCD6] leading-relaxed max-w-3xl">
            {t('about.subtitle')}
          </p>
        </div>
      </section>

      {/* Problem & Approach */}
      <section className="py-20 bg-[#F5F2EC] dark:bg-[#151D1A]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <ScrollReveal>
            <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-8 h-full">
              <Compass size={22} className="text-[#234E4B] dark:text-[#B5F36A] mb-4" />
              <h2 className="font-display text-2xl font-bold text-[#171B19] dark:text-[#F2F4EF]">{t('aboutExtra.problemTitle')}</h2>
              <p className="text-sm text-[#4A524D] dark:text-[#A8B2AA] mt-3 leading-relaxed">
                {t('aboutExtra.problemDesc')}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.08}>
            <div className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-8 h-full">
              <ShieldCheck size={22} className="text-[#234E4B] dark:text-[#B5F36A] mb-4" />
              <h2 className="font-display text-2xl font-bold text-[#171B19] dark:text-[#F2F4EF]">{t('aboutExtra.approachTitle')}</h2>
              <p className="text-sm text-[#4A524D] dark:text-[#A8B2AA] mt-3 leading-relaxed">
                {t('aboutExtra.approachDesc')}
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Trust, Transparency & Responsible Reporting */}
      <section className="py-20 bg-white dark:bg-[#1B2520] border-y border-[#E2E3DC] dark:border-[#2D3932]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 space-y-10">
          <ScrollReveal>
            <div className="max-w-3xl">
              <span className="font-mono-spec text-xs uppercase tracking-widest text-[#234E4B] dark:text-[#B5F36A] font-semibold">
                {t('aboutExtra.integrityBadge')}
              </span>
              <h2 className="font-display text-3xl font-extrabold text-[#171B19] dark:text-[#F2F4EF] mt-2">
                {t('aboutExtra.integrityTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[#737B76] dark:text-[#A8B2AA] mt-3 leading-relaxed">
                {t('aboutExtra.integrityDesc')}
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ScrollReveal>
              <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] p-7 h-full">
                <Scale size={20} className="text-[#234E4B] dark:text-[#B5F36A] mb-3" />
                <h3 className="font-display text-lg font-bold text-[#171B19] dark:text-[#F2F4EF]">
                  {t('aboutExtra.sdg12Title')}
                </h3>
                <p className="text-sm text-[#4A524D] dark:text-[#A8B2AA] mt-2 leading-relaxed">
                  {t('aboutExtra.sdg12Desc')}
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.08}>
              <div className="rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-[#F5F2EC] dark:bg-[#151D1A] p-7 h-full">
                <BarChart3 size={20} className="text-[#234E4B] dark:text-[#B5F36A] mb-3" />
                <h3 className="font-display text-lg font-bold text-[#171B19] dark:text-[#F2F4EF]">
                  {t('aboutExtra.sdg9Title')}
                </h3>
                <p className="text-sm text-[#4A524D] dark:text-[#A8B2AA] mt-2 leading-relaxed">
                  {t('aboutExtra.sdg9Desc')}
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 matloop-cta-gradient text-white">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 text-center space-y-5">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold">
            {t('aboutExtra.ctaTitle')}
          </h2>
          <p className="text-sm sm:text-base text-[#D5DCD6]">
            {t('aboutExtra.ctaDesc')}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Button to="/marketplace" variant="primary" size="lg">
              {t('aboutExtra.exploreCta')} <ArrowRight size={17} />
            </Button>
            <Button to="/how-it-works" variant="ghost" size="lg">
              {t('aboutExtra.howCta')}
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
