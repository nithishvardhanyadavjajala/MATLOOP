import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  PlusCircle,
  Package,
  MessageSquare,
  ArrowLeftRight,
  Repeat2,
  BarChart3,
  UserCircle,
  Bell,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Home,
  Activity,
  History,
  AlertTriangle,
  MailWarning,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { reportService } from '../services/reportService';
import { authService } from '../services/authService';
import { formatLabel } from '../utils/constants';
import LanguageSwitcher from '../components/LanguageSwitcher';
import ThemeToggle from '../components/ThemeToggle';

export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { user, logout, switchWorkspace, dashboardPath } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotif, setShowNotif] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const notifRef = useRef(null);

  const loadNotifications = () => {
    if (!user) return;
    reportService
      .getNotifications()
      .then((data) => {
        const list = data || [];
        setNotifications(list);
        setUnreadCount(list.filter((n) => !n.read).length);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadNotifications();
    if (!user) return undefined;
    const poll = setInterval(() => {
      reportService
        .getUnreadCount()
        .then((res) => {
          if (typeof res?.unreadCount === 'number') {
            setUnreadCount(res.unreadCount);
          }
        })
        .catch(() => {});
    }, 25000);
    return () => clearInterval(poll);
  }, [user?.id, user?.role]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotif(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const markAllRead = async () => {
    try {
      await reportService.markAllNotificationsRead();
      loadNotifications();
    } catch {
      // Ignore transient error
    }
  };

  const handleOpenNotification = async (n) => {
    try {
      if (!n.read) {
        await reportService.markNotificationRead(n.id);
        loadNotifications();
      }
    } catch {
      // Continue navigation cleanly
    }
    setShowNotif(false);
    navigate(n.actionRoute || '/notifications');
  };

  const handleSwitchWorkspace = async (targetRole) => {
    if (!user || user.role === targetRole || user.role === 'NETWORK_VERIFIER' || switching) return;
    setSwitching(true);
    try {
      await switchWorkspace(targetRole);
      navigate(targetRole === 'SUPPLIER' ? '/dashboard/supplier' : '/dashboard/buyer');
    } finally {
      setSwitching(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      const res = await authService.resendVerification(user?.email);
      setResendMsg(res.message || 'Verification email queued');
    } catch {
      setResendMsg('Could not queue verification email.');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isVerifier = user?.role === 'NETWORK_VERIFIER';
  const isSupplier = user?.role === 'SUPPLIER';

  const navItems = isVerifier
    ? [
        { to: '/verifier/workspace', label: t('workspace.verifierWorkspace'), icon: ShieldCheck },
        { to: '/notifications', label: t('workspace.notifications'), icon: Bell },
        { to: '/reports', label: t('workspace.reports'), icon: BarChart3 },
        { to: '/profile', label: t('workspace.profile'), icon: UserCircle },
      ]
    : [
        { to: dashboardPath, label: t('workspace.overview'), icon: LayoutDashboard },
        { to: '/marketplace', label: t('workspace.browseMarketplace'), icon: Search },
        ...(isSupplier
          ? [
              { to: '/materials/new', label: t('workspace.createListing'), icon: PlusCircle },
              { to: '/listings/manage', label: t('workspace.manageListings'), icon: Package },
            ]
          : []),
        { to: '/requests', label: t('workspace.requests'), icon: MessageSquare },
        { to: '/direct-exchanges', label: t('workspace.directExchanges'), icon: Repeat2 },
        { to: '/exchanges', label: t('workspace.exchanges'), icon: ArrowLeftRight },
        { to: '/notifications', label: t('workspace.notifications'), icon: Bell },
        { to: '/reports', label: t('workspace.reports'), icon: BarChart3 },
        { to: '/profile', label: t('workspace.profile'), icon: UserCircle },
      ];

  return (
    <div className="min-h-screen flex matloop-dashboard-canvas text-[#171B19] dark:text-[#F2F4EF]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/45 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Deep Teal Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-68 bg-[#234E4B] text-[#F3ECE9] flex flex-col px-4 py-5 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between pb-5 mb-4 border-b border-white/15">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#A8E63A] text-[#171B19] flex items-center justify-center font-extrabold text-sm">
              M
            </div>
            <div>
              <span className="font-display text-base font-extrabold text-white block leading-none">
                MATLOOP
              </span>
              <span className="text-[10px] font-mono-spec text-[#A8E63A] uppercase tracking-widest">
                {isVerifier ? t('workspace.verifier') : isSupplier ? t('workspace.supplier') : t('workspace.buyer')}
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/80 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* User + Workspace Switcher Card */}
        <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 mb-5">
          <div className="text-sm font-semibold text-white truncate">{user?.name}</div>
          <div className="text-xs text-[#E8E5DF]/80 truncate mt-0.5">{user?.organizationName}</div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#A8E63A]/20 border border-[#A8E63A]/40 px-2.5 py-0.5 text-[10px] font-mono-spec font-semibold text-[#A8E63A] uppercase">
              <ShieldCheck size={11} /> {formatLabel(user?.role)}
            </span>
          </div>

          {/* Single-Account BUYER <-> SUPPLIER Switcher */}
          {!isVerifier && (
            <div className="mt-3 pt-3 border-t border-white/15">
              <div className="text-[10px] font-mono-spec uppercase tracking-wider text-white/70 mb-1.5">
                {t('workspace.switcher')}
              </div>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#183836] p-1">
                {['BUYER', 'SUPPLIER'].map((ws) => {
                  const active = user?.role === ws;
                  return (
                    <button
                      key={ws}
                      type="button"
                      disabled={switching}
                      onClick={() => handleSwitchWorkspace(ws)}
                      className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#A8E63A] text-[#171B19]'
                          : 'text-white/80 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {t(`statuses.${ws}`)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#A8E63A] text-[#171B19] font-semibold'
                      : 'text-[#F3ECE9]/85 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon size={17} />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="pt-4 mt-4 border-t border-white/15 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#E8E5DF]/80 hover:bg-white/10 hover:text-white"
          >
            <Home size={15} /> {t('workspace.publicSite')}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-200 hover:bg-red-500/20 cursor-pointer"
          >
            <LogOut size={17} /> {t('workspace.signOut')}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#151D1A]/95 backdrop-blur border-b border-[#E2E3DC] dark:border-[#2D3932] px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520]"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#171B19] dark:text-[#F2F4EF] truncate">
                {title}
              </h1>
              {subtitle && <p className="text-xs sm:text-sm text-[#737B76] dark:text-[#A8B2AA] truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 relative shrink-0" ref={notifRef}>
            <ThemeToggle />
            <LanguageSwitcher compact />
            {actions}
            <button
              type="button"
              onClick={() => {
                const next = !showNotif;
                setShowNotif(next);
                if (next) loadNotifications();
              }}
              className="relative p-2.5 rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] hover:border-[#234E4B] dark:hover:border-[#4D9185] transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell size={17} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 rounded-full bg-[#234E4B] text-[#A8E63A] text-[10px] font-bold min-w-[18px] h-[18px] flex items-center justify-center px-1">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotif && (
              <div className="absolute right-0 top-[115%] w-80 sm:w-96 max-h-[28rem] overflow-y-auto rounded-xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] shadow-xl p-4 z-50">
                <div className="flex items-center justify-between mb-3">
                  <strong className="text-sm">{t('workspace.recentNotifications')} ({unreadCount})</strong>
                  <div className="flex items-center gap-3">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-xs font-semibold text-[#234E4B] dark:text-[#B5F36A] hover:underline cursor-pointer"
                      >
                        {t('workspace.markAllRead')}
                      </button>
                    )}
                    <Link
                      to="/notifications"
                      onClick={() => setShowNotif(false)}
                      className="text-xs font-semibold text-[#737B76] dark:text-[#A8B2AA] hover:text-[#234E4B] dark:hover:text-[#F2F4EF]"
                    >
                      {t('workspace.viewAll')}
                    </Link>
                  </div>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-[#737B76] dark:text-[#A8B2AA] py-4 text-center">{t('workspace.noNotifications')}</p>
                ) : (
                  <div className="space-y-2">
                    {notifications.slice(0, 8).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleOpenNotification(n)}
                        className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                          n.read
                            ? 'bg-[#F5F2EC]/70 dark:bg-[#151D1A] border-[#E2E3DC] dark:border-[#2D3932]'
                            : 'bg-[#A8E63A]/15 dark:bg-[#B5F36A]/10 border-[#A8E63A]/40 dark:border-[#B5F36A]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#171B19] dark:text-[#F2F4EF] truncate">{n.title}</span>
                          <span className="text-[10px] font-mono-spec text-[#737B76] dark:text-[#A8B2AA] shrink-0">
                            {n.category || n.type}
                          </span>
                        </div>
                        <div className="text-[#737B76] dark:text-[#A8B2AA] mt-0.5 line-clamp-2">{n.message}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
