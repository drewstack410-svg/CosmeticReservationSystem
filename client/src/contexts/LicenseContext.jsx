import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import PropTypes from 'prop-types';
import {
  fetchLicenseStatus,
  isAwaitingLicenseActivation,
  isLicenseDataValid,
  isLicenseExpired,
  refreshLicenseStatus,
  releaseLicenseSession,
} from '../api/license';
import { useCapstone } from './CapstoneProvider';
import { useAuth } from './AuthContext';
import { useRealtimeReload } from '../hooks/useRealtimeReload';
import {
  areLicenseSessionClaimsPaused,
  resumeLicenseSessionClaims,
  shouldDropAuthedLicenseClaim,
} from '../utils/licenseSession';

const LicenseContext = createContext(null);

const CAPSTONE_LICENSE = { capstone: true };
/** Poll webhook store so dashboard + /license stay in sync with DrewStack. */
const LICENSE_POLL_MS = 10 * 1000;

export function useLicense() {
  const context = useContext(LicenseContext);
  if (!context) {
    throw new Error('useLicense must be used within a LicenseProvider');
  }
  return context;
}

function snapshotAccess({
  licensed,
  expired,
  awaitingActivation,
  notOnSeatList,
  deviceLimitFull,
  data,
}) {
  return {
    licensed: Boolean(licensed),
    expired: Boolean(expired),
    awaitingActivation: Boolean(awaitingActivation),
    notOnSeatList: Boolean(notOnSeatList),
    deviceLimitFull: Boolean(deviceLimitFull),
    data: data || null,
  };
}

export function LicenseProvider({ children }) {
  const { isCapstone: capstoneMode, licensingEnabled } = useCapstone();
  const skipLicense = capstoneMode || licensingEnabled === false;
  const { currentUser, token, loading: authLoading } = useAuth();
  const [license, setLicense] = useState(skipLicense ? CAPSTONE_LICENSE : null);
  const [licenseProfile, setLicenseProfile] = useState(skipLicense ? CAPSTONE_LICENSE : null);
  const [isExpired, setIsExpired] = useState(false);
  const [awaitingActivation, setAwaitingActivation] = useState(false);
  const [notOnSeatList, setNotOnSeatList] = useState(false);
  const [deviceLimitFull, setDeviceLimitFull] = useState(false);
  const [loading, setLoading] = useState(!skipLicense);
  /** False until the latest auth identity has a completed license status fetch. */
  const [statusReady, setStatusReady] = useState(skipLicense);
  const [error, setError] = useState('');
  const [lastCheckedAt, setLastCheckedAt] = useState(null);
  const inFlightRef = useRef(false);
  const requestSeqRef = useRef(0);
  /** null until first resolve — forces a non-silent initial fetch for anon + authed. */
  const authKeyRef = useRef(null);
  const readyWaitersRef = useRef([]);
  const authRef = useRef({ currentUser, token, authLoading });
  authRef.current = { currentUser, token, authLoading };
  const stateRef = useRef({
    license: null,
    isExpired: false,
    awaitingActivation: false,
    notOnSeatList: false,
    deviceLimitFull: false,
    licenseProfile: null,
  });
  stateRef.current = {
    license,
    isExpired,
    awaitingActivation,
    notOnSeatList,
    deviceLimitFull,
    licenseProfile,
  };

  const lastLicenseLogRef = useRef('');

  const logLicenseAccess = useCallback((access) => {
    const data = access?.data;
    const line = data?.capstone
      ? 'DrewStack: licensing skipped'
      : access?.licensed
        ? `DrewStack: connected (${data?.ownerEmail || data?.matchedSeatEmail || 'licensed'})`
        : `DrewStack: not connected${data?.reason || access?.expired ? ` — ${data?.reason || 'expired'}` : ' — no active subscription'}`;
    if (lastLicenseLogRef.current === line) return;
    lastLicenseLogRef.current = line;
    console.log(line, data || null);
  }, []);

  const flushReadyWaiters = useCallback((access) => {
    const waiters = readyWaitersRef.current;
    readyWaitersRef.current = [];
    waiters.forEach((resolve) => {
      try {
        resolve(access);
      } catch {
        // ignore waiter errors
      }
    });
  }, []);

  const applyExpiredLicense = useCallback((data) => {
    setLicense(null);
    setLicenseProfile(data || null);
    setIsExpired(true);
    setAwaitingActivation(false);
    setNotOnSeatList(false);
    setDeviceLimitFull(false);
    setError('');
  }, []);

  const applyLicense = useCallback((data, {
    licensedFlag,
    awaitingFlag,
    notOnSeatFlag,
    deviceLimitFullFlag,
  } = {}) => {
    if (!data) {
      setLicense(null);
      setLicenseProfile(null);
      setIsExpired(false);
      setAwaitingActivation(false);
      setNotOnSeatList(false);
      setDeviceLimitFull(false);
      return false;
    }

    if (isLicenseExpired(data) && !isAwaitingLicenseActivation(data)) {
      applyExpiredLicense(data);
      return false;
    }

    const awaiting = awaitingFlag != null
      ? Boolean(awaitingFlag)
      : isAwaitingLicenseActivation(data);

    const licensed = licensedFlag != null
      ? Boolean(licensedFlag)
      : isLicenseDataValid(data);

    const notSeated = notOnSeatFlag != null
      ? Boolean(notOnSeatFlag)
      : Boolean(data?.notOnSeatList);

    const limitFull = deviceLimitFullFlag != null
      ? Boolean(deviceLimitFullFlag)
      : Boolean(data?.deviceLimitFull);

    setIsExpired(false);
    setAwaitingActivation(awaiting && !licensed);
    setNotOnSeatList(notSeated && !licensed);
    setDeviceLimitFull(limitFull && !licensed);
    setLicense(licensed ? data : null);
    setLicenseProfile(data);
    setError('');
    return licensed;
  }, [applyExpiredLicense]);

  const refreshLicense = useCallback(async ({ silent = false, live = false, authToken } = {}) => {
    if (skipLicense) {
      setLicense(CAPSTONE_LICENSE);
      setLicenseProfile(CAPSTONE_LICENSE);
      setIsExpired(false);
      setAwaitingActivation(false);
      setNotOnSeatList(false);
      setDeviceLimitFull(false);
      setError('');
      setLastCheckedAt(new Date().toISOString());
      setStatusReady(true);
      if (!silent) setLoading(false);
      const access = snapshotAccess({
        licensed: true,
        expired: false,
        awaitingActivation: false,
        notOnSeatList: false,
        deviceLimitFull: false,
        data: CAPSTONE_LICENSE,
      });
      flushReadyWaiters(access);
      logLicenseAccess(access);
      return access;
    }

    const { currentUser: authUser, token: authTokenValue, authLoading: authBusy } = authRef.current;
    if (areLicenseSessionClaimsPaused()) {
      const s = stateRef.current;
      return snapshotAccess({
        licensed: Boolean(s.license),
        expired: s.isExpired,
        awaitingActivation: s.awaitingActivation,
        notOnSeatList: s.notOnSeatList,
        deviceLimitFull: s.deviceLimitFull,
        data: s.licenseProfile,
      });
    }

    if (authBusy && !authToken) {
      return snapshotAccess({
        licensed: false,
        expired: false,
        awaitingActivation: false,
        notOnSeatList: false,
        deviceLimitFull: false,
        data: null,
      });
    }

    if (silent && inFlightRef.current) {
      const s = stateRef.current;
      return snapshotAccess({
        licensed: Boolean(s.license),
        expired: s.isExpired,
        awaitingActivation: s.awaitingActivation,
        notOnSeatList: s.notOnSeatList,
        deviceLimitFull: s.deviceLimitFull,
        data: s.licenseProfile,
      });
    }

    const seq = ++requestSeqRef.current;
    inFlightRef.current = true;
    if (!silent) {
      setLoading(true);
      setError('');
    }

    if (authToken) resumeLicenseSessionClaims();
    const dropAuthedClaim = !authToken && shouldDropAuthedLicenseClaim();
    const effectiveToken = dropAuthedClaim ? undefined : (authToken || authTokenValue);
    const claimUser = dropAuthedClaim ? null : authUser;
    const stillCurrent = () => seq === requestSeqRef.current;

    try {
      let result;
      if (effectiveToken && (live || claimUser || authToken)) {
        try {
          result = live
            ? await refreshLicenseStatus({ token: effectiveToken, live: true })
            : await fetchLicenseStatus({ token: effectiveToken });
        } catch (err) {
          if (err?.name === 'AbortError') throw err;
          result = await fetchLicenseStatus({ token: undefined });
          if (!result.data && err.message) {
            throw err;
          }
        }
      } else {
        result = await fetchLicenseStatus({ token: undefined });
      }

      if (!stillCurrent()) {
        const s = stateRef.current;
        return snapshotAccess({
          licensed: Boolean(s.license),
          expired: s.isExpired,
          awaitingActivation: s.awaitingActivation,
          notOnSeatList: s.notOnSeatList,
          deviceLimitFull: s.deviceLimitFull,
          data: s.licenseProfile,
        });
      }

      setLastCheckedAt(result.checkedAt || new Date().toISOString());

      let access;
      if (result.expired && result.data && !result.awaitingActivation) {
        applyExpiredLicense(result.data);
        access = snapshotAccess({
          licensed: false,
          expired: true,
          awaitingActivation: false,
          notOnSeatList: false,
          deviceLimitFull: false,
          data: result.data,
        });
      } else if (!result.data) {
        setLicense(null);
        setLicenseProfile(null);
        setIsExpired(false);
        setAwaitingActivation(false);
        setNotOnSeatList(false);
        setDeviceLimitFull(false);
        setError('');
        access = snapshotAccess({
          licensed: false,
          expired: false,
          awaitingActivation: false,
          notOnSeatList: false,
          deviceLimitFull: false,
          data: null,
        });
      } else {
        const licensed = applyLicense(result.data, {
          licensedFlag: result.licensed,
          awaitingFlag: result.awaitingActivation,
          notOnSeatFlag: result.notOnSeatList,
          deviceLimitFullFlag: result.deviceLimitFull,
        });
        access = snapshotAccess({
          licensed,
          expired: false,
          awaitingActivation: Boolean(result.awaitingActivation) && !licensed,
          notOnSeatList: Boolean(result.notOnSeatList) && !licensed,
          deviceLimitFull: Boolean(result.deviceLimitFull) && !licensed,
          data: result.data,
        });
      }

      setStatusReady(true);
      setLoading(false);
      flushReadyWaiters(access);
      logLicenseAccess(access);
      return access;
    } catch (err) {
      if (!stillCurrent()) {
        const s = stateRef.current;
        return snapshotAccess({
          licensed: Boolean(s.license),
          expired: s.isExpired,
          awaitingActivation: s.awaitingActivation,
          notOnSeatList: s.notOnSeatList,
          deviceLimitFull: s.deviceLimitFull,
          data: s.licenseProfile,
        });
      }
      if (err?.name === 'AbortError') {
        const s = stateRef.current;
        return snapshotAccess({
          licensed: Boolean(s.license),
          expired: s.isExpired,
          awaitingActivation: s.awaitingActivation,
          notOnSeatList: s.notOnSeatList,
          deviceLimitFull: s.deviceLimitFull,
          data: s.licenseProfile,
        });
      }
      if (err.data && isLicenseExpired(err.data) && !isAwaitingLicenseActivation(err.data)) {
        applyExpiredLicense(err.data);
        const access = snapshotAccess({
          licensed: false,
          expired: true,
          awaitingActivation: false,
          notOnSeatList: false,
          deviceLimitFull: false,
          data: err.data,
        });
        setStatusReady(true);
        setLoading(false);
        flushReadyWaiters(access);
        logLicenseAccess(access);
        return access;
      }
      setLicense(null);
      setLicenseProfile(null);
      setIsExpired(false);
      setAwaitingActivation(false);
      setNotOnSeatList(false);
      setDeviceLimitFull(false);
      setError(err.message || 'License verification failed');
      setLastCheckedAt(new Date().toISOString());
      const access = snapshotAccess({
        licensed: false,
        expired: false,
        awaitingActivation: false,
        notOnSeatList: false,
        deviceLimitFull: false,
        data: null,
      });
      setStatusReady(true);
      setLoading(false);
      flushReadyWaiters(access);
      logLicenseAccess(access);
      return access;
    } finally {
      if (stillCurrent()) {
        inFlightRef.current = false;
        if (!silent) setLoading(false);
      }
    }
  }, [applyLicense, applyExpiredLicense, flushReadyWaiters, logLicenseAccess, skipLicense]);

  // Reload when the signed-in identity changes. Token refreshes stay silent.
  useEffect(() => {
    if (skipLicense) {
      setStatusReady(true);
      setLoading(false);
      return undefined;
    }

    if (authLoading) {
      return undefined;
    }

    const key = currentUser?.uid || 'anon';
    const identityChanged = authKeyRef.current !== key;
    if (identityChanged) {
      authKeyRef.current = key;
      setStatusReady(false);
      setLoading(true);
    }

    let cancelled = false;
    (async () => {
      // First resolve and identity changes must clear the loading gate (landing page).
      await refreshLicense({ silent: !identityChanged });
      if (cancelled) return;
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, currentUser?.uid, refreshLicense, skipLicense]);

  const silentRefresh = useCallback(() => {
    if (skipLicense) return;
    if (authRef.current.authLoading) return;
    refreshLicense({ silent: true, live: false });
  }, [refreshLicense, skipLicense]);

  useRealtimeReload(silentRefresh, {
    intervalMs: LICENSE_POLL_MS,
    enabled: !skipLicense && !authLoading,
  });

  /**
   * Force a license status resolve for a known token (e.g. right after login)
   * and wait until state is applied before navigating.
   */
  const resolveLicenseAccess = useCallback(async ({ authToken, live = false } = {}) => {
    if (skipLicense) {
      return snapshotAccess({
        licensed: true,
        expired: false,
        awaitingActivation: false,
        notOnSeatList: false,
        deviceLimitFull: false,
        data: CAPSTONE_LICENSE,
      });
    }

    setStatusReady(false);
    setLoading(true);
    return refreshLicense({
      silent: false,
      live,
      authToken: authToken || token,
    });
  }, [refreshLicense, token, skipLicense]);

  /** Wait until the current auth identity has a settled license status. */
  const waitForLicenseReady = useCallback(() => {
    if (skipLicense || statusReady) {
      return Promise.resolve(snapshotAccess({
        licensed: Boolean(license) || skipLicense,
        expired: isExpired,
        awaitingActivation,
        notOnSeatList,
        deviceLimitFull,
        data: licenseProfile,
      }));
    }

    return new Promise((resolve) => {
      readyWaitersRef.current.push(resolve);
    });
  }, [
    statusReady,
    license,
    isExpired,
    awaitingActivation,
    notOnSeatList,
    deviceLimitFull,
    licenseProfile,
    skipLicense,
  ]);

  const checkLicenseWithEmail = useCallback(async () => {
    if (skipLicense) {
      setLicense(CAPSTONE_LICENSE);
      setLicenseProfile(CAPSTONE_LICENSE);
      setIsExpired(false);
      setAwaitingActivation(false);
      setNotOnSeatList(false);
      setDeviceLimitFull(false);
      setError('');
      setStatusReady(true);
      return CAPSTONE_LICENSE;
    }

    if (!token) {
      throw new Error('Sign in with an authorized DrewStack email.');
    }

    setStatusReady(false);
    setLoading(true);
    setError('');
    try {
      const result = await refreshLicenseStatus({ token, live: true });
      setLastCheckedAt(result.checkedAt || new Date().toISOString());

      if (result.expired && result.data && !result.awaitingActivation) {
        applyExpiredLicense(result.data);
        setStatusReady(true);
        return result.data;
      }

      const licensed = applyLicense(result.data, {
        licensedFlag: result.licensed,
        awaitingFlag: result.awaitingActivation,
        notOnSeatFlag: result.notOnSeatList,
        deviceLimitFullFlag: result.deviceLimitFull,
      });
      setStatusReady(true);

      if (!licensed && !result.data) {
        throw new Error(
          'No active DrewStack subscription found for this shop. '
          + 'Confirm the Platform URL webhook is set and the subscription is active.',
        );
      }

      if (!licensed && (result.notOnSeatList || result.data?.notOnSeatList)) {
        throw new Error(
          'Your email is not authorized for this subscription. '
          + 'Ask the owner to add you in DrewStack → My Subscriptions.',
        );
      }

      if (!licensed && (result.deviceLimitFull || result.data?.deviceLimitFull)) {
        throw new Error(
          'Device limit is full for this email. '
          + 'All activated device login slots are in use.',
        );
      }

      if (!licensed) {
        throw new Error(
          result.warning
          || 'No license access for this account.',
        );
      }
      return result.data;
    } catch (err) {
      if (err.data && isLicenseExpired(err.data) && !isAwaitingLicenseActivation(err.data)) {
        applyExpiredLicense(err.data);
        setStatusReady(true);
        return err.data;
      }
      setLicense(null);
      if (err.data) {
        setLicenseProfile(err.data);
        setAwaitingActivation(isAwaitingLicenseActivation(err.data));
        setNotOnSeatList(Boolean(err.data?.notOnSeatList));
        setDeviceLimitFull(Boolean(err.data?.deviceLimitFull));
      } else if (!licenseProfile) {
        setLicenseProfile(null);
        setAwaitingActivation(false);
        setNotOnSeatList(false);
        setDeviceLimitFull(false);
      }
      setIsExpired(false);
      setError(err.message || 'License check failed');
      setStatusReady(true);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [applyLicense, applyExpiredLicense, token, licenseProfile, skipLicense]);

  const clearLicense = useCallback(async () => {
    if (!skipLicense && token) {
      await releaseLicenseSession({ token });
    }
    if (skipLicense) {
      setLicense(CAPSTONE_LICENSE);
      setLicenseProfile(CAPSTONE_LICENSE);
      setIsExpired(false);
      setAwaitingActivation(false);
      setNotOnSeatList(false);
      setDeviceLimitFull(false);
      setError('');
      setStatusReady(true);
      return;
    }
    setLicense(null);
    setLicenseProfile(null);
    setIsExpired(false);
    setAwaitingActivation(false);
    setNotOnSeatList(false);
    setDeviceLimitFull(false);
    setError('');
  }, [token, skipLicense]);

  const value = useMemo(
    () => ({
      license: skipLicense ? CAPSTONE_LICENSE : license,
      licenseProfile: skipLicense ? CAPSTONE_LICENSE : licenseProfile,
      isExpired: skipLicense ? false : isExpired,
      awaitingActivation: skipLicense ? false : awaitingActivation,
      notOnSeatList: skipLicense ? false : notOnSeatList,
      deviceLimitFull: skipLicense ? false : deviceLimitFull,
      loading: skipLicense ? false : (authLoading || loading || !statusReady),
      statusReady: skipLicense ? true : statusReady,
      error: skipLicense ? '' : error,
      lastCheckedAt: skipLicense ? null : lastCheckedAt,
      isLicensed: skipLicense ? true : Boolean(license),
      refreshLicense,
      resolveLicenseAccess,
      waitForLicenseReady,
      checkLicenseWithEmail,
      /** @deprecated No license codes — alias for checkLicenseWithEmail */
      registerLicenseCode: checkLicenseWithEmail,
      clearLicense,
    }),
    [
      license,
      licenseProfile,
      isExpired,
      awaitingActivation,
      notOnSeatList,
      deviceLimitFull,
      loading,
      statusReady,
      authLoading,
      error,
      lastCheckedAt,
      skipLicense,
      refreshLicense,
      resolveLicenseAccess,
      waitForLicenseReady,
      checkLicenseWithEmail,
      clearLicense,
    ],
  );

  return (
    <LicenseContext.Provider value={value}>
      {children}
    </LicenseContext.Provider>
  );
}

LicenseProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
