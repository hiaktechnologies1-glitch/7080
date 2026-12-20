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
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-xs font-semibold text-gray-500">Total Paid Sales</p>
          <p className="mt-1 text-2xl font-extrabold text-[#1E2528]">
            {formatNaira(onlineRevenue + posRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-xs font-semibold text-gray-500">Online Prepaid Sales</p>
          <p className="mt-1 text-2xl font-extrabold text-[#A61C28]">
            {formatNaira(onlineRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-xs font-semibold text-gray-500">Counter POS Sales</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            {formatNaira(posRevenue)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily Availability Toggles (Feeds AI Assistant too) */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="mb-1 text-sm font-extrabold text-[#1E2528]">
            Today&apos;s Menu Availability
          </h2>
          <p className="mb-4 text-xs text-gray-500">
            Toggling off immediately hides items from the AI Ordering Assistant.
          </p>

          <div className="divide-y divide-gray-100">
            {menuItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#1E2528]">{item.name}</p>
                  <p className="text-gray-500">{formatNaira(item.price)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleAvailability(item.id)}
                  className={`rounded-full px-3.5 py-1.5 font-bold transition ${
                    item.isAvailableToday
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-red-100 text-[#A61C28]'
                  }`}
                >
                  {item.isAvailableToday ? 'Available' : 'Sold Out'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Multi-Account Staff List */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="mb-1 text-sm font-extrabold text-[#1E2528]">
            Staff Accounts (RBAC)
          </h2>
          <p className="mb-4 text-xs text-gray-500">
            Role-based accounts for counter, kitchen, dispatch, and management.
          </p>

          <div className="divide-y divide-gray-100">
            {MOCK_STAFF.map((staff) => (
              <div
                key={staff.id}
                className="flex items-center justify-between py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#1E2528]">{staff.fullName}</p>
                  <p className="text-gray-500">{staff.email}</p>
                </div>
                <span className="rounded-full bg-[#1E2528] px-3 py-1 text-[10px] font-bold uppercase text-[#F2B705]">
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
