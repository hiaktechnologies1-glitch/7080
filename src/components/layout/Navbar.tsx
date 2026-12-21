import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, Menu, X, User, Phone } from 'lucide-react';
import { BRAND } from '../../lib/mockData';
import { ThemeToggle } from '../ThemeToggle';
import type { ThemeMode } from '../../hooks/useTheme';

interface NavbarProps {
  cartCount?: number;
  onOpenCart?: () => void;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount = 0,
  onOpenCart,
  theme,
  onToggleTheme,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Menu', path: '/menu' },
    { label: 'Checkout', path: '/checkout' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 border-b border-amber-900/10 bg-[#FFFDF9]/95 backdrop-blur transition-colors dark:border-white/10 dark:bg-[#14191C]/95">
      {/* Top utility strip matching the sample header rhythm */}
      <div className="border-b border-amber-900/10 bg-[#FAF6EE] px-4 py-1.5 text-[11px] text-stone-600 dark:border-white/10 dark:bg-[#1B2124] dark:text-stone-300">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 sm:px-2 lg:px-4">
          <p className="truncate font-semibold">
            {BRAND.name} —{' '}
            <span className="text-[#A61C28] dark:text-[#F2B705]">
              {BRAND.tagline}
            </span>
          </p>
          <a
            href="tel:09153284938"
            className="inline-flex shrink-0 items-center gap-1 font-bold transition hover:text-[#A61C28] dark:hover:text-[#F2B705]"
          >
            <Phone className="h-3 w-3 text-[#A61C28] dark:text-[#F2B705]" />
            09153284938
          </a>
        </div>
      </div>

      {/* Main navigation bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link to="/" className="flex min-w-0 items-center gap-3">
          <img
            src={BRAND.logoPath}
            alt={BRAND.name}
            className="h-10 w-10 shrink-0 rounded-full border border-[#F2B705] bg-white object-cover shadow-sm"
          />
          <div className="min-w-0 leading-tight">
            <span className="block truncate text-base font-extrabold tracking-tight text-[#1E2528] dark:text-[#F8F5EE]">
              {BRAND.name}
            </span>
            <span className="block truncate text-[11px] font-medium text-[#A61C28] dark:text-[#F2B705]">
              {BRAND.tagline}
            </span>
          </div>
        </Link>

        {/* Desktop Pill Links */}
        <nav className="hidden items-center gap-1.5 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
                isActive(link.path)
                  ? 'bg-[#F2B705]/25 text-[#A61C28] ring-1 ring-[#F2B705]/60 dark:text-[#F2B705]'
                  : 'text-[#1E2528] hover:bg-[#FAF6EE] hover:text-[#A61C28] dark:text-[#F8F5EE] dark:hover:bg-[#242C30] dark:hover:text-[#F2B705]'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {theme && onToggleTheme && (
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          )}

          <Link
            to="/login"
            className="hidden items-center gap-1.5 rounded-full border border-amber-900/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#1E2528] transition hover:border-[#F2B705] hover:bg-[#F2B705]/15 dark:border-white/15 dark:bg-[#242C30] dark:text-[#F8F5EE] sm:inline-flex"
          >
            <User className="h-3.5 w-3.5 text-[#A61C28] dark:text-[#F2B705]" />
            Staff Portal
          </Link>

          <button
            type="button"
            onClick={onOpenCart}
            className="group relative inline-flex items-center gap-2 rounded-full bg-[#A61C28] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#F2B705] hover:text-[#1E2528]"
            aria-label="Open Cart"
          >
            <ShoppingBag className="h-4 w-4 text-[#F2B705] transition group-hover:text-[#1E2528]" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F2B705] px-1 text-[11px] font-extrabold text-[#1E2528] group-hover:bg-[#A61C28] group-hover:text-white">
                {cartCount}
              </span>
            )}
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex rounded-xl border border-amber-900/10 bg-[#FAF6EE] p-2 text-[#1E2528] hover:bg-amber-100/70 dark:border-white/10 dark:bg-[#242C30] dark:text-[#F8F5EE] dark:hover:bg-white/10 md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-amber-900/10 bg-[#FFFDF9] px-4 py-3 dark:border-white/10 dark:bg-[#14191C] md:hidden">
          <nav className="flex flex-col gap-1.5">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileOpen(false)}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold ${
                  isActive(link.path)
                    ? 'bg-[#F2B705]/25 text-[#A61C28] dark:text-[#F2B705]'
                    : 'text-[#1E2528] hover:bg-[#FAF6EE] dark:text-[#F8F5EE] dark:hover:bg-[#242C30]'
                }`}
              >
                {link.label}
              </Link>
            ))}

            {theme && onToggleTheme && (
              <div className="flex items-center justify-between rounded-xl border border-amber-900/10 px-3.5 py-2 dark:border-white/10">
                <span className="text-sm font-semibold text-[#1E2528] dark:text-[#F8F5EE]">
                  Appearance
                </span>
                <ThemeToggle theme={theme} onToggle={onToggleTheme} />
              </div>
            )}

            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="mt-1 rounded-xl border border-amber-900/15 px-3.5 py-2 text-sm font-semibold text-[#1E2528] hover:bg-[#FAF6EE] dark:border-white/15 dark:text-[#F8F5EE] dark:hover:bg-[#242C30]"
            >
              Staff Login
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
};
