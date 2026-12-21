import React, { useMemo, useState } from 'react';
import type { CartItem, MenuItem, MenuModifier } from '../types/menu';
import { formatNaira } from '../lib/payments';

interface MenuItemCardProps {
  item: MenuItem;
  onAddToCart: (cartItem: Omit<CartItem, 'lineTotal'> & { lineTotal: number }) => void;
}

export const MenuItemCard: React.FC<MenuItemCardProps> = ({ item, onAddToCart }) => {
  const [selectedModifierIds, setSelectedModifierIds] = useState<string[]>([]);
  const [justAdded, setJustAdded] = useState(false);

  const modifiers = item.modifiers ?? [];
  const selectedModifiers = useMemo(
    () => modifiers.filter((m) => selectedModifierIds.includes(m.id)),
    [modifiers, selectedModifierIds]
  );

  const unitPrice = useMemo(
    () => item.price + selectedModifiers.reduce((sum, m) => sum + m.price, 0),
    [item.price, selectedModifiers]
  );

  const isSoldOut =
    !item.isAvailableToday || (item.stockRemaining !== null && item.stockRemaining <= 0);

  const isLowStock =
    !isSoldOut && item.stockRemaining !== null && item.stockRemaining <= 10;

  const toggleModifier = (mod: MenuModifier) => {
    setSelectedModifierIds((prev) =>
      prev.includes(mod.id) ? prev.filter((id) => id !== mod.id) : [...prev, mod.id]
    );
  };

  const handleAdd = () => {
    if (isSoldOut) return;
    onAddToCart({
      menuItem: item,
      quantity: 1,
      selectedModifiers,
      lineTotal: unitPrice,
    });
    setSelectedModifierIds([]);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1100);
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#F2B705]/80 hover:shadow-xl">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100">
        <img
          src={item.imageUrl || '/menu/placeholder.png'}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />

        <span className="absolute left-3 top-3 rounded-full bg-[#1E2528]/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          {item.category}
        </span>

        <span
          className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold text-white ${
            isSoldOut
              ? 'bg-stone-700'
              : isLowStock
                ? 'bg-[#A61C28]'
                : 'bg-emerald-700/95'
          }`}
        >
          {isSoldOut
            ? 'Sold out'
            : item.stockRemaining === null
              ? 'Available today'
              : `${item.stockRemaining} left today`}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-extrabold leading-snug text-[#1E2528]">
            {item.name}
          </h3>
          <span className="shrink-0 rounded-lg bg-[#A61C28]/10 px-2 py-0.5 text-sm font-extrabold text-[#A61C28]">
            {formatNaira(item.price)}
          </span>
        </div>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone-600">
          {item.description}
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-stone-500">
          {item.preparationTimeMins !== undefined && (
            <span>~{item.preparationTimeMins} mins</span>
          )}
          {item.tags?.map((tag) => (
            <span
              key={tag}
              className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold capitalize text-amber-900"
            >
              {tag}
            </span>
          ))}
        </div>

        {modifiers.length > 0 && (
          <div className="mt-3">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-stone-400">
              Add-ons / Extras
            </p>
            <div className="flex flex-wrap gap-1.5">
              {modifiers.map((mod) => {
                const active = selectedModifierIds.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    disabled={isSoldOut}
                    aria-pressed={active}
                    onClick={() => toggleModifier(mod)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-[#F2B705] bg-[#F2B705]/20 text-[#1E2528]'
                        : 'border-stone-200 bg-stone-50 text-[#1E2528] hover:border-[#F2B705] hover:bg-[#F2B705]/15'
                    }`}
                  >
                    {mod.name} (+{formatNaira(mod.price)})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-auto pt-4">
          <button
            type="button"
            disabled={isSoldOut}
            onClick={handleAdd}
            className={`flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold transition-all duration-200 disabled:cursor-not-allowed ${
              isSoldOut
                ? 'bg-stone-300 text-stone-600'
                : justAdded
                  ? 'bg-emerald-700 text-white'
                  : 'bg-[#1E2528] text-white hover:bg-[#A61C28] active:scale-[0.98]'
            }`}
          >
            {isSoldOut
              ? 'Unavailable Today'
              : justAdded
                ? 'Added to Cart'
                : `+ Add • ${formatNaira(unitPrice)}`}
          </button>
        </div>
      </div>
    </article>
  );
};
