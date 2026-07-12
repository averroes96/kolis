import { openDB } from 'idb';
import type { DBSchema, IDBPDatabase } from 'idb';

interface KolisDriverDB extends DBSchema {
  outbox: {
    key: string;
    value: {
      idempotency_key: string;
      endpoint: string;
      payload: any;
      timestamp: number;
      sync_status: 'pending' | 'syncing' | 'failed';
      retry_count: number;
    };
    indexes: { 'by-status': string };
  };
}

let dbPromise: Promise<IDBPDatabase<KolisDriverDB>>;

export const initDB = () => {
  dbPromise = openDB<KolisDriverDB>('kolis-driver', 1, {
    upgrade(db) {
      const store = db.createObjectStore('outbox', {
        keyPath: 'idempotency_key',
      });
      store.createIndex('by-status', 'sync_status');
    },
  });
};

export const getDB = () => dbPromise;
