import { useCallback, useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { fetchChatMessages } from '../api/chats';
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

export function serializeFirestoreMessage(doc) {
  const data = doc.data() || {};
  const createdAt = serializeTimestamp(data.createdAt);
  const createdAtMs = Number(data.createdAtMs)
    || (createdAt ? new Date(createdAt).getTime() : Date.now());

  return {
    id: doc.id,
    senderId: data.senderId || '',
    senderRole: data.senderRole || '',
    senderName: data.senderName || '',
    text: data.text || '',
    createdAt: createdAt || new Date(createdAtMs).toISOString(),
    createdAtMs,
  };
}

export function sortChatMessages(items) {
  return [...items].sort((a, b) => {
    const aTime = Number(a.createdAtMs) || (a.createdAt ? new Date(a.createdAt).getTime() : 0);
    const bTime = Number(b.createdAtMs) || (b.createdAt ? new Date(b.createdAt).getTime() : 0);
    return aTime - bTime;
  });
}

function mergeMessages(current, incoming) {
  const map = new Map(current.map((item) => [item.id, item]));
  incoming.forEach((item) => {
    if (item?.id) map.set(item.id, item);
  });
  return sortChatMessages([...map.values()]);
}

export function useChatMessagesRealtime(threadId) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(Boolean(threadId));
  const [error, setError] = useState('');
  const [usePolling, setUsePolling] = useState(false);

  const loadViaApi = useCallback(async ({ silent = false } = {}) => {
    if (!threadId) {
      setMessages([]);
      setLoading(false);
      return;
    }

    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const data = await fetchChatMessages(threadId);
      const items = sortChatMessages(Array.isArray(data) ? data : []);
      setMessages((current) => (silent ? mergeMessages(current, items) : items));
      setError('');
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Failed to load messages');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [threadId]);

  useEffect(() => {
    setUsePolling(false);
    setMessages([]);
  }, [threadId]);

  useEffect(() => {
    if (!threadId) {
      setMessages([]);
      setLoading(false);
      setError('');
      return undefined;
    }

    if (usePolling) return undefined;

    setLoading(true);
    setError('');

    const unsubscribe = onSnapshot(
      collection(db, 'chatThreads', threadId, 'messages'),
      { includeMetadataChanges: true },
      (snapshot) => {
        const items = snapshot.docs.map(serializeFirestoreMessage);
        setMessages(sortChatMessages(items));
        setLoading(false);
        setError('');
      },
      (err) => {
        console.warn('Firestore chat messages listener failed, falling back to API polling:', err);
        setUsePolling(true);
        loadViaApi();
      },
    );

    return unsubscribe;
  }, [threadId, usePolling, loadViaApi]);

  const silentReload = useCallback(() => {
    loadViaApi({ silent: true });
  }, [loadViaApi]);

  useRealtimeReload(silentReload, {
    enabled: Boolean(threadId),
    intervalMs: 1000,
  });

  return { messages, loading, error, setMessages };
}
