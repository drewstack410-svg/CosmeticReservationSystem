import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  browserLocalPersistence,
  getIdToken,
  onAuthStateChanged,
  onIdTokenChanged,
  setPersistence,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { registerSessionHandlers } from '../services/sessionBridge';
import {
  clearSessionStorage,
  decodeTokenExpiry,
  dispatchSessionExpired,
  persistSessionToken,
  touchSessionActivity,
} from '../utils/sessionStorage';
import { releaseLicenseSession } from '../api/license';
import {
  holdLicenseClaimsUntilNextLogin,
  pauseLicenseSessionClaims,
  resumeLicenseSessionClaims,
} from '../utils/licenseSession';
import PropTypes from 'prop-types';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const signingOutRef = useRef(false);

  const applyToken = useCallback((idToken) => {
    const expiresAt = decodeTokenExpiry(idToken);
    setToken(idToken);
    setSessionExpiresAt(expiresAt);
    if (idToken) {
      persistSessionToken(idToken, expiresAt);
    }
    return idToken;
  }, []);

  const getUserToken = useCallback(async (user, forceRefresh = false) => {
    if (!user) return null;
    try {
      const idToken = await getIdToken(user, forceRefresh);
      return applyToken(idToken);
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }, [applyToken]);

  const refreshToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    try {
      return await getUserToken(auth.currentUser, true);
    } catch (error) {
      console.error('Error refreshing token:', error);
      return null;
    }
  }, [getUserToken]);

  const signOut = useCallback(async () => {
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    pauseLicenseSessionClaims();
    let signedOut = false;
    try {
      let idToken = token;
      if (!idToken && auth.currentUser) {
        try {
          idToken = await auth.currentUser.getIdToken();
        } catch {
          idToken = null;
        }
      }
      if (idToken) {
        await releaseLicenseSession({ token: idToken });
      }
      // Keep the browser session id. Clearing it made the next sign-in look like a
      // second device while the previous slot was still counted.
      await firebaseSignOut(auth);
      signedOut = true;
      setToken(null);
      setSessionExpiresAt(null);
      clearSessionStorage();
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    } finally {
      signingOutRef.current = false;
      if (signedOut) holdLicenseClaimsUntilNextLogin();
      else resumeLicenseSessionClaims();
    }
  }, [token]);

  const handleSessionExpired = useCallback(async () => {
    try {
      if (auth.currentUser) {
        await signOut();
      }
    } finally {
      dispatchSessionExpired();
    }
  }, [signOut]);

  useEffect(() => {
    setPersistence(auth, browserLocalPersistence).catch((error) => {
      console.warn('Failed to set auth persistence:', error);
    });
  }, []);

  useEffect(() => {
    registerSessionHandlers({
      getAccessToken: async () => {
        if (auth.currentUser) {
          return getUserToken(auth.currentUser);
        }
        return token;
      },
      refreshAccessToken: refreshToken,
      onSessionExpired: handleSessionExpired,
    });
  }, [getUserToken, handleSessionExpired, refreshToken, token]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) resumeLicenseSessionClaims();
      setCurrentUser(user);

      if (user) {
        await getUserToken(user);
        touchSessionActivity();
      } else {
        setToken(null);
        setSessionExpiresAt(null);
        clearSessionStorage();
      }

      setLoading(false);
    });

    return unsubscribe;
  }, [getUserToken]);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      if (user) {
        await getUserToken(user);
      }
    });

    return unsubscribe;
  }, [getUserToken]);

  useEffect(() => {
    if (!currentUser) return undefined;

    const interval = setInterval(() => {
      refreshToken();
    }, 50 * 60 * 1000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshToken();
        touchSessionActivity();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [currentUser, refreshToken]);

  const value = {
    currentUser,
    token,
    sessionExpiresAt,
    loading,
    signOut,
    refreshToken,
    getUserToken,
    touchSessionActivity,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
