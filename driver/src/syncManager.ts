import { getDB } from './db';
import { v7 as uuidv7 } from 'uuid';
import api from './api';

export const queueOutcome = async (endpoint: string, payload: any) => {
  const db = await getDB();
  const idempotency_key = uuidv7();
  
  await db.put('outbox', {
    idempotency_key,
    endpoint,
    payload,
    timestamp: Date.now(),
    sync_status: 'pending',
    retry_count: 0,
  });
  
  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    const registration = await navigator.serviceWorker.ready;
    try {
      await (registration as any).sync.register('sync-outcomes');
    } catch (err) {
      console.log('Background sync failed to register, falling back to manual flush', err);
      flushOutbox();
    }
  } else {
    flushOutbox();
  }
  
  return idempotency_key;
};

export const flushOutbox = async () => {
  const db = await getDB();
  const pendingItems = await db.getAllFromIndex('outbox', 'by-status', 'pending');
  
  for (const item of pendingItems) {
    item.sync_status = 'syncing';
    await db.put('outbox', item);
    
    try {
      const response = await api.post(item.endpoint, item.payload, {
        headers: {
          'Idempotency-Key': item.idempotency_key,
        }
      });
      await db.delete('outbox', item.idempotency_key);
    } catch (err: any) {
      if (err.response && err.response.status >= 400 && err.response.status < 500) {
        // Client error, no point retrying
        await db.delete('outbox', item.idempotency_key);
      } else {
        item.sync_status = 'pending';
        item.retry_count += 1;
        await db.put('outbox', item);
      }
    }
  }
};
