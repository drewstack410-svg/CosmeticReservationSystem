import { useCallback, useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { fetchAppointments } from '../api/appointments';
import { db } from '../config/firebaseDb';
import { serializeFirestoreAppointment, sortAppointments } from '../utils/appointments';
import { useRealtimeReload } from './useRealtimeReload';

/**
 * Keeps admin appointments in sync via Firestore snapshots, with API polling fallback.
 */
export function useAppointmentsRealtime() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [usePolling, setUsePolling] = useState(false);

  const loadViaApi = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const data = await fetchAppointments();
      setAppointments(sortAppointments(Array.isArray(data) ? data : []));
      setError('');
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Failed to load appointments');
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
      collection(db, 'appointments'),
      (snapshot) => {
        const items = snapshot.docs.map(serializeFirestoreAppointment);
        setAppointments(sortAppointments(items));
        setLoading(false);
        setError('');
      },
      (err) => {
        console.warn('Firestore appointments listener failed, falling back to API polling:', err);
        setUsePolling(true);
        loadViaApi();
      },
    );

    return unsubscribe;
  }, [usePolling, loadViaApi]);

  const silentReload = useCallback(() => {
    loadViaApi({ silent: true });
  }, [loadViaApi]);

  useRealtimeReload(silentReload, { enabled: usePolling, intervalMs: 5000 });

  return { appointments, loading, error, setAppointments };
}
