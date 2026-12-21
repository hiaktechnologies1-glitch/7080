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
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200">
        <ShieldAlert className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
        <span>
          Prepaid Guard Active: Unpaid orders are automatically blocked from rider dispatch.
        </span>
      </div>

      {dispatchableOrders.length === 0 ? (
        <div className="card-hover rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-12 text-center text-sm text-stone-600 dark:border-white/10 dark:bg-[#242C30] dark:text-stone-400">
          No paid delivery orders waiting for dispatch right now.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {dispatchableOrders.map((order) => (
            <div
              key={order.id}
              className="card-hover rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-5 shadow-sm dark:border-white/10 dark:bg-[#242C30]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-base font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
                    Order #{order.orderNumber}
                  </span>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    PAID ({order.paymentMethod.toUpperCase()}) • {formatNaira(order.total)}
                  </p>
                </div>
                <span className="rounded-full bg-[#F2B705]/25 px-3 py-1 text-[11px] font-bold uppercase text-[#1E2528] dark:text-[#F2B705]">
                  {order.status.replace('_', ' ')}
                </span>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-stone-700 dark:text-stone-200">
                <p className="font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                  {order.customerName}
                </p>
                {order.deliveryAddress && (
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#A61C28] dark:text-[#F2B705]" />
                    <span>
                      {order.deliveryAddress}
                      {order.deliveryLandmark ? ` (${order.deliveryLandmark})` : ''}
                    </span>
                  </p>
                )}
                {order.customerPhone && (
                  <a
                    href={`tel:${order.customerPhone}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#A61C28] hover:underline dark:text-[#F2B705]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {order.customerPhone}
                  </a>
                )}
              </div>

              <div className="mt-4 flex gap-2 border-t border-amber-900/10 pt-4 dark:border-white/10">
                {order.status !== 'out_for_delivery' && (
                  <button
                    type="button"
                    onClick={() => onUpdateOrderStatus(order.id, 'out_for_delivery')}
                    className="flex-1 rounded-xl bg-[#A61C28] py-2.5 text-xs font-bold text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
                  >
                    Take Off (Out for Delivery)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onUpdateOrderStatus(order.id, 'completed')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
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
