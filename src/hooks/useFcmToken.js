'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { app, getMessaging, getToken, onMessage } from '../lib/firebase';
import api from '../lib/axios';

const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
const DISMISS_KEY = 'fcm_banner_dismissed_until';
const DISMISS_DAYS = 7;

const FIREBASE_CONFIG = {
  apiKey:            process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain:        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId:         process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function useFcmToken() {
  const swRegRef   = useRef(null);
  const initedRef  = useRef(false);

  // Start hidden — avoids SSR/hydration mismatch.
  // Only set to true inside useEffect (client only) when permission is 'default' and not snoozed.
  const [showBanner,  setShowBanner]  = useState(false);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    // Only run once per mount
    if (initedRef.current) return;
    initedRef.current = true;

    // Browser doesn't support Notifications / SW
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      !('serviceWorker' in navigator)
    ) return;

    const perm = Notification.permission;

    if (perm === 'granted') {
      // Already allowed — register SW + token silently, no banner
      setupSw(true);
      return;
    }

    if (perm === 'denied') {
      // User blocked — nothing to do
      return;
    }

    // perm === 'default' — check if user snoozed the banner
    const snoozedUntil = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (snoozedUntil > Date.now()) return;

    // Show the banner and register SW in background (no token yet)
    setShowBanner(true);
    setupSw(false);
  }, []);

  // ── SW setup ─────────────────────────────────────────────────────────────
  async function setupSw(registerToken) {
    try {
      navigator.serviceWorker.register('/firebase-messaging-sw.js');
      const reg = await navigator.serviceWorker.ready;
      reg.active.postMessage({ type: 'FIREBASE_CONFIG', config: FIREBASE_CONFIG });
      swRegRef.current = reg;

      if (registerToken) {
        await saveFcmToken(reg);
      }

      // Foreground message handler
      const messaging = getMessaging(app);
      onMessage(messaging, (payload) => {
        const { title, body } = payload.notification || {};
        if (Notification.permission === 'granted') {
          new Notification(title || 'Strudcom', { body: body || '', icon: '/SCPL LOGO.png' });
        }
      });
    } catch (err) {
      console.warn('[FCM] SW setup failed:', err.message);
    }
  }

  // ── Called when user clicks "Enable" ─────────────────────────────────────
  const requestPermission = useCallback(async () => {
    setRegistering(true);
    try {
      const result = await Notification.requestPermission();
      if (result === 'granted') {
        const reg = swRegRef.current || await navigator.serviceWorker.ready;
        await saveFcmToken(reg);
      }
      // Hide banner regardless of the outcome
      setShowBanner(false);
      localStorage.removeItem(DISMISS_KEY);
    } catch (err) {
      console.warn('[FCM] requestPermission failed:', err.message);
    } finally {
      setRegistering(false);
    }
  }, []);

  // ── Called when user clicks "×" ───────────────────────────────────────────
  const dismissBanner = useCallback(() => {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 86400000));
    setShowBanner(false);
  }, []);

  return { showBanner, registering, requestPermission, dismissBanner };
}

// ── Save FCM token to server ──────────────────────────────────────────────────
async function saveFcmToken(swReg) {
  try {
    const messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: swReg,
    });
    if (token) {
      await api.post('/notifications/register-fcm-token', { token });
    }
  } catch (err) {
    console.warn('[FCM] saveFcmToken failed:', err.message);
  }
}
