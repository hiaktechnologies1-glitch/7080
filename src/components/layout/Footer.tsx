import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, ShieldCheck } from 'lucide-react';
import { BRAND } from '../../lib/mockData';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-amber-900/10 bg-[#FFFDF9] text-stone-600 transition-colors dark:border-white/10 dark:bg-[#14191C] dark:text-stone-300">
      {/* Subtle gold-to-crimson top accent line */}
      <div className="h-1 w-full bg-gradient-to-r from-[#F2B705] via-[#E29A14] to-[#A61C28]" />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          {/* Brand Info */}
          <div>
            <div className="flex items-center gap-3">
              <img
                src={BRAND.logoPath}
                alt={BRAND.name}
                className="h-11 w-11 rounded-full border-2 border-[#F2B705] bg-white object-cover shadow-sm"
              />
              <div>
                <h3 className="text-base font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
                  {BRAND.name}
                </h3>
                <p className="text-xs font-bold text-[#A61C28] dark:text-[#F2B705]">
                  {BRAND.tagline}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              Freshly prepared meals, pastries, and baked bread daily. Order online with
              instant payment confirmation before dispatch.
            </p>
            <a
              href="tel:09153284938"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#F2B705]/50 bg-[#FAF6EE] px-3 py-1 text-xs font-bold text-[#1E2528] transition hover:border-[#A61C28] hover:text-[#A61C28] dark:border-white/15 dark:bg-[#242C30] dark:text-[#F8F5EE] dark:hover:text-[#F2B705]"
            >
              <Phone className="h-3.5 w-3.5 text-[#A61C28] dark:text-[#F2B705]" />
              09153284938
            </a>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
              Quick Links
            </h4>
            <ul className="mt-3 space-y-2 text-xs font-semibold">
              <li>
                <Link
                  to="/"
                  className="transition hover:text-[#A61C28] dark:hover:text-[#F2B705]"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/menu"
                  className="transition hover:text-[#A61C28] dark:hover:text-[#F2B705]"
                >
                  Today&apos;s Menu
                </Link>
              </li>
              <li>
                <Link
                  to="/checkout"
                  className="transition hover:text-[#A61C28] dark:hover:text-[#F2B705]"
                >
                  Checkout
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-[#A61C28] transition hover:underline dark:text-[#F2B705]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Staff Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Payment Notice */}
          <div className="rounded-2xl border border-amber-900/10 bg-[#FAF6EE] p-4 dark:border-white/10 dark:bg-[#242C30]">
            <h4 className="text-sm font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
              Order &amp; Delivery Policy
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
              All online delivery orders require confirmed prepaid payment via Paystack,
              Flutterwave, or Bank Transfer before a dispatch rider leaves the kitchen.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-amber-900/10 pt-6 text-xs text-stone-500 dark:border-white/10 dark:text-stone-400 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </p>
          <p>
            Designed &amp; Developed by{' '}
            <span className="font-bold text-[#A61C28] dark:text-[#F2B705]">
              Hiak Technologies
            </span>{' '}
            | Contact: 09153284938
          </p>
        </div>
      </div>
    </footer>
  );
};
