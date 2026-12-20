import { OrderChannel, PaymentMethod } from '../types/order';

export interface PaymentInitOptions {
  orderNumber: string;
  amountNaira: number;
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  method: Extract<PaymentMethod, 'paystack' | 'flutterwave' | 'bank_transfer'>;
}

export interface PaymentInitResult {
  success: boolean;
  reference: string;
  message: string;
}

export function generatePaymentReference(prefix = '7080'): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

export function formatNaira(amount: number): string {
  return `₦${Number(amount || 0).toLocaleString('en-NG')}`;
}

/**
 * Business Rule:
 * Online delivery orders MUST be paid before a dispatch rider takes off.
 */
export function isPrepaidRequired(channel: OrderChannel): boolean {
  return channel === 'online_delivery';
}

export function getAllowedPaymentMethods(channel: OrderChannel): PaymentMethod[] {
  if (channel === 'online_delivery') {
    return ['paystack', 'flutterwave', 'bank_transfer'];
  }
  if (channel === 'online_pickup') {
    return ['paystack', 'flutterwave', 'bank_transfer', 'cash'];
  }
  // Walk-in / Dine-in POS
  return ['cash', 'pos_terminal', 'bank_transfer', 'split'];
}

export async function initiateOnlinePayment(
  options: PaymentInitOptions
): Promise<PaymentInitResult> {
  const reference = generatePaymentReference(options.method.slice(0, 2).toUpperCase());

  // Placeholder for live Paystack/Flutterwave Edge Function or inline SDK trigger.
  // Always verify payment server-side via webhook before releasing an order to the rider.
  await new Promise((resolve) => setTimeout(resolve, 600));

  return {
    success: true,
    reference,
    message:
      options.method === 'bank_transfer'
        ? `Transfer reference ${reference} generated. Order will be dispatched once confirmed.`
        : `Payment reference ${reference} initialized via ${options.method.toUpperCase()}.`,
  };
}
