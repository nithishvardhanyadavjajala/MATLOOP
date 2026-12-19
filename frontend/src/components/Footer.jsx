import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { t } = useTranslation();
  const { user } = useAuth();

  return (
    <footer className="matloop-hero-gradient text-[#E8E5DF] border-t border-[#153735] dark:border-[#2D3932]">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/15">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5 text-white">
              <div className="w-8 h-8 rounded-lg bg-[#A8E63A] text-[#171B19] flex items-center justify-center font-extrabold text-sm">
                M
              </div>
              <span className="font-display text-lg font-extrabold tracking-tight">MATLOOP</span>
            </div>
            <p className="text-sm leading-relaxed max-w-sm text-[#F5F2EC]/90">
              {t('footer.tagline')}
            </p>
            <p className="text-xs text-[#F5F2EC]/70 max-w-sm">
              {t('footer.disclaimer')}
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-mono-spec uppercase tracking-widest text-white">{t('footer.platform')}</h4>
            <ul className="space-y-2 text-sm">
              {user && (
                <li><Link to="/marketplace" className="hover:text-[#A8E63A] transition-colors">{t('nav.marketplace')}</Link></li>
              )}
              <li><Link to="/how-it-works" className="hover:text-[#A8E63A] transition-colors">{t('nav.howItWorks')}</Link></li>
              <li><Link to="/businesses" className="hover:text-[#A8E63A] transition-colors">{t('nav.businesses')}</Link></li>
              <li><Link to="/about" className="hover:text-[#A8E63A] transition-colors">{t('nav.about')}</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-mono-spec uppercase tracking-widest text-white">{t('footer.workspaces')}</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/register" className="hover:text-[#A8E63A] transition-colors">{t('footer.onboarding')}</Link></li>
              <li><Link to="/login" className="hover:text-[#A8E63A] transition-colors">{t('footer.login')}</Link></li>
              <li><Link to="/verify-email" className="hover:text-[#A8E63A] transition-colors">{t('footer.verifyEmail')}</Link></li>
              <li><Link to="/reports" className="hover:text-[#A8E63A] transition-colors">{t('footer.reports')}</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-mono-spec uppercase tracking-widest text-white">{t('footer.sdgTitle')}</h4>
            <p className="text-xs leading-relaxed text-[#F5F2EC]/75">
              {t('footer.sdgDesc')}
            </p>
            <div className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-mono-spec text-[#A8E63A]">
              Spring Boot · Flyway · MySQL · React
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F5F2EC]/70">
          <span>© {new Date().getFullYear()} {t('footer.copyright')}</span>
          <span>{t('footer.prohibited')}</span>
        </div>
      </div>
    </footer>
  );
}
