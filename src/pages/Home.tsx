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
    <div className="bg-[#FAF6EE] transition-colors duration-200 dark:bg-[#14191C]">
      {/* Hero */}
      <section className="border-b border-amber-900/10 bg-gradient-to-br from-[#FFFDF8] via-[#FFF4DF] to-[#FDE4B4] dark:border-white/10 dark:from-[#1E2528] dark:to-[#14191C]">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F2B705]/60 bg-[#F2B705]/20 px-3.5 py-1 text-xs font-bold text-[#1E2528] dark:text-[#F2B705]">
              <Sparkles className="h-3.5 w-3.5 text-[#A61C28] dark:text-[#F2B705]" />
              Fresh Kitchen &amp; Bakery • AI Ordering Ready
            </span>

            <div className="space-y-1.5">
              <h1 className="text-4xl font-black tracking-tight text-[#1E2528] dark:text-[#F8F5EE] sm:text-5xl">
                {BRAND.name}
              </h1>
              <p className="text-xl font-extrabold text-[#A61C28] dark:text-[#F2B705]">
                {BRAND.tagline}
              </p>
            </div>

            <p className="max-w-xl text-sm leading-relaxed text-stone-700 dark:text-stone-300 sm:text-base">
              Hot meals, pastries, and daily loaves prepared fresh. Order online with
              instant prepaid confirmation before dispatch, or chat with our AI assistant
              to build your order from today&apos;s available stock.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 rounded-xl bg-[#A61C28] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#8B1520]"
              >
                Order Now
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={onOpenAIChat}
                className="inline-flex items-center gap-2 rounded-xl border border-[#F2B705] bg-[#F2B705] px-5 py-3 text-sm font-bold text-[#1E2528] shadow-sm transition hover:bg-[#e0a800]"
              >
                <Sparkles className="h-4 w-4 text-[#1E2528]" />
                Ask AI Assistant
              </button>
              <Link
                to="/pos"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-900/20 bg-white/90 px-4 py-3 text-xs font-bold text-[#1E2528] transition hover:border-[#A61C28] hover:text-[#A61C28] dark:border-white/15 dark:bg-[#242C30] dark:text-[#F8F5EE]"
              >
                <Store className="h-4 w-4 text-[#A61C28] dark:text-[#F2B705]" />
                Counter POS
              </Link>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <div className="card-hover rounded-3xl border-4 border-[#F2B705] bg-white p-4 shadow-xl dark:bg-[#242C30]">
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
      <section className="border-b border-amber-200 bg-amber-50 dark:border-white/10 dark:bg-[#1C2226]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-xs text-amber-950 dark:text-amber-100 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="h-4 w-4 text-[#A61C28] dark:text-[#F2B705]" />
            <span>
              Prepaid Dispatch Rule: Online delivery orders require confirmed payment
              before rider takeoff.
            </span>
          </div>
          <span className="text-amber-900/70 dark:text-stone-400">
            Powered by {BRAND.poweredBy}
          </span>
        </div>
      </section>

      {/* Featured Today */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
              Available Today
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Live daily kitchen &amp; bakery selections
            </p>
          </div>
          <Link
            to="/menu"
            className="text-xs font-bold text-[#A61C28] hover:underline dark:text-[#F2B705]"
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
