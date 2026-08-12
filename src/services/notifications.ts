import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getToken, onMessage } from 'firebase/messaging';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { db, getCareLoopMessaging } from '../firebase';
import { User } from '../types';
import { sha256Base64Url } from './encryption';

const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY || '';
const tokenStorageKey = (userId: string) => `careloop_notification_token_${userId}`;

export const isCareLoopWebPushConfigured = () => Boolean(vapidKey);

export const getCareLoopNotificationPermission = () => {
  if (Capacitor.isNativePlatform()) return 'default' as NotificationPermission;
  if (!('Notification' in window)) return 'denied' as NotificationPermission;
  return Notification.permission;
};

export async function requestCareLoopNotificationPermissionOnly() {
  if (Capacitor.isNativePlatform()) {
    const permission = await PushNotifications.requestPermissions();
    return permission.receive === 'granted' ? 'granted' : 'denied';
  }

  if (!('Notification' in window)) return 'denied';
  return Notification.requestPermission();
}

const getDeviceLabel = () => {
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform
    || navigator.platform
    || 'Unknown device';
  const standalone = window.matchMedia('(display-mode: standalone)').matches ? 'installed app' : 'browser';
  return `${platform} ${standalone}`;
};

const saveNotificationToken = async (user: User, token: string, platform: 'native' | 'web') => {
  const tokenId = await sha256Base64Url(token);
  await setDoc(doc(db, 'users', user.id, 'notificationTokens', tokenId), {
    token,
    platform,
    userId: user.id,
    familyId: user.familyId || null,
    role: user.role,
    deviceLabel: getDeviceLabel(),
    createdAt: serverTimestamp(),
    lastSeenAt: serverTimestamp(),
  }, { merge: true });
};

const getNativePushToken = async () => {
  const permission = await PushNotifications.requestPermissions();
  if (permission.receive !== 'granted') {
    throw new Error('Notifications were not enabled for CareLoop.');
  }

  return new Promise<string>((resolve, reject) => {
    let settled = false;
    const timeout = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('CareLoop could not create a notification token for this device.'));
    }, 15000);

    Promise.all([
      PushNotifications.addListener('registration', (token) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        resolve(token.value);
      }),
      PushNotifications.addListener('registrationError', (error) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        reject(new Error(error.error || 'CareLoop could not register this device for notifications.'));
      }),
    ]).then(() => PushNotifications.register());
  });
};

export async function registerCareLoopNotifications(user: User) {
  if (Capacitor.isNativePlatform()) {
    const token = await getNativePushToken();
    await saveNotificationToken(user, token, 'native');
    localStorage.setItem(tokenStorageKey(user.id), token);
    return token;
  }

  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    throw new Error('This device does not support CareLoop push notifications.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Notifications were not enabled for CareLoop.');
  }

  if (!vapidKey) {
    throw new Error('Firebase Web Push is not configured yet. Add VITE_FIREBASE_VAPID_KEY.');
  }

  const messaging = await getCareLoopMessaging();
  if (!messaging) {
    throw new Error('CareLoop push notifications are not supported in this browser.');
  }

  const registration = await navigator.serviceWorker.ready;
  const token = await getToken(messaging, {
    vapidKey,
    serviceWorkerRegistration: registration,
  });

  if (!token) {
    throw new Error('CareLoop could not create a notification token for this device.');
  }

  await saveNotificationToken(user, token, 'web');
  localStorage.setItem(tokenStorageKey(user.id), token);

  return token;
}

export async function removeCareLoopNotificationToken(userId: string, token: string) {
  await deleteDoc(doc(db, 'users', userId, 'notificationTokens', await sha256Base64Url(token)));
  localStorage.removeItem(tokenStorageKey(userId));
}

export async function unregisterCareLoopNotifications(userId: string) {
  const token = localStorage.getItem(tokenStorageKey(userId));
  if (!token) return false;
  await removeCareLoopNotificationToken(userId, token);
  return true;
}

export function hasCareLoopNotificationToken(userId: string) {
  return Boolean(localStorage.getItem(tokenStorageKey(userId)));
}

export async function listenForForegroundNotifications(onNotification: (payload: { title: string; body: string; url?: string }) => void) {
  if (Capacitor.isNativePlatform()) {
    const received = await PushNotifications.addListener('pushNotificationReceived', (notification) => {
      onNotification({
        title: notification.title || 'CareLoop',
        body: notification.body || 'You have a new CareLoop update.',
        url: notification.data?.url,
      });
    });

    const action = await PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
      const url = notification.notification.data?.url;
      if (url) window.location.href = url;
    });

    return () => {
      received.remove();
      action.remove();
    };
  }

  const messaging = await getCareLoopMessaging();
  if (!messaging) return () => {};

  return onMessage(messaging, (payload) => {
    onNotification({
      title: payload.notification?.title || payload.data?.title || 'CareLoop',
      body: payload.notification?.body || payload.data?.body || 'You have a new CareLoop update.',
      url: payload.data?.url,
    });
  });
}
