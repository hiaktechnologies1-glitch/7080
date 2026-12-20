import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { MenuItem, MenuModifier } from '../types/menu';
import { MenuCard } from '../components/storefront/MenuCard';

interface MenuProps {
  menuItems: MenuItem[];
  onAddToCart: (item: MenuItem, quantity: number, modifiers: MenuModifier[]) => void;
}

export const Menu: React.FC<MenuProps> = ({ menuItems, onAddToCart }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);
  const [query, setQuery] = useState<string>('');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(menuItems.map((i) => i.category)))],
    [menuItems]
  );

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const catMatch =
        selectedCategory === 'All' || item.category === selectedCategory;
      const availMatch = !onlyAvailable || item.isAvailableToday;
      const q = query.trim().toLowerCase();
      const searchMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return catMatch && availMatch && searchMatch;
    });
  }, [menuItems, selectedCategory, onlyAvailable, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1E2528]">Today&apos;s Menu</h1>
          <p className="mt-1 text-sm text-gray-500">
            Select items and modifiers, or use the AI Ordering Assistant at bottom right.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search food or bakery..."
              className="rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#F2B705]"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-[#1E2528]">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="accent-[#A61C28]"
            />
            Available today only
          </label>
        </div>
      </div>

      {/* Category Pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              selectedCategory === cat
                ? 'bg-[#1E2528] text-[#F2B705]'
                : 'border border-gray-200 bg-white text-[#1E2528] hover:border-[#F2B705]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center text-sm text-gray-500">
          No meals match your current filter.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <MenuCard key={item.id} item={item} onAddToCart={onAddToCart} />
          ))}
        </div>
      )}
    </div>
  );
};
