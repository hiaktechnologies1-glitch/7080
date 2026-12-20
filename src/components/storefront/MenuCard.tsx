import React, { useState } from 'react';
import { Plus, Check, Flame, Clock } from 'lucide-react';
import { MenuItem, MenuModifier } from '../../types/menu';
import { formatNaira } from '../../lib/payments';
import { BRAND } from '../../lib/mockData';

interface MenuCardProps {
  item: MenuItem;
  onAddToCart: (item: MenuItem, quantity: number, modifiers: MenuModifier[]) => void;
}

export const MenuCard: React.FC<MenuCardProps> = ({ item, onAddToCart }) => {
  const [selectedMods, setSelectedMods] = useState<MenuModifier[]>([]);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const toggleModifier = (mod: MenuModifier) => {
    setSelectedMods((prev) =>
      prev.some((m) => m.id === mod.id)
        ? prev.filter((m) => m.id !== mod.id)
        : [...prev, mod]
    );
  };

  const modifiersTotal = selectedMods.reduce((sum, m) => sum + m.price, 0);
  const unitPrice = item.price + modifiersTotal;

  const handleAdd = () => {
    if (!item.isAvailableToday) return;
    onAddToCart(item, 1, selectedMods);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1200);
  };

  return (
    <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:border-[#F2B705]">
      <div>
        {/* Image / Header */}
        <div className="relative h-40 w-full bg-[#1E2528]/5">
          <img
            src={item.imageUrl || BRAND.logoPath}
            alt={item.name}
            className={`h-full w-full object-cover ${
              !item.isAvailableToday ? 'opacity-40 grayscale' : ''
            }`}
          />

          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#1E2528] shadow-sm">
            {item.category}
          </span>

          {item.isAvailableToday ? (
            <span className="absolute right-3 top-3 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white">
              Available Today
              {item.stockRemaining !== null ? ` • ${item.stockRemaining} left` : ''}
            </span>
          ) : (
            <span className="absolute right-3 top-3 rounded-full bg-[#A61C28] px-2.5 py-1 text-[11px] font-semibold text-white">
              Sold Out Today
            </span>
          )}
        </div>

        {/* Details */}
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold text-[#1E2528]">{item.name}</h3>
            <span className="shrink-0 text-sm font-extrabold text-[#A61C28]">
              {formatNaira(item.price)}
            </span>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
            {item.description}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-gray-500">
            {item.preparationTimeMins !== undefined && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#F2B705]" />~{item.preparationTimeMins} mins
              </span>
            )}
            {item.tags?.includes('spicy') && (
              <span className="inline-flex items-center gap-1 text-[#A61C28]">
                <Flame className="h-3.5 w-3.5" />
                Spicy
              </span>
            )}
          </div>

          {/* Modifiers */}
          {item.isAvailableToday && item.modifiers && item.modifiers.length > 0 && (
            <div className="mt-3 border-t border-gray-100 pt-3">
              <p className="mb-1.5 text-[11px] font-semibold text-gray-700">
                Add-ons / Extras:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {item.modifiers.map((mod) => {
                  const active = selectedMods.some((m) => m.id === mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleModifier(mod)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                        active
                          ? 'border-[#1E2528] bg-[#1E2528] text-white'
                          : 'border-gray-200 bg-gray-50 text-gray-700 hover:border-[#F2B705]'
                      }`}
                    >
                      {mod.name} (+{formatNaira(mod.price)})
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action */}
      <div className="border-t border-gray-100 p-4 pt-3">
        <button
          type="button"
          disabled={!item.isAvailableToday}
          onClick={handleAdd}
          className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            !item.isAvailableToday
              ? 'cursor-not-allowed bg-gray-200 text-gray-500'
              : addedFeedback
              ? 'bg-emerald-600 text-white'
              : 'bg-[#1E2528] text-white hover:bg-[#A61C28]'
          }`}
        >
          {!item.isAvailableToday ? (
            'Unavailable Today'
          ) : addedFeedback ? (
            <>
              <Check className="h-4 w-4" />
              Added to Cart
            </>
          ) : (
            <>
              <Plus className="h-4 w-4 text-[#F2B705]" />
              Add • {formatNaira(unitPrice)}
            </>
          )}
        </button>
      </div>
    </div>
  );
};
