import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles, Store } from 'lucide-react';
import { BRAND } from '../lib/mockData';
import { MenuItem, MenuModifier } from '../types/menu';
import { MenuCard } from '../components/storefront/MenuCard';

interface HomeProps {
  menuItems: MenuItem[];
  onAddToCart: (item: MenuItem, quantity: number, modifiers: MenuModifier[]) => void;
  onOpenAIChat: () => void;
}

export const Home: React.FC<HomeProps> = ({
  menuItems,
  onAddToCart,
  onOpenAIChat,
}) => {
  const featured = menuItems.filter((i) => i.isAvailableToday).slice(0, 3);

  return (
    <div className="bg-[#F9FAFB]">
      {/* Hero */}
      <section className="bg-[#1E2528] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F2B705]/40 bg-[#F2B705]/10 px-3.5 py-1 text-xs font-semibold text-[#F2B705]">
              <Sparkles className="h-3.5 w-3.5" />
              Fresh Kitchen &amp; Bakery • AI Ordering Ready
            </span>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
              {BRAND.name}
            </h1>
            <p className="text-xl font-bold text-[#F2B705]">{BRAND.tagline}</p>
            <p className="max-w-xl text-sm leading-relaxed text-gray-300">
              Hot meals, pastries, and daily loaves prepared fresh. Order online with
              instant prepaid confirmation before dispatch, or chat with our AI assistant
              to build your order from today&apos;s available stock.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 rounded-xl bg-[#A61C28] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
              >
                Order Now
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={onOpenAIChat}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:border-[#F2B705] hover:text-[#F2B705]"
              >
                <Sparkles className="h-4 w-4 text-[#F2B705]" />
                Ask AI Assistant
              </button>
              <Link
                to="/pos"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-xs font-semibold text-gray-200 hover:bg-white/10"
              >
                <Store className="h-4 w-4 text-[#F2B705]" />
                Counter POS
              </Link>
            </div>
          </div>

          <div className="flex justify-center">
            <div className="rounded-3xl border-4 border-[#F2B705] bg-white p-4 shadow-2xl">
              <img
                src={BRAND.logoPath}
                alt={BRAND.name}
                className="h-64 w-64 rounded-2xl object-contain sm:h-72 sm:w-72"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Policy Strip */}
      <section className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-xs text-gray-700 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="h-4 w-4 text-[#A61C28]" />
            <span>
              Prepaid Dispatch Rule: Online delivery orders require confirmed payment
              before rider takeoff.
            </span>
          </div>
          <span className="text-gray-500">Powered by {BRAND.poweredBy}</span>
        </div>
      </section>

      {/* Featured Today */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-[#1E2528]">
              Available Today
            </h2>
            <p className="text-xs text-gray-500">
              Live daily kitchen &amp; bakery selections
            </p>
          </div>
          <Link
            to="/menu"
            className="text-xs font-bold text-[#A61C28] hover:underline"
          >
            View Full Menu →
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((item) => (
            <MenuCard key={item.id} item={item} onAddToCart={onAddToCart} />
          ))}
        </div>
      </section>
    </div>
  );
};
