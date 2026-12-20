import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  ChefHat,
  Bike,
  LogOut,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { BRAND } from '../../lib/mockData';

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  roleLabel?: string;
  isOnline?: boolean;
  offlineQueueCount?: number;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  title,
  subtitle,
  roleLabel = 'Staff',
  isOnline = true,
  offlineQueueCount = 0,
  children,
}) => {
  const location = useLocation();

  const links = [
    { label: 'POS', path: '/pos', icon: Store },
    { label: 'Kitchen', path: '/kitchen', icon: ChefHat },
    { label: 'Rider', path: '/rider', icon: Bike },
    { label: 'Admin', path: '/admin', icon: LayoutDashboard },
  ];

  return (
    <div className="flex min-h-screen bg-[#F9FAFB] text-[#1E2528]">
      {/* Sidebar */}
      <aside className="hidden w-60 flex-col bg-[#1E2528] text-white md:flex">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <img
            src={BRAND.logoPath}
            alt={BRAND.name}
            className="h-9 w-9 rounded-full bg-white object-cover"
          />
          <div className="leading-tight">
            <p className="text-sm font-bold">{BRAND.name}</p>
            <p className="text-[11px] text-[#F2B705]">{roleLabel}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {links.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[#F2B705] text-[#1E2528]'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <Link
            to="/login"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-gray-300 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Switch Account / Logout
          </Link>
          <p className="mt-3 px-3 text-[10px] text-gray-500">
            Powered by {BRAND.poweredBy}
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3 sm:px-6">
          <div>
            <h1 className="text-lg font-extrabold text-[#1E2528]">{title}</h1>
            {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-2">
            {/* Network / Offline Sync Badge */}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isOnline
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {isOnline ? 'Online' : 'Offline Mode'}
              {offlineQueueCount > 0 && ` (${offlineQueueCount} queued)`}
            </span>

            <Link
              to="/"
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-[#1E2528] hover:bg-gray-50"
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
