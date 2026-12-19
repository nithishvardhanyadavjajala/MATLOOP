import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import Button from './Button';
import LanguageSwitcher from './LanguageSwitcher';
import ThemeToggle from './ThemeToggle';

export default function Navbar({ darkHero = false }) {
  const { user, dashboardPath } = useAuth();
  const { t } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = user
    ? [
        { to: '/', label: t('nav.home'), end: true },
        { to: '/marketplace', label: t('nav.marketplace') },
        { to: '/how-it-works', label: t('nav.howItWorks') },
        { to: '/businesses', label: t('nav.businesses') },
        { to: '/about', label: t('nav.about') },
      ]
    : [
        { to: '/', label: t('nav.home'), end: true },
        { to: '/how-it-works', label: t('nav.howItWorks') },
        { to: '/businesses', label: t('nav.businesses') },
        { to: '/about', label: t('nav.about') },
      ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isTransparent = darkHero && !scrolled && !mobileOpen;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        isTransparent
          ? 'bg-transparent text-white border-b border-white/15'
          : 'bg-[#F5F2EC]/95 dark:bg-[#101513]/95 backdrop-blur-md text-[#171B19] dark:text-[#F2F4EF] border-b border-[#E2E3DC] dark:border-[#2D3932] shadow-[0_1px_12px_rgba(23,27,25,0.05)]'
      }`}
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
        {/* Left: Brand Mark */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
              isTransparent ? 'bg-[#A8E63A] text-[#171B19]' : 'bg-[#234E4B] text-[#A8E63A]'
            }`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 12a8 8 0 0 1 13.66-5.66L20 8.5M20 4v4.5h-4.5"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M20 12a8 8 0 0 1-13.66 5.66L4 15.5M4 20v-4.5h4.5"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="leading-none">
            <span className="font-display text-lg font-extrabold tracking-tight block">MATLOOP</span>
            <span
              className={`text-[10px] font-mono-spec uppercase tracking-widest ${
                isTransparent ? 'text-white/70' : 'text-[#737B76] dark:text-[#A8B2AA]'
              }`}
            >
              {t('brandTag')}
            </span>
          </div>
        </Link>

        {/* Middle: Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `relative px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? isTransparent
                      ? 'text-[#A8E63A]'
                      : 'text-[#234E4B] dark:text-[#B5F36A] font-semibold'
                    : isTransparent
                    ? 'text-white/85 hover:text-white'
                    : 'text-[#737B76] dark:text-[#A8B2AA] hover:text-[#171B19] dark:hover:text-[#F2F4EF]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {link.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      className={`absolute left-3.5 right-3.5 -bottom-[1px] h-[2px] rounded-full ${
                        isTransparent ? 'bg-[#A8E63A]' : 'bg-[#234E4B]'
                      }`}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right: Theme + Language + Auth CTAs */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <ThemeToggle transparent={isTransparent} />
          <LanguageSwitcher compact dark={isTransparent} />
          {user ? (
            <Button to={dashboardPath} variant={isTransparent ? 'primary' : 'dark'} size="sm">
              {t('nav.openWorkspace')} <ArrowUpRight size={15} />
            </Button>
          ) : (
            <>
              <Link
                to="/login"
                className={`px-3 py-2 text-sm font-medium transition-colors ${
                  isTransparent
                    ? 'text-white/90 hover:text-white'
                    : 'text-[#171B19] dark:text-[#F2F4EF] hover:text-[#234E4B] dark:hover:text-[#B5F36A]'
                }`}
              >
                {t('nav.login')}
              </Link>
              <Button to="/register" variant={isTransparent ? 'primary' : 'dark'} size="sm">
                {t('nav.getStarted')} <ArrowUpRight size={15} />
              </Button>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="lg:hidden p-2 rounded-lg border border-current/20"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-[#234E4B] text-white border-t border-white/10 overflow-hidden"
          >
            <div className="px-5 py-5 flex flex-col gap-2">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-white/15 text-[#A8E63A]' : 'text-white/85 hover:bg-white/10'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="pt-2 flex flex-wrap items-center gap-2">
                <LanguageSwitcher dark />
                <ThemeToggle transparent />
              </div>
              <div className="pt-3 mt-2 border-t border-white/15 flex flex-col gap-2">
                {user ? (
                  <Button to={dashboardPath} variant="primary" onClick={() => setMobileOpen(false)}>
                    {t('nav.openWorkspace')}
                  </Button>
                ) : (
                  <>
                    <Button to="/login" variant="ghost" onClick={() => setMobileOpen(false)}>
                      {t('nav.login')}
                    </Button>
                    <Button to="/register" variant="primary" onClick={() => setMobileOpen(false)}>
                      {t('nav.getStarted')}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
