import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  ChefHat,
  Bike,
  LogOut,
  Wifi,
  WifiOff,
  Menu,
  X,
} from 'lucide-react';
import { BRAND } from '../../lib/mockData';
import { ThemeToggle } from '../ThemeToggle';
import type { ThemeMode } from '../../hooks/useTheme';

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  roleLabel?: string;
  isOnline?: boolean;
  offlineQueueCount?: number;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  title,
  subtitle,
  roleLabel = 'Staff',
  isOnline = true,
  offlineQueueCount = 0,
  theme,
  onToggleTheme,
  children,
}) => {
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const links = [
    { label: 'POS', path: '/pos', icon: Store },
    { label: 'Kitchen', path: '/kitchen', icon: ChefHat },
    { label: 'Rider', path: '/rider', icon: Bike },
    { label: 'Admin', path: '/admin', icon: LayoutDashboard },
  ];

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1.5 px-3 py-4">
      {links.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
              active
                ? 'border border-[#F2B705]/70 bg-gradient-to-r from-[#A61C28] to-[#8B1520] text-white shadow-sm dark:border-[#F2B705] dark:from-[#F2B705] dark:to-[#e0a800] dark:text-[#1E2528]'
                : 'text-[#1E2528]/80 hover:bg-[#F2B705]/15 hover:text-[#1E2528] dark:text-stone-300 dark:hover:bg-white/10 dark:hover:text-[#F8F5EE]'
            }`}
          >
            <Icon
              className={`h-4 w-4 ${
                active
                  ? 'text-[#F2B705] dark:text-[#1E2528]'
                  : 'text-[#A61C28] dark:text-[#F2B705]'
              }`}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF6EE] text-[#1E2528] transition-colors duration-200 dark:bg-[#14191C] dark:text-[#F8F5EE]">
      {/* Warm Cream & Gold Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-amber-900/10 bg-gradient-to-b from-[#FFFDF9] via-[#FAF6EE] to-[#F5E7CC] dark:border-white/10 dark:from-[#1B2124] dark:via-[#171C1F] dark:to-[#14191C] md:flex">
        <div className="flex items-center gap-3 border-b border-amber-900/10 px-5 py-4 dark:border-white/10">
          <img
            src={BRAND.logoPath}
            alt={BRAND.name}
            className="h-10 w-10 shrink-0 rounded-full border-2 border-[#F2B705] bg-white object-cover shadow-sm"
          />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
              {BRAND.name}
            </p>
            <span className="mt-0.5 inline-block rounded-full bg-[#F2B705]/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#A61C28] dark:text-[#F2B705]">
              {roleLabel}
            </span>
          </div>
        </div>

        {renderNavLinks()}

        <div className="border-t border-amber-900/10 p-4 dark:border-white/10">
          <Link
            to="/login"
            className="flex items-center gap-2 rounded-xl border border-amber-900/10 bg-[#FFFDF9] px-3 py-2 text-xs font-bold text-[#1E2528] transition hover:border-[#A61C28] hover:text-[#A61C28] dark:border-white/10 dark:bg-[#242C30] dark:text-stone-200 dark:hover:border-[#F2B705]"
          >
            <LogOut className="h-4 w-4 text-[#A61C28] dark:text-[#F2B705]" />
            Switch Account / Logout
          </Link>
          <p className="mt-3 px-1 text-[10px] font-medium text-stone-500 dark:text-stone-400">
            Powered by {BRAND.poweredBy}
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-amber-900/10 bg-[#FFFDF9] dark:border-white/10 dark:bg-[#1B2124]">
            <div className="flex items-center justify-between border-b border-amber-900/10 px-4 py-4 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <img
                  src={BRAND.logoPath}
                  alt={BRAND.name}
                  className="h-9 w-9 rounded-full border border-[#F2B705] bg-white object-cover"
                />
                <div className="leading-tight">
                  <p className="text-sm font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
                    {BRAND.name}
                  </p>
                  <p className="text-[10px] font-bold uppercase text-[#A61C28] dark:text-[#F2B705]">
                    {roleLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-[#1E2528] hover:bg-amber-100/70 dark:text-[#F8F5EE] dark:hover:bg-white/10"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {renderNavLinks(() => setMobileNavOpen(false))}

            <div className="border-t border-amber-900/10 p-4 dark:border-white/10">
              <Link
                to="/login"
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center gap-2 rounded-xl border border-amber-900/15 px-3 py-2 text-xs font-bold text-[#1E2528] dark:border-white/15 dark:text-stone-200"
              >
                <LogOut className="h-4 w-4 text-[#A61C28] dark:text-[#F2B705]" />
                Switch Account / Logout
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-amber-900/10 bg-[#FFFDF9]/95 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-[#14191C]/95 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex rounded-xl border border-amber-900/15 bg-white p-2 text-[#1E2528] hover:border-[#F2B705] dark:border-white/15 dark:bg-[#242C30] dark:text-[#F8F5EE] md:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {theme && onToggleTheme && (
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            )}

            {/* Network / Offline Sync Badge */}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                isOnline
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                  : 'bg-[#F2B705]/25 text-[#A61C28] dark:text-[#F2B705]'
              }`}
            >
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              {isOnline ? 'Online' : 'Offline Mode'}
              {offlineQueueCount > 0 && ` (${offlineQueueCount} queued)`}
            </span>

            <Link
              to="/"
              className="rounded-xl border border-amber-900/15 bg-white px-3 py-1.5 text-xs font-bold text-[#1E2528] transition hover:border-[#F2B705] hover:bg-[#F2B705]/15 dark:border-white/15 dark:bg-[#242C30] dark:text-[#F8F5EE]"
            >
              View Storefront
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
};
