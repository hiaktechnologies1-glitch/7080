import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, Menu, X, User } from 'lucide-react';
import { BRAND } from '../../lib/mockData';

interface NavbarProps {
  cartCount?: number;
  onOpenCart?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ cartCount = 0, onOpenCart }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Menu', path: '/menu' },
    { label: 'Checkout', path: '/checkout' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-3">
          <img
            src={BRAND.logoPath}
            alt={BRAND.name}
            className="h-10 w-10 rounded-full border border-gray-200 object-cover"
          />
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-[#1E2528]">
              {BRAND.name}
            </span>
            <span className="block text-[11px] font-medium text-[#A61C28]">
              {BRAND.tagline}
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-6 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`text-sm font-semibold transition-colors ${
                isActive(link.path)
                  ? 'text-[#A61C28]'
                  : 'text-[#1E2528] hover:text-[#A61C28]'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="hidden items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-[#1E2528] transition hover:border-[#F2B705] hover:bg-[#F2B705]/10 sm:inline-flex"
          >
            <User className="h-3.5 w-3.5" />
            Staff Portal
          </Link>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative inline-flex items-center gap-2 rounded-lg bg-[#1E2528] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#A61C28]"
            aria-label="Open Cart"
          >
            <ShoppingBag className="h-4 w-4 text-[#F2B705]" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F2B705] px-1 text-[11px] font-bold text-[#1E2528]">
                {cartCount}
              </span>
            )}
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex rounded-lg p-2 text-[#1E2528] hover:bg-gray-100 md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-gray-100 bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  isActive(link.path)
                    ? 'bg-[#A61C28]/10 text-[#A61C28]'
                    : 'text-[#1E2528] hover:bg-gray-50'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="mt-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-[#1E2528] hover:bg-gray-50"
            >
              Staff Login
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
};
