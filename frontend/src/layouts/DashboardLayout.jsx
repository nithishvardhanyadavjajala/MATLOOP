import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  PlusCircle,
  Package,
  MessageSquare,
  ArrowLeftRight,
  BarChart3,
  UserCircle,
  Bell,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Home,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { reportService } from '../services/reportService';
import { formatLabel } from '../utils/constants';

export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { user, logout, dashboardPath } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);

  const loadNotifications = () => {
    if (!user) return;
    reportService
      .getNotifications()
      .then((data) => setNotifications(data || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadNotifications();
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    await reportService.markAllNotificationsRead();
    loadNotifications();
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: dashboardPath, label: 'Overview', icon: LayoutDashboard },
    { to: '/marketplace', label: 'Browse Marketplace', icon: Search },
  ];

  if (user?.role === 'SUPPLIER') {
    navItems.push(
      { to: '/materials/new', label: 'Create Listing', icon: PlusCircle },
      { to: '/listings/manage', label: 'Manage Listings', icon: Package }
    );
  }

  navItems.push(
    { to: '/requests', label: 'Requests & Negotiation', icon: MessageSquare },
    {
      to: '/exchanges',
      label: user?.role === 'NETWORK_VERIFIER' ? 'Verify Exchanges' : 'Exchanges & Handover',
      icon: ArrowLeftRight,
    },
    { to: '/reports', label: 'Circularity Reports', icon: BarChart3 },
    { to: '/profile', label: 'Organization Profile', icon: UserCircle }
  );

  return (
    <div className="min-h-screen flex bg-[#F7F7F4] text-[#111413]">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-[#0B0D0C] text-[#D8DDD9] flex flex-col px-4 py-5 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between pb-5 mb-5 border-b border-white/10">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#A3E635] text-[#0B0D0C] flex items-center justify-center font-extrabold text-sm">
              M
            </div>
            <div>
              <span className="font-display text-base font-extrabold text-white block leading-none">
                MATLOOP
              </span>
              <span className="text-[10px] font-mono-spec text-[#8C948E] uppercase tracking-widest">
                Workspace
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/70 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* User Card */}
        <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 mb-5">
          <div className="text-sm font-semibold text-white truncate">{user?.name}</div>
          <div className="text-xs text-[#9AA39D] truncate mt-0.5">{user?.organizationName}</div>
          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#A3E635]/15 border border-[#A3E635]/30 px-2.5 py-0.5 text-[10px] font-mono-spec font-semibold text-[#A3E635] uppercase">
            <ShieldCheck size={11} /> {formatLabel(user?.role)}
          </div>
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
                      ? 'bg-[#A3E635] text-[#0B0D0C] font-semibold'
                      : 'text-[#A8B0AA] hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="pt-4 mt-4 border-t border-white/10 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#9AA39D] hover:bg-white/5 hover:text-white"
          >
            <Home size={15} /> Public Website
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-300 hover:bg-red-500/10 cursor-pointer"
          >
            <LogOut size={17} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-[#E2E4DE] px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#D4D7D1] bg-white"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#111413] truncate">
                {title}
              </h1>
              {subtitle && <p className="text-xs sm:text-sm text-[#5B635E] truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3 relative shrink-0">
            {actions}
            <button
              type="button"
              onClick={() => setShowNotif((s) => !s)}
              className="relative p-2.5 rounded-lg border border-[#D4D7D1] bg-white hover:border-[#111413] transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell size={17} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 rounded-full bg-red-600 text-white text-[10px] font-bold min-w-[18px] h-[18px] flex items-center justify-center px-1">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotif && (
              <div className="absolute right-0 top-[115%] w-80 max-h-96 overflow-y-auto rounded-xl border border-[#E2E4DE] bg-white shadow-xl p-4 z-50">
                <div className="flex items-center justify-between mb-3">
                  <strong className="text-sm">Notifications ({unreadCount})</strong>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs font-semibold text-[#16A34A] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-[#5B635E]">No notifications yet.</p>
                ) : (
                  <div className="space-y-2">
                    {notifications.slice(0, 10).map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-lg border text-xs ${
                          n.read
                            ? 'bg-[#F7F7F4] border-[#ECEEE8]'
                            : 'bg-lime-50 border-lime-200'
                        }`}
                      >
                        <div className="font-semibold text-[#111413]">{n.title}</div>
                        <div className="text-[#5B635E] mt-0.5">{n.message}</div>
                      </div>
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
