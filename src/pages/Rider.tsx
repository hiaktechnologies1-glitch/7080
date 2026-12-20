import React from 'react';
import { Phone, MapPin, CheckCircle2, ShieldAlert } from 'lucide-react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Order, OrderStatus } from '../types/order';
import { formatNaira } from '../lib/payments';

interface RiderProps {
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
}

export const Rider: React.FC<RiderProps> = ({ orders, onUpdateOrderStatus }) => {
  // Strict Rule: Dispatch riders only see PAID online delivery orders
  const dispatchableOrders = orders.filter(
    (o) =>
      o.channel === 'online_delivery' &&
      o.paymentStatus === 'paid' &&
      o.status !== 'completed' &&
      o.status !== 'cancelled'
  );

  return (
    <DashboardShell
      title="Dispatch Rider Console"
      subtitle="Only paid online delivery orders are cleared for takeoff"
      roleLabel="DISPATCH RIDER"
    >
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
        <ShieldAlert className="h-4 w-4 shrink-0 text-emerald-700" />
        <span>
          Prepaid Guard Active: Unpaid orders are automatically blocked from rider dispatch.
        </span>
      </div>

      {dispatchableOrders.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-sm text-gray-500">
          No paid delivery orders waiting for dispatch right now.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {dispatchableOrders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-base font-extrabold text-[#1E2528]">
                    Order #{order.orderNumber}
                  </span>
                  <p className="text-xs font-semibold text-emerald-700">
                    PAID ({order.paymentMethod.toUpperCase()}) • {formatNaira(order.total)}
                  </p>
                </div>
                <span className="rounded-full bg-[#F2B705]/20 px-3 py-1 text-[11px] font-bold uppercase text-[#1E2528]">
                  {order.status.replace('_', ' ')}
                </span>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-gray-700">
                <p className="font-bold text-[#1E2528]">{order.customerName}</p>
                {order.deliveryAddress && (
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#A61C28]" />
                    {order.deliveryAddress}
                    {order.deliveryLandmark ? ` (${order.deliveryLandmark})` : ''}
                  </p>
                )}
                {order.customerPhone && (
                  <a
                    href={`tel:${order.customerPhone}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#A61C28] hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {order.customerPhone}
                  </a>
                )}
              </div>

              <div className="mt-4 flex gap-2 border-t border-gray-100 pt-4">
                {order.status !== 'out_for_delivery' && (
                  <button
                    type="button"
                    onClick={() => onUpdateOrderStatus(order.id, 'out_for_delivery')}
                    className="flex-1 rounded-xl bg-[#1E2528] py-2.5 text-xs font-bold text-[#F2B705] hover:bg-[#A61C28] hover:text-white"
                  >
                    Take Off (Out for Delivery)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onUpdateOrderStatus(order.id, 'completed')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Delivered
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
};
