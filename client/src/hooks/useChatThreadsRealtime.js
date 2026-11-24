import { useCallback, useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { fetchChatThreads } from '../api/chats';
import { db } from '../config/firebaseDb';
import { useRealtimeReload } from './useRealtimeReload';

function serializeTimestamp(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
}

export function serializeFirestoreThread(doc) {
  const data = doc.data() || {};
  const lastMessageAt = serializeTimestamp(data.lastMessageAt);
  const lastMessageAtMs = Number(data.lastMessageAtMs)
    || (lastMessageAt ? new Date(lastMessageAt).getTime() : 0);

  return {
    id: doc.id,
    customerId: data.customerId || doc.id,
    customerName: data.customerName || '',
    customerEmail: data.customerEmail || '',
    customerPhotoURL: data.customerPhotoURL || '',
    lastMessage: data.lastMessage || '',
    lastMessageAt: lastMessageAt || (lastMessageAtMs ? new Date(lastMessageAtMs).toISOString() : null),
    lastMessageAtMs,
    lastSenderRole: data.lastSenderRole || '',
    lastSenderId: data.lastSenderId || '',
    lastSenderName: data.lastSenderName || '',
    customerUnreadCount: Number(data.customerUnreadCount) || 0,
    staffUnreadCount: Number(data.staffUnreadCount) || 0,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

export function sortChatThreads(items) {
  return [...items].sort((a, b) => {
    const aTime = Number(a.lastMessageAtMs)
      || (a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0)
      || (a.updatedAt ? new Date(a.updatedAt).getTime() : 0);
    const bTime = Number(b.lastMessageAtMs)
      || (b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0)
      || (b.updatedAt ? new Date(b.updatedAt).getTime() : 0);
    return bTime - aTime;
  });
}

function mergeThreads(current, incoming) {
  const map = new Map(current.map((item) => [item.id, item]));
  incoming.forEach((item) => {
    if (item?.id) map.set(item.id, item);
  });
  return sortChatThreads([...map.values()]);
}

export function useChatThreadsRealtime() {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [usePolling, setUsePolling] = useState(false);

  const loadViaApi = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const data = await fetchChatThreads();
      const items = sortChatThreads(Array.isArray(data) ? data : []);
      setThreads((current) => (silent ? mergeThreads(current, items) : items));
      setError('');
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Failed to load conversations');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (usePolling) return undefined;

    setLoading(true);
    setError('');

    const unsubscribe = onSnapshot(
      collection(db, 'chatThreads'),
      { includeMetadataChanges: true },
      (snapshot) => {
        const items = snapshot.docs.map(serializeFirestoreThread);
        setThreads(sortChatThreads(items));
        setLoading(false);
        setError('');
      },
      (err) => {
        console.warn('Firestore chat threads listener failed, falling back to API polling:', err);
        setUsePolling(true);
        loadViaApi();
      },
    );

    return unsubscribe;
  }, [usePolling, loadViaApi]);

  const silentReload = useCallback(() => {
    loadViaApi({ silent: true });
  }, [loadViaApi]);

  useRealtimeReload(silentReload, { enabled: true, intervalMs: usePolling ? 1000 : 2000 });

  return { threads, loading, error, setThreads };
}
