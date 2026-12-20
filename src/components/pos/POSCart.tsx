import React from 'react';
import { Trash2, Banknote, CreditCard, Landmark, Layers, Printer } from 'lucide-react';
import { CartItem } from '../../types/menu';
import { PaymentMethod } from '../../types/order';
import { formatNaira } from '../../lib/payments';

interface POSCartProps {
  items: CartItem[];
  orderType: 'pos_walkin' | 'pos_dinein';
  onChangeOrderType: (type: 'pos_walkin' | 'pos_dinein') => void;
  paymentMethod: PaymentMethod;
  onChangePaymentMethod: (method: PaymentMethod) => void;
  amountTendered: number;
  onChangeAmountTendered: (amount: number) => void;
  cashSplitAmount: number;
  onChangeCashSplitAmount: (amount: number) => void;
  customerName: string;
  onChangeCustomerName: (name: string) => void;
  onUpdateQuantity: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onClearCart: () => void;
  onCompleteSale: () => void;
  onOpenReceipt: () => void;
  isSubmitting?: boolean;
}

export const POSCart: React.FC<POSCartProps> = ({
  items,
  orderType,
  onChangeOrderType,
  paymentMethod,
  onChangePaymentMethod,
  amountTendered,
  onChangeAmountTendered,
  cashSplitAmount,
  onChangeCashSplitAmount,
  customerName,
  onChangeCustomerName,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCompleteSale,
  onOpenReceipt,
  isSubmitting = false,
}) => {
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const changeDue =
    paymentMethod === 'cash' ? Math.max(0, amountTendered - subtotal) : 0;
  const transferSplitAmount = Math.max(0, subtotal - cashSplitAmount);

  const methods: { id: PaymentMethod; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'cash', label: 'Cash', icon: Banknote },
    { id: 'bank_transfer', label: 'Transfer', icon: Landmark },
    { id: 'pos_terminal', label: 'Terminal', icon: CreditCard },
    { id: 'split', label: 'Split', icon: Layers },
  ];

  return (
    <div className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#1E2528]">Counter Ticket</h3>
          <p className="text-[11px] text-gray-500">{items.length} line item(s)</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenReceipt}
            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#1E2528] hover:bg-gray-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Receipt
          </button>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[#A61C28] hover:bg-red-50"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Order Type Toggle */}
      <div className="grid grid-cols-2 gap-2 border-b border-gray-100 p-3">
        <button
          type="button"
          onClick={() => onChangeOrderType('pos_walkin')}
          className={`rounded-xl py-2 text-xs font-bold transition ${
            orderType === 'pos_walkin'
              ? 'bg-[#1E2528] text-white'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          Walk-in / Takeaway
        </button>
        <button
          type="button"
          onClick={() => onChangeOrderType('pos_dinein')}
          className={`rounded-xl py-2 text-xs font-bold transition ${
            orderType === 'pos_dinein'
              ? 'bg-[#1E2528] text-white'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          Dine-in
        </button>
      </div>

      {/* Ticket Items */}
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {items.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            Tap menu tiles on the left to add items to this ticket.
          </div>
        ) : (
          items.map((item, idx) => (
            <div
              key={`${item.menuItem.id}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-xl border border-gray-100 bg-[#F9FAFB] p-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#1E2528]">
                  {item.menuItem.name}
                </p>
                <p className="text-[11px] font-semibold text-[#A61C28]">
                  {formatNaira(item.lineTotal)}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(idx, -1)}
                  className="h-6 w-6 rounded-md border border-gray-200 bg-white text-xs font-bold"
                >
                  -
                </button>
                <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(idx, 1)}
                  className="h-6 w-6 rounded-md border border-gray-200 bg-white text-xs font-bold"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveItem(idx)}
                  className="ml-1 rounded p-1 text-gray-400 hover:text-[#A61C28]"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Payment & Checkout */}
      <div className="space-y-3 border-t border-gray-200 p-4">
        <input
          type="text"
          value={customerName}
          onChange={(e) => onChangeCustomerName(e.target.value)}
          placeholder="Customer / Table name (optional)"
          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs outline-none focus:border-[#F2B705]"
        />

        {/* Payment Method Buttons */}
        <div className="grid grid-cols-4 gap-1.5">
          {methods.map((m) => {
            const Icon = m.icon;
            const active = paymentMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangePaymentMethod(m.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-bold transition ${
                  active
                    ? 'border-[#1E2528] bg-[#1E2528] text-[#F2B705]'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-[#F2B705]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Cash Tendered / Change */}
        {paymentMethod === 'cash' && (
          <div className="space-y-1.5 rounded-xl bg-[#F9FAFB] p-3 text-xs">
            <label className="block font-semibold text-gray-700">Cash Tendered (₦)</label>
            <input
              type="number"
              min={0}
              value={amountTendered || ''}
              onChange={(e) => onChangeAmountTendered(Number(e.target.value))}
              placeholder={String(subtotal)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold outline-none focus:border-[#F2B705]"
            />
            <div className="flex justify-between pt-1 font-semibold">
              <span className="text-gray-600">Change Due:</span>
              <span className="text-emerald-700">{formatNaira(changeDue)}</span>
            </div>
          </div>
        )}

        {/* Split Payment */}
        {paymentMethod === 'split' && (
          <div className="space-y-1.5 rounded-xl bg-[#F9FAFB] p-3 text-xs">
            <label className="block font-semibold text-gray-700">Cash Portion (₦)</label>
            <input
              type="number"
              min={0}
              max={subtotal}
              value={cashSplitAmount || ''}
              onChange={(e) =>
                onChangeCashSplitAmount(Math.min(subtotal, Math.max(0, Number(e.target.value))))
              }
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold outline-none focus:border-[#F2B705]"
            />
            <div className="flex justify-between pt-1 font-semibold">
              <span className="text-gray-600">Transfer / Terminal Portion:</span>
              <span className="text-[#1E2528]">{formatNaira(transferSplitAmount)}</span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-semibold text-gray-600">Total Payable</span>
          <span className="text-xl font-extrabold text-[#1E2528]">
            {formatNaira(subtotal)}
          </span>
        </div>

        <button
          type="button"
          disabled={items.length === 0 || isSubmitting}
          onClick={onCompleteSale}
          className={`w-full rounded-xl py-3 text-sm font-extrabold transition ${
            items.length === 0 || isSubmitting
              ? 'cursor-not-allowed bg-gray-200 text-gray-400'
              : 'bg-[#A61C28] text-white hover:bg-[#1E2528]'
          }`}
        >
          {isSubmitting ? 'Processing...' : `Charge ${formatNaira(subtotal)}`}
        </button>
      </div>
    </div>
  );
};
