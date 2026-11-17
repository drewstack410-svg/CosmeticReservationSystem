import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  getSessionIdleMs,
  readLastActivity,
  SESSION_EVENTS,
  touchSessionActivity,
} from '../utils/sessionStorage';

const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];

function SessionManager() {
  const { currentUser, signOut, touchSessionActivity: touchAuthActivity } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const signingOutRef = useRef(false);

  useEffect(() => {
    if (!currentUser) return undefined;

    touchSessionActivity();

    const onActivity = () => {
      touchSessionActivity();
      touchAuthActivity?.();
    };

    ACTIVITY_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, onActivity, { passive: true });
    });

    const idleMs = getSessionIdleMs();
    const interval = setInterval(async () => {
      if (signingOutRef.current) return;
      const idleFor = Date.now() - readLastActivity();
      if (idleFor >= idleMs) {
        signingOutRef.current = true;
        try {
          await signOut();
          navigate('/login', {
            replace: true,
            state: { reason: 'idle_timeout', from: location },
          });
        } finally {
          signingOutRef.current = false;
        }
      }
    }, 60 * 1000);

    return () => {
      ACTIVITY_EVENTS.forEach((eventName) => {
        window.removeEventListener(eventName, onActivity);
      });
      clearInterval(interval);
    };
  }, [currentUser, location, navigate, signOut, touchAuthActivity]);

  useEffect(() => {
    const handleExpired = () => {
      navigate('/login', {
        replace: true,
        state: { reason: 'session_expired', from: location },
      });
    };

    window.addEventListener(SESSION_EVENTS.EXPIRED, handleExpired);
    return () => window.removeEventListener(SESSION_EVENTS.EXPIRED, handleExpired);
  }, [location, navigate]);

  return null;
}

export default SessionManager;
