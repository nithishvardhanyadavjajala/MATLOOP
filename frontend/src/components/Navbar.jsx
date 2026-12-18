import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import Button from './Button';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/marketplace', label: 'Marketplace' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/businesses', label: 'Businesses' },
  { to: '/about', label: 'About' },
];

export default function Navbar({ darkHero = false }) {
  const { user, dashboardPath } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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
          ? 'bg-transparent text-white border-b border-white/10'
          : 'bg-[#F7F7F4]/92 backdrop-blur-md text-[#111413] border-b border-[#E2E4DE] shadow-[0_1px_12px_rgba(0,0,0,0.04)]'
      }`}
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 h-[72px] flex items-center justify-between gap-6">
        {/* Left: Brand Mark */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
              isTransparent ? 'bg-[#A3E635] text-[#0B0D0C]' : 'bg-[#111413] text-[#A3E635]'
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
                isTransparent ? 'text-white/60' : 'text-[#5B635E]'
              }`}
            >
              Circular B2B
            </span>
          </div>
        </Link>

        {/* Middle: Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `relative px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? isTransparent
                      ? 'text-[#A3E635]'
                      : 'text-[#111413] font-semibold'
                    : isTransparent
                    ? 'text-white/80 hover:text-white'
                    : 'text-[#5B635E] hover:text-[#111413]'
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
                        isTransparent ? 'bg-[#A3E635]' : 'bg-[#16A34A]'
                      }`}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right: Auth CTAs */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {user ? (
            <Button to={dashboardPath} variant={isTransparent ? 'primary' : 'dark'} size="sm">
              Open Workspace <ArrowUpRight size={15} />
            </Button>
          ) : (
            <>
              <Link
                to="/login"
                className={`px-3.5 py-2 text-sm font-medium transition-colors ${
                  isTransparent ? 'text-white/85 hover:text-white' : 'text-[#111413] hover:text-[#16A34A]'
                }`}
              >
                Login
              </Link>
              <Button to="/register" variant={isTransparent ? 'primary' : 'dark'} size="sm">
                Get Started <ArrowUpRight size={15} />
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
            className="lg:hidden bg-[#111413] text-white border-t border-white/10 overflow-hidden"
          >
            <div className="px-5 py-5 flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-white/10 text-[#A3E635]' : 'text-white/80 hover:bg-white/5'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="pt-3 mt-2 border-t border-white/10 flex flex-col gap-2">
                {user ? (
                  <Button to={dashboardPath} variant="primary" onClick={() => setMobileOpen(false)}>
                    Open Workspace
                  </Button>
                ) : (
                  <>
                    <Button to="/login" variant="ghost" onClick={() => setMobileOpen(false)}>
                      Login
                    </Button>
                    <Button to="/register" variant="primary" onClick={() => setMobileOpen(false)}>
                      Get Started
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
