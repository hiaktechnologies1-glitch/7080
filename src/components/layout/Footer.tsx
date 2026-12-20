import React from 'react';
import { Link } from 'react-router-dom';
import { BRAND } from '../../lib/mockData';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-gray-200 bg-[#1E2528] text-gray-300">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          {/* Brand Info */}
          <div>
            <div className="flex items-center gap-3">
              <img
                src={BRAND.logoPath}
                alt={BRAND.name}
                className="h-10 w-10 rounded-full border border-white/20 bg-white object-cover"
              />
              <div>
                <h3 className="text-base font-bold text-white">{BRAND.name}</h3>
                <p className="text-xs font-medium text-[#F2B705]">{BRAND.tagline}</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-gray-400">
              Freshly prepared meals, pastries, and baked bread daily. Order online with
              instant payment confirmation before dispatch.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-white">Quick Links</h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/" className="hover:text-[#F2B705]">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/menu" className="hover:text-[#F2B705]">
                  Today&apos;s Menu
                </Link>
              </li>
              <li>
                <Link to="/checkout" className="hover:text-[#F2B705]">
                  Checkout
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#F2B705]">
                  Staff Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Payment Notice */}
          <div>
            <h4 className="text-sm font-semibold text-white">Order &amp; Delivery Policy</h4>
            <p className="mt-3 text-xs leading-relaxed text-gray-400">
              All online delivery orders require confirmed prepaid payment via Paystack,
              Flutterwave, or Bank Transfer before a dispatch rider leaves the kitchen.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-gray-400 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </p>
          <p>
            Powered by{' '}
            <span className="font-semibold text-[#F2B705]">{BRAND.poweredBy}</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
