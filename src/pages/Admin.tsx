import React from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { MenuItem } from '../types/menu';
import { Order } from '../types/order';
import { StaffUser } from '../types/user';
import { formatNaira } from '../lib/payments';
import { MOCK_STAFF } from '../lib/mockData';

interface AdminProps {
  menuItems: MenuItem[];
  onToggleAvailability: (itemId: string) => void;
  orders: Order[];
  currentUser: StaffUser | null;
}

export const Admin: React.FC<AdminProps> = ({
  menuItems,
  onToggleAvailability,
  orders,
  currentUser,
}) => {
  const paidOrders = orders.filter((o) => o.paymentStatus === 'paid');
  const onlineRevenue = paidOrders
    .filter((o) => o.channel === 'online_delivery' || o.channel === 'online_pickup')
    .reduce((s, o) => s + o.total, 0);
  const posRevenue = paidOrders
    .filter((o) => o.channel === 'pos_walkin' || o.channel === 'pos_dinein')
    .reduce((s, o) => s + o.total, 0);

  return (
    <DashboardShell
      title="Owner & Manager Admin"
      subtitle="Daily stock controls, staff accounts, and online vs. POS sales"
      roleLabel={currentUser?.role ? currentUser.role.toUpperCase() : 'OWNER'}
    >
      {/* KPI Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card-hover rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-5 shadow-sm dark:border-white/10 dark:bg-[#242C30]">
          <p className="text-xs font-semibold text-stone-600 dark:text-stone-400">
            Total Paid Sales
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
            {formatNaira(onlineRevenue + posRevenue)}
          </p>
        </div>
        <div className="card-hover rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-5 shadow-sm dark:border-white/10 dark:bg-[#242C30]">
          <p className="text-xs font-semibold text-stone-600 dark:text-stone-400">
            Online Prepaid Sales
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#A61C28] dark:text-[#F2B705]">
            {formatNaira(onlineRevenue)}
          </p>
        </div>
        <div className="card-hover rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-5 shadow-sm dark:border-white/10 dark:bg-[#242C30]">
          <p className="text-xs font-semibold text-stone-600 dark:text-stone-400">
            Counter POS Sales
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
            {formatNaira(posRevenue)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily Availability Toggles (Feeds AI Assistant too) */}
        <div className="card-hover rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-5 shadow-sm dark:border-white/10 dark:bg-[#242C30]">
          <h2 className="mb-1 text-sm font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
            Today&apos;s Menu Availability
          </h2>
          <p className="mb-4 text-xs text-stone-600 dark:text-stone-400">
            Toggling off immediately hides items from the AI Ordering Assistant.
          </p>

          <div className="divide-y divide-amber-900/10 dark:divide-white/10">
            {menuItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                    {item.name}
                  </p>
                  <p className="text-stone-600 dark:text-stone-400">
                    {formatNaira(item.price)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleAvailability(item.id)}
                  className={`rounded-full px-3.5 py-1.5 font-bold transition ${
                    item.isAvailableToday
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300'
                      : 'bg-red-100 text-[#A61C28] hover:bg-red-200 dark:bg-red-950/70 dark:text-red-300'
                  }`}
                >
                  {item.isAvailableToday ? 'Available' : 'Sold Out'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Multi-Account Staff List */}
        <div className="card-hover rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-5 shadow-sm dark:border-white/10 dark:bg-[#242C30]">
          <h2 className="mb-1 text-sm font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
            Staff Accounts (RBAC)
          </h2>
          <p className="mb-4 text-xs text-stone-600 dark:text-stone-400">
            Role-based accounts for counter, kitchen, dispatch, and management.
          </p>

          <div className="divide-y divide-amber-900/10 dark:divide-white/10">
            {MOCK_STAFF.map((staff) => (
              <div
                key={staff.id}
                className="flex items-center justify-between py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                    {staff.fullName}
                  </p>
                  <p className="text-stone-600 dark:text-stone-400">
                    {staff.email}
                  </p>
                </div>
                <span className="rounded-full bg-[#A61C28] px-3 py-1 text-[10px] font-bold uppercase text-white dark:bg-[#F2B705] dark:text-[#1E2528]">
                  {staff.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
};
