import { OfflineQueuedOrder } from '../types/pos';
import { Order } from '../types/order';
import { supabase } from './supabase';

const QUEUE_KEY = 'hiak_7080_offline_orders';

export function getOfflineQueue(): OfflineQueuedOrder[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as OfflineQueuedOrder[]) : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(queue: OfflineQueuedOrder[]): void {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export function enqueueOfflineOrder(order: Order): OfflineQueuedOrder {
  const queue = getOfflineQueue();
  const entry: OfflineQueuedOrder = {
    localId: order.localReceiptId || `OFF-${Date.now()}`,
    createdAt: new Date().toISOString(),
    retryCount: 0,
    orderData: {
      ...order,
      isOfflineQueued: true,
    },
  };

  queue.push(entry);
  saveOfflineQueue(queue);
  return entry;
}

export function removeOfflineOrder(localId: string): void {
  const queue = getOfflineQueue().filter((item) => item.localId !== localId);
  saveOfflineQueue(queue);
}

export function getOfflineQueueCount(): number {
  return getOfflineQueue().length;
}

export async function syncOfflineOrders(): Promise<{
  synced: number;
  failed: number;
}> {
  if (!navigator.onLine || !supabase) {
    return { synced: 0, failed: getOfflineQueue().length };
  }

  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, failed: 0 };

  let synced = 0;
  let failed = 0;
  const remaining: OfflineQueuedOrder[] = [];

  for (const item of queue) {
    try {
      const { error } = await supabase.from('orders').insert({
        ...item.orderData,
        is_offline_queued: false,
        synced_at: new Date().toISOString(),
      });

      if (error) {
        remaining.push({
          ...item,
          retryCount: item.retryCount + 1,
          lastError: error.message,
        });
        failed++;
      } else {
        synced++;
      }
    } catch (err) {
      remaining.push({
        ...item,
        retryCount: item.retryCount + 1,
        lastError: err instanceof Error ? err.message : 'Network sync failed',
      });
      failed++;
    }
  }

  saveOfflineQueue(remaining);
  return { synced, failed };
}
