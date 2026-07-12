import { getDB } from './db';
import { v7 as uuidv7 } from 'uuid';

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
      const response = await fetch(item.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': item.idempotency_key,
        },
        body: JSON.stringify(item.payload),
      });
      
      if (response.ok) {
        await db.delete('outbox', item.idempotency_key);
      } else if (response.status >= 400 && response.status < 500) {
        await db.delete('outbox', item.idempotency_key);
      } else {
        throw new Error('Server error');
      }
    } catch (err) {
      item.sync_status = 'pending';
      item.retry_count += 1;
      await db.put('outbox', item);
    }
  }
};
