import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, Truck, ShoppingBag } from 'lucide-react';
import { CartItem } from '../types/menu';
import { Order, PaymentMethod } from '../types/order';
import {
  formatNaira,
  getAllowedPaymentMethods,
  initiateOnlinePayment,
} from '../lib/payments';
import { BRAND } from '../lib/mockData';

interface CheckoutProps {
  cartItems: CartItem[];
  onClearCart: () => void;
  onCreateOrder: (order: Order) => void;
}

export const Checkout: React.FC<CheckoutProps> = ({
  cartItems,
  onClearCart,
  onCreateOrder,
}) => {
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>('delivery');
  const channel = fulfillment === 'delivery' ? 'online_delivery' : 'online_pickup';
  const allowedMethods = getAllowedPaymentMethods(channel);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('paystack');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryLandmark, setDeliveryLandmark] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const subtotal = cartItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const deliveryFee = fulfillment === 'delivery' ? BRAND.deliveryFee : 0;
  const total = subtotal + deliveryFee;

  const effectivePaymentMethod: PaymentMethod = allowedMethods.includes(paymentMethod)
    ? paymentMethod
    : 'paystack';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (cartItems.length === 0) {
      setErrorMsg('Your cart is empty.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Please enter your name and phone number.');
      return;
    }
    if (fulfillment === 'delivery' && !deliveryAddress.trim()) {
      setErrorMsg('Delivery address is required for dispatch.');
      return;
    }

    setIsSubmitting(true);
    try {
      const orderNumber = `7080-${Math.floor(1000 + Math.random() * 9000)}`;
      const onlineMethod =
        effectivePaymentMethod === 'flutterwave' ||
        effectivePaymentMethod === 'bank_transfer'
          ? effectivePaymentMethod
          : 'paystack';

      const paymentRes = await initiateOnlinePayment({
        orderNumber,
        amountNaira: total,
        customerEmail: customerEmail.trim() || 'customer@7080foods.ng',
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        method: onlineMethod,
      });

      const isPaidNow = effectivePaymentMethod !== 'bank_transfer';

      const newOrder: Order = {
        id: `ord-${Date.now()}`,
        orderNumber,
        channel,
        status: isPaidNow ? 'new' : 'awaiting_payment',
        paymentStatus: isPaidNow ? 'paid' : 'pending',
        paymentMethod: effectivePaymentMethod,
        paymentReference: paymentRes.reference,
        items: cartItems,
        subtotal,
        deliveryFee,
        discount: 0,
        total,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        deliveryAddress: fulfillment === 'delivery' ? deliveryAddress.trim() : undefined,
        deliveryLandmark:
          fulfillment === 'delivery' ? deliveryLandmark.trim() : undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      onCreateOrder(newOrder);
      onClearCart();
      setPlacedOrder(newOrder);
    } catch {
      setErrorMsg('Could not initialize payment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="card-hover rounded-3xl border border-amber-900/10 bg-[#FFFDF9] p-8 text-center shadow-sm dark:border-white/10 dark:bg-[#242C30]">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600 dark:text-emerald-400" />
          <h1 className="mt-4 text-2xl font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
            Order Received: {placedOrder.orderNumber}
          </h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
            Payment Ref: <strong>{placedOrder.paymentReference}</strong> • Status:{' '}
            <span className="font-bold uppercase text-[#A61C28] dark:text-[#F2B705]">
              {placedOrder.paymentStatus === 'paid'
                ? 'Paid — Sent to Kitchen'
                : 'Awaiting Bank Transfer Verification'}
            </span>
          </p>
          <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
            Dispatch riders only take off after payment confirmation is verified.
          </p>
          <Link
            to="/menu"
            className="mt-6 inline-block rounded-xl bg-[#A61C28] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
          >
            Back to Menu
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-3xl font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
        Checkout
      </h1>

      {cartItems.length === 0 ? (
        <div className="card-hover rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-10 text-center dark:border-white/10 dark:bg-[#242C30]">
          <p className="text-sm font-semibold text-stone-600 dark:text-stone-300">
            Your cart is empty.
          </p>
          <Link
            to="/menu"
            className="mt-4 inline-block rounded-xl bg-[#A61C28] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
          >
            Browse Menu
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Fulfillment Toggle */}
            <div className="card-hover rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-5 dark:border-white/10 dark:bg-[#242C30]">
              <h2 className="mb-3 text-sm font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
                1. Fulfillment Method
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFulfillment('delivery')}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition ${
                    fulfillment === 'delivery'
                      ? 'border-[#A61C28] bg-[#A61C28] text-white dark:border-[#F2B705] dark:bg-[#F2B705] dark:text-[#1E2528]'
                      : 'border-amber-900/15 bg-white text-[#1E2528] hover:border-[#F2B705] dark:border-white/15 dark:bg-[#1B2124] dark:text-stone-200'
                  }`}
                >
                  <Truck className="h-4 w-4" />
                  Online Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillment('pickup')}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition ${
                    fulfillment === 'pickup'
                      ? 'border-[#A61C28] bg-[#A61C28] text-white dark:border-[#F2B705] dark:bg-[#F2B705] dark:text-[#1E2528]'
                      : 'border-amber-900/15 bg-white text-[#1E2528] hover:border-[#F2B705] dark:border-white/15 dark:bg-[#1B2124] dark:text-stone-200'
                  }`}
                >
                  <ShoppingBag className="h-4 w-4" />
                  Pickup at Eatery
                </button>
              </div>
            </div>

            {/* Customer Details */}
            <div className="card-hover space-y-4 rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-5 dark:border-white/10 dark:bg-[#242C30]">
              <h2 className="text-sm font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
                2. Customer Details
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full Name *"
                  className="rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-[#1E2528] outline-none transition focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE] dark:placeholder:text-stone-400"
                />
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Phone Number (WhatsApp) *"
                  className="rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-[#1E2528] outline-none transition focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE] dark:placeholder:text-stone-400"
                />
              </div>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Email for Receipt (optional)"
                className="w-full rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-[#1E2528] outline-none transition focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE] dark:placeholder:text-stone-400"
              />
              {fulfillment === 'delivery' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Street / Area Address *"
                    className="rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-[#1E2528] outline-none transition focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE] dark:placeholder:text-stone-400"
                  />
                  <input
                    type="text"
                    value={deliveryLandmark}
                    onChange={(e) => setDeliveryLandmark(e.target.value)}
                    placeholder="Nearest Landmark"
                    className="rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-[#1E2528] outline-none transition focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE] dark:placeholder:text-stone-400"
                  />
                </div>
              )}
            </div>

            {/* Prepaid Payment Methods */}
            <div className="card-hover rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-5 dark:border-white/10 dark:bg-[#242C30]">
              <h2 className="mb-2 text-sm font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
                3. Prepaid Payment Method
              </h2>
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#F2B705]/40 bg-[#F2B705]/15 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#A61C28] dark:text-[#F2B705]" />
                <span>
                  {fulfillment === 'delivery'
                    ? 'Pay on Delivery is disabled. Payment must be confirmed before rider dispatch.'
                    : 'Pay online now or pay cash at the pickup counter.'}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {allowedMethods.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-xl border px-4 py-3 text-left text-xs font-bold uppercase transition ${
                      effectivePaymentMethod === method
                        ? 'border-[#A61C28] bg-[#A61C28] text-white dark:border-[#F2B705] dark:bg-[#F2B705] dark:text-[#1E2528]'
                        : 'border-amber-900/15 bg-white text-[#1E2528] hover:border-[#F2B705] dark:border-white/15 dark:bg-[#1B2124] dark:text-stone-200'
                    }`}
                  >
                    {method.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-red-100 px-4 py-3 text-xs font-semibold text-[#A61C28] dark:bg-red-950/70 dark:text-red-300">
                {errorMsg}
              </p>
            )}
          </div>

          {/* Summary */}
          <div className="card-hover h-fit rounded-2xl border border-amber-900/10 bg-[#FFFDF9] p-5 shadow-sm dark:border-white/10 dark:bg-[#242C30]">
            <h2 className="mb-4 text-sm font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
              Order Summary
            </h2>
            <div className="space-y-2.5 border-b border-amber-900/10 pb-4 text-xs dark:border-white/10">
              {cartItems.map((item, idx) => (
                <div
                  key={`${item.menuItem.id}-${idx}`}
                  className="flex justify-between text-[#1E2528] dark:text-stone-200"
                >
                  <span>
                    {item.quantity}x {item.menuItem.name}
                  </span>
                  <span className="font-bold">{formatNaira(item.lineTotal)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 py-4 text-xs">
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Subtotal</span>
                <span>{formatNaira(subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Delivery Fee</span>
                <span>{formatNaira(deliveryFee)}</span>
              </div>
              <div className="flex justify-between border-t border-amber-900/10 pt-2 text-base font-extrabold text-[#1E2528] dark:border-white/10 dark:text-[#F8F5EE]">
                <span>Total</span>
                <span>{formatNaira(total)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-[#A61C28] py-3.5 text-sm font-extrabold text-white transition hover:bg-[#F2B705] hover:text-[#1E2528] disabled:opacity-60"
            >
              {isSubmitting ? 'Confirming Payment...' : `Pay ${formatNaira(total)}`}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
