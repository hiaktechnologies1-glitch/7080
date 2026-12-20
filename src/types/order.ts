import { CartItem } from './menu';

export type OrderChannel = 'online_delivery' | 'online_pickup' | 'pos_walkin' | 'pos_dinein';

export type PaymentMethod =
  | 'paystack'
  | 'flutterwave'
  | 'bank_transfer'
  | 'cash'
  | 'pos_terminal'
  | 'split';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type OrderStatus =
  | 'awaiting_payment'
  | 'new'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'completed'
  | 'cancelled';

export interface SplitPaymentEntry {
  method: 'cash' | 'bank_transfer' | 'pos_terminal';
  amount: number;
  reference?: string;
}

export interface Order {
  id: string;
  orderNumber: string; // e.g. "7080-1042"
  channel: OrderChannel;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  splitPayments?: SplitPaymentEntry[];

  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;

  // Customer info (required for online orders)
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  deliveryLandmark?: string;
  customerNote?: string;

  // Staff tracking
  cashierId?: string;
  cashierName?: string;
  assignedRiderId?: string;
  assignedRiderName?: string;

  // Offline POS sync metadata
  isOfflineQueued?: boolean;
  localReceiptId?: string;
  syncedAt?: string;

  createdAt: string;
  updatedAt: string;
}
