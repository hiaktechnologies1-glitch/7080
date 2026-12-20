import { PaymentMethod, SplitPaymentEntry } from './order';

export interface POSShift {
  id: string;
  cashierId: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string;
  openingCash: number;
  expectedClosingCash?: number;
  actualClosingCash?: number;
  totalCashSales: number;
  totalTransferSales: number;
  totalTerminalSales: number;
  totalOrders: number;
  status: 'open' | 'closed';
  notes?: string;
}

export interface POSCheckoutPayload {
  orderType: 'pos_walkin' | 'pos_dinein';
  paymentMethod: PaymentMethod;
  splitPayments?: SplitPaymentEntry[];
  amountTendered?: number;
  changeDue?: number;
  customerName?: string;
  customerPhone?: string;
  discount?: number;
  note?: string;
}

export interface OfflineQueuedOrder {
  localId: string;
  createdAt: string;
  retryCount: number;
  lastError?: string;
  orderData: Record<string, unknown>;
}
