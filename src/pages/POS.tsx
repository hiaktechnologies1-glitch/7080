import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { POSMenuGrid } from '../components/pos/POSMenuGrid';
import { POSCart } from '../components/pos/POSCart';
import { ThermalReceipt } from '../components/pos/ThermalReceipt';
import { CartItem, MenuItem, MenuModifier } from '../types/menu';
import { Order, PaymentMethod } from '../types/order';
import { StaffUser } from '../types/user';
import {
  enqueueOfflineOrder,
  getOfflineQueueCount,
  syncOfflineOrders,
} from '../lib/offlineQueue';
import { generatePaymentReference } from '../lib/payments';

interface POSProps {
  menuItems: MenuItem[];
  currentUser: StaffUser | null;
  onCreateOrder: (order: Order) => void;
  orders: Order[];
}

export const POS: React.FC<POSProps> = ({
  menuItems,
  currentUser,
  onCreateOrder,
  orders,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<'pos_walkin' | 'pos_dinein'>('pos_walkin');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountTendered, setAmountTendered] = useState<number>(0);
  const [cashSplitAmount, setCashSplitAmount] = useState<number>(0);
  const [customerName, setCustomerName] = useState('');
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [offlineCount, setOfflineCount] = useState<number>(() => getOfflineQueueCount());
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineOrders().then(() => {
        setOfflineCount(getOfflineQueueCount());
      });
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const addItemToCart = (item: MenuItem, modifiers: MenuModifier[] = []) => {
    const modSum = modifiers.reduce((s, m) => s + m.price, 0);
    setCart((prev) => {
      const idx = prev.findIndex(
        (c) =>
          c.menuItem.id === item.id &&
          JSON.stringify(c.selectedModifiers) === JSON.stringify(modifiers)
      );
      if (idx > -1) {
        const next = [...prev];
        const qty = next[idx].quantity + 1;
        next[idx] = {
          ...next[idx],
          quantity: qty,
          lineTotal: qty * (item.price + modSum),
        };
        return next;
      }
      return [
        ...prev,
        {
          menuItem: item,
          quantity: 1,
          selectedModifiers: modifiers,
          lineTotal: item.price + modSum,
        },
      ];
    });
  };

  const updateQuantity = (index: number, delta: number) => {
    setCart((prev) => {
      const next = [...prev];
      const target = next[index];
      if (!target) return prev;
      const newQty = target.quantity + delta;
      if (newQty <= 0) return prev.filter((_, i) => i !== index);
      const modSum = target.selectedModifiers.reduce((s, m) => s + m.price, 0);
      next[index] = {
        ...target,
        quantity: newQty,
        lineTotal: newQty * (target.menuItem.price + modSum),
      };
      return next;
    });
  };

  const handleCompleteSale = () => {
    if (cart.length === 0) return;
    setIsSubmitting(true);

    const subtotal = cart.reduce((s, i) => s + i.lineTotal, 0);
    const orderNumber = `7080-${Math.floor(1000 + Math.random() * 9000)}`;
    const isOffline = !navigator.onLine;

    const splitPayments =
      paymentMethod === 'split'
        ? [
            { method: 'cash' as const, amount: cashSplitAmount },
            {
              method: 'bank_transfer' as const,
              amount: Math.max(0, subtotal - cashSplitAmount),
            },
          ]
        : undefined;

    const newOrder: Order = {
      id: `pos-${Date.now()}`,
      orderNumber,
      channel: orderType,
      status: 'new',
      paymentStatus: 'paid',
      paymentMethod,
      paymentReference: generatePaymentReference('POS'),
      splitPayments,
      items: cart,
      subtotal,
      deliveryFee: 0,
      discount: 0,
      total: subtotal,
      customerName: customerName.trim() || undefined,
      cashierId: currentUser?.id,
      cashierName: currentUser?.fullName || 'Counter Cashier',
      isOfflineQueued: isOffline,
      localReceiptId: isOffline ? `OFF-${Date.now()}` : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isOffline) {
      enqueueOfflineOrder(newOrder);
      setOfflineCount(getOfflineQueueCount());
      setStatusBanner(
        `Offline mode: Receipt ${orderNumber} queued locally and will sync automatically.`
      );
    } else {
      setStatusBanner(`Sale ${orderNumber} completed and sent to Kitchen.`);
    }

    onCreateOrder(newOrder);
    setReceiptOrder(newOrder);
    setCart([]);
    setAmountTendered(0);
    setCashSplitAmount(0);
    setCustomerName('');
    setIsSubmitting(false);
  };

  const handleManualSync = async () => {
    const res = await syncOfflineOrders();
    setOfflineCount(getOfflineQueueCount());
    setStatusBanner(`Sync finished: ${res.synced} synced, ${res.failed} remaining.`);
  };

  return (
    <DashboardShell
      title="Counter Point of Sale (POS)"
      subtitle="Walk-in & dine-in checkout with offline queue support"
      roleLabel={currentUser?.role ? currentUser.role.toUpperCase() : 'CASHIER'}
      isOnline={isOnline}
      offlineQueueCount={offlineCount}
    >
      {statusBanner && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#F2B705]/50 bg-[#FFF4DF] px-4 py-2.5 text-xs font-bold text-[#1E2528] dark:border-[#F2B705]/30 dark:bg-[#242C30] dark:text-[#F8F5EE]">
          <span>{statusBanner}</span>
          {offlineCount > 0 && (
            <button
              type="button"
              onClick={handleManualSync}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#A61C28] px-3 py-1 text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync Now
            </button>
          )}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 xl:col-span-8">
          <POSMenuGrid
            items={menuItems}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onQuickAdd={(item) => addItemToCart(item)}
          />
        </div>

        <div className="lg:col-span-5 xl:col-span-4">
          <POSCart
            items={cart}
            orderType={orderType}
            onChangeOrderType={setOrderType}
            paymentMethod={paymentMethod}
            onChangePaymentMethod={setPaymentMethod}
            amountTendered={amountTendered}
            onChangeAmountTendered={setAmountTendered}
            cashSplitAmount={cashSplitAmount}
            onChangeCashSplitAmount={setCashSplitAmount}
            customerName={customerName}
            onChangeCustomerName={setCustomerName}
            onUpdateQuantity={updateQuantity}
            onRemoveItem={(idx) => setCart((p) => p.filter((_, i) => i !== idx))}
            onClearCart={() => setCart([])}
            onCompleteSale={handleCompleteSale}
            onOpenReceipt={() => setReceiptOrder(orders[0] || null)}
            isSubmitting={isSubmitting}
          />
        </div>
      </div>

      <ThermalReceipt order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </DashboardShell>
  );
};
