import React from 'react';
import { Link } from 'react-router-dom';
import { X, Trash2, ShoppingBag, ShieldCheck } from 'lucide-react';
import { CartItem } from '../../types/menu';
import { formatNaira } from '../../lib/payments';
import { BRAND } from '../../lib/mockData';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onRemoveItem: (index: number) => void;
  onUpdateQuantity: (index: number, delta: number) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onRemoveItem,
  onUpdateQuantity,
}) => {
  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#A61C28]" />
            <h2 className="text-base font-extrabold text-[#1E2528]">Your Order Cart</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
            aria-label="Close Cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-gray-500">
              <ShoppingBag className="mb-2 h-10 w-10 text-gray-300" />
              <p className="text-sm font-semibold text-[#1E2528]">Your cart is empty</p>
              <p className="mt-1 text-xs">
                Browse today&apos;s menu or ask the AI assistant to build your order.
              </p>
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={`${item.menuItem.id}-${idx}`}
                className="rounded-xl border border-gray-200 bg-[#F9FAFB] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-[#1E2528]">
                      {item.menuItem.name}
                    </h4>
                    {item.selectedModifiers.length > 0 && (
                      <p className="mt-0.5 text-[11px] text-gray-600">
                        + {item.selectedModifiers.map((m) => m.name).join(', ')}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(idx)}
                    className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-[#A61C28]"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <div className="inline-flex items-center rounded-lg border border-gray-200 bg-white">
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(idx, -1)}
                      className="px-2.5 py-1 text-sm font-bold text-[#1E2528] hover:bg-gray-100"
                    >
                      -
                    </button>
                    <span className="px-2.5 text-xs font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(idx, 1)}
                      className="px-2.5 py-1 text-sm font-bold text-[#1E2528] hover:bg-gray-100"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-sm font-extrabold text-[#1E2528]">
                    {formatNaira(item.lineTotal)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#F2B705]" />
            <span>
              Online delivery requires confirmed payment before rider dispatch.
            </span>
          </div>

          <div className="mb-4 flex items-center justify-between text-sm">
            <span className="font-medium text-gray-600">Subtotal</span>
            <span className="text-lg font-extrabold text-[#1E2528]">
              {formatNaira(subtotal)}
            </span>
          </div>

          <Link
            to="/checkout"
            onClick={onClose}
            className={`block w-full rounded-xl py-3 text-center text-sm font-bold transition ${
              items.length === 0
                ? 'pointer-events-none bg-gray-200 text-gray-400'
                : 'bg-[#A61C28] text-white hover:bg-[#1E2528]'
            }`}
          >
            Proceed to Checkout
          </Link>
          <p className="mt-2 text-center text-[10px] text-gray-400">
            Powered by {BRAND.poweredBy}
          </p>
        </div>
      </div>
    </div>
  );
};
