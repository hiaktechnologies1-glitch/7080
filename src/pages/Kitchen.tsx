import React from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Order, OrderStatus } from '../types/order';
import { formatNaira } from '../lib/payments';

interface KitchenProps {
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
}

export const Kitchen: React.FC<KitchenProps> = ({
  orders,
  onUpdateOrderStatus,
}) => {
  // Only show orders that are paid (or walk-in POS tickets)
  const kitchenOrders = orders.filter(
    (o) => o.paymentStatus === 'paid' && o.status !== 'completed' && o.status !== 'cancelled'
  );

  const columns: { title: string; status: OrderStatus; nextStatus?: OrderStatus; nextLabel?: string }[] = [
    {
      title: 'Incoming',
      status: 'new',
      nextStatus: 'preparing',
      nextLabel: 'Start Preparing',
    },
    {
      title: 'Preparing',
      status: 'preparing',
      nextStatus: 'ready',
      nextLabel: 'Mark Ready',
    },
    {
      title: 'Ready for Pickup / Rider',
      status: 'ready',
      nextStatus: 'completed',
      nextLabel: 'Complete Order',
    },
  ];

  return (
    <DashboardShell
      title="Kitchen Display System (KDS)"
      subtitle="Live queue for online prepaid orders and counter POS tickets"
      roleLabel="KITCHEN / CHEF"
    >
      <div className="grid gap-5 md:grid-cols-3">
        {columns.map((col) => {
          const list = kitchenOrders.filter((o) => o.status === col.status);
          return (
            <div
              key={col.status}
              className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between border-b border-gray-100 pb-2">
                <h2 className="text-sm font-extrabold text-[#1E2528]">{col.title}</h2>
                <span className="rounded-full bg-[#1E2528] px-2.5 py-0.5 text-xs font-bold text-[#F2B705]">
                  {list.length}
                </span>
              </div>

              <div className="space-y-3">
                {list.length === 0 ? (
                  <p className="py-8 text-center text-xs text-gray-400">No tickets</p>
                ) : (
                  list.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-xl border border-gray-200 bg-[#F9FAFB] p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-[#1E2528]">
                          #{order.orderNumber}
                        </span>
                        <span className="rounded-md bg-[#A61C28]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#A61C28]">
                          {order.channel.replace('_', ' ')}
                        </span>
                      </div>

                      <ul className="mt-2.5 space-y-1 text-xs text-gray-700">
                        {order.items.map((item, idx) => (
                          <li key={`${item.menuItem.id}-${idx}`} className="font-semibold">
                            {item.quantity}x {item.menuItem.name}
                          </li>
                        ))}
                      </ul>

                      <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-2.5">
                        <span className="text-xs font-bold text-[#1E2528]">
                          {formatNaira(order.total)}
                        </span>
                        {col.nextStatus && col.nextLabel && (
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, col.nextStatus!)}
                            className="rounded-lg bg-[#1E2528] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#A61C28]"
                          >
                            {col.nextLabel}
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </DashboardShell>
  );
};
