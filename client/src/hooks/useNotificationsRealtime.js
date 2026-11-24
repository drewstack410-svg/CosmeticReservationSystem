import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notifications';
import { db } from '../config/firebaseDb';
import { isCustomerRole } from '../api/roles';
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

function serializeFirestoreNotification(doc) {
  const data = doc.data() || {};
  return {
    id: doc.id,
    audience: data.audience || '',
    userId: data.userId || '',
    title: data.title || '',
    body: data.body || '',
    type: data.type || 'general',
    appointmentId: data.appointmentId || '',
    threadId: data.threadId || '',
    read: data.read === true,
    createdAt: serializeTimestamp(data.createdAt),
  };
}

function sortNotifications(items) {
  return [...items].sort((a, b) => {
    const aAt = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bAt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bAt - aAt;
  });
}

export function useNotificationsRealtime({ userId, roleKey }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [usePolling, setUsePolling] = useState(false);

  const isCustomer = isCustomerRole(roleKey);

  const loadViaApi = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const data = await fetchNotifications();
      setNotifications(sortNotifications(Array.isArray(data) ? data : []));
      setError('');
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Failed to load notifications');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!userId || usePolling) return undefined;

    setLoading(true);
    setError('');

    const notificationsQuery = isCustomer
      ? query(
        collection(db, 'notifications'),
        where('audience', '==', 'customer'),
        where('userId', '==', userId),
      )
      : query(
        collection(db, 'notifications'),
        where('audience', '==', 'staff'),
      );

    const unsubscribe = onSnapshot(
      notificationsQuery,
      (snapshot) => {
        const items = snapshot.docs.map(serializeFirestoreNotification);
        setNotifications(sortNotifications(items));
        setLoading(false);
        setError('');
      },
      (err) => {
        console.warn('Firestore notifications listener failed, falling back to API polling:', err);
        setUsePolling(true);
        loadViaApi();
      },
    );

    return unsubscribe;
  }, [userId, isCustomer, usePolling, loadViaApi]);

  const silentReload = useCallback(() => {
    loadViaApi({ silent: true });
  }, [loadViaApi]);

  useRealtimeReload(silentReload, { enabled: usePolling, intervalMs: 5000 });

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications],
  );

  const markRead = useCallback(async (id) => {
    const updated = await markNotificationRead(id);
    setNotifications((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
    return updated;
  }, []);

  const markAllRead = useCallback(async () => {
    await markAllNotificationsRead();
    setNotifications((current) => current.map((item) => ({ ...item, read: true })));
  }, []);

  return {
    notifications,
    loading,
    error,
    unreadCount,
    markRead,
    markAllRead,
  };
}
