import React from 'react';
import { MenuItem } from '../../types/menu';
import { formatNaira } from '../../lib/payments';

interface POSMenuGridProps {
  items: MenuItem[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onQuickAdd: (item: MenuItem) => void;
}

export const POSMenuGrid: React.FC<POSMenuGridProps> = ({
  items,
  selectedCategory,
  onSelectCategory,
  onQuickAdd,
}) => {
  const categories = ['All', ...Array.from(new Set(items.map((i) => i.category)))];

  const filtered =
    selectedCategory === 'All'
      ? items
      : items.filter((item) => item.category === selectedCategory);

  return (
    <div className="space-y-4">
      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              selectedCategory === cat
                ? 'bg-[#1E2528] text-[#F2B705]'
                : 'border border-gray-200 bg-white text-[#1E2528] hover:border-[#F2B705]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Touch-Friendly POS Tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {filtered.map((item) => {
          const soldOut =
            !item.isAvailableToday ||
            (item.stockRemaining !== null && item.stockRemaining <= 0);

          return (
            <button
              key={item.id}
              type="button"
              disabled={soldOut}
              onClick={() => onQuickAdd(item)}
              className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                soldOut
                  ? 'cursor-not-allowed border-gray-200 bg-gray-100 opacity-55'
                  : 'border-gray-200 bg-white hover:border-[#F2B705] hover:shadow-sm active:scale-[0.99]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="rounded-md bg-[#F9FAFB] px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                    {item.category}
                  </span>
                  {soldOut ? (
                    <span className="rounded-md bg-[#A61C28] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      OUT
                    </span>
                  ) : item.stockRemaining !== null ? (
                    <span className="text-[10px] font-semibold text-emerald-700">
                      {item.stockRemaining} left
                    </span>
                  ) : null}
                </div>

                <h4 className="mt-2 text-sm font-extrabold leading-snug text-[#1E2528]">
                  {item.name}
                </h4>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2">
                <span className="text-sm font-extrabold text-[#A61C28]">
                  {formatNaira(item.price)}
                </span>
                <span className="text-[11px] font-semibold text-gray-500">+ Tap</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
