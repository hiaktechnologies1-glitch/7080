import React from 'react';
import { X, Printer } from 'lucide-react';
import { Order } from '../../types/order';
import { formatNaira } from '../../lib/payments';
import { BRAND } from '../../lib/mockData';

interface ThermalReceiptProps {
  order: Order | null;
  onClose: () => void;
}

export const ThermalReceipt: React.FC<ThermalReceiptProps> = ({ order, onClose }) => {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:static print:bg-transparent print:p-0">
      <div className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-2xl print:w-[80mm] print:max-w-none print:rounded-none print:p-2 print:shadow-none">
        {/* Controls (hidden on print) */}
        <div className="mb-3 flex items-center justify-between border-b border-gray-100 pb-2 print:hidden">
          <span className="text-xs font-bold text-[#1E2528]">Thermal Receipt Preview</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1E2528] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#A61C28]"
            >
              <Printer className="h-3.5 w-3.5 text-[#F2B705]" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
              aria-label="Close receipt"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="font-mono text-[11px] leading-relaxed text-[#1E2528]">
          <div className="text-center">
            <p className="text-sm font-extrabold">{BRAND.name}</p>
            <p className="text-[10px]">{BRAND.tagline}</p>
            <p className="mt-1 text-[10px] text-gray-600">
              Order: <strong>{order.orderNumber}</strong>
            </p>
            <p className="text-[10px] text-gray-600">
              {new Date(order.createdAt).toLocaleString()}
            </p>
            {order.isOfflineQueued && (
              <p className="mt-1 font-bold text-[#A61C28]">[OFFLINE QUEUED RECEIPT]</p>
            )}
          </div>

          <div className="my-2.5 border-y border-dashed border-gray-400 py-2">
            {order.items.map((item, idx) => (
              <div key={`${item.menuItem.id}-${idx}`} className="mb-1.5">
                <div className="flex justify-between">
                  <span className="font-bold">
                    {item.quantity}x {item.menuItem.name}
                  </span>
                  <span>{formatNaira(item.lineTotal)}</span>
                </div>
                {item.selectedModifiers.length > 0 && (
                  <p className="pl-3 text-[10px] text-gray-600">
                    + {item.selectedModifiers.map((m) => m.name).join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatNaira(order.subtotal)}</span>
            </div>
            {order.deliveryFee > 0 && (
              <div className="flex justify-between">
                <span>Delivery</span>
                <span>{formatNaira(order.deliveryFee)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-dashed border-gray-400 pt-1 text-xs font-extrabold">
              <span>TOTAL</span>
              <span>{formatNaira(order.total)}</span>
            </div>
            <div className="flex justify-between text-[10px]">
              <span>Payment</span>
              <span className="uppercase">{order.paymentMethod.replace('_', ' ')}</span>
            </div>
            {order.cashierName && (
              <div className="flex justify-between text-[10px]">
                <span>Cashier</span>
                <span>{order.cashierName}</span>
              </div>
            )}
          </div>

          <div className="mt-4 text-center text-[10px] text-gray-600">
            <p>Thank you for your patronage!</p>
            <p className="mt-1">Powered by {BRAND.poweredBy}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
