import { useEffect, useMemo, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Bell, BellOff, BellRing, Info } from 'lucide-react';
import { User } from '../types';
import {
  getCareLoopNotificationPermission,
  hasCareLoopNotificationToken,
  isCareLoopWebPushConfigured,
  registerCareLoopNotifications,
  unregisterCareLoopNotifications,
} from '../services/notifications';

interface NotificationSettingsProps {
  user: User;
}

export default function NotificationSettings({ user }: NotificationSettingsProps) {
  const [permission, setPermission] = useState<NotificationPermission>(getCareLoopNotificationPermission());
  const [registered, setRegistered] = useState(hasCareLoopNotificationToken(user.id));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const isNative = Capacitor.isNativePlatform();
  const webPushConfigured = isCareLoopWebPushConfigured();
  const canEnable = isNative || webPushConfigured;

  useEffect(() => {
    setPermission(getCareLoopNotificationPermission());
    setRegistered(hasCareLoopNotificationToken(user.id));
  }, [user.id]);

  const statusText = useMemo(() => {
    if (registered) return 'On for this device';
    if (!isNative && !webPushConfigured) return 'Web push setup is missing';
    if (permission === 'denied') return 'Blocked in browser settings';
    return 'Off for this device';
  }, [isNative, permission, registered, webPushConfigured]);

  const detailText = isNative
    ? 'Android and iOS notifications use the native app token for this installed device.'
    : 'Browser notifications use Firebase Cloud Messaging and require the VAPID key in the web app environment.';

  const handleEnable = async () => {
    setBusy(true);
    setMessage('');
    try {
      await registerCareLoopNotifications(user);
      setPermission(getCareLoopNotificationPermission());
      setRegistered(true);
      setMessage('CareLoop notifications are on for this device.');
    } catch (error) {
      setPermission(getCareLoopNotificationPermission());
      setMessage(error instanceof Error ? error.message : 'CareLoop could not enable notifications.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    setBusy(true);
    setMessage('');
    try {
      const removed = await unregisterCareLoopNotifications(user.id);
      setRegistered(false);
      setMessage(removed
        ? 'CareLoop removed this device from family notifications.'
        : 'No notification token was saved for this device.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'CareLoop could not remove this device.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className={`rounded-xl p-2 ${registered ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-600'}`}>
            {registered ? <BellRing className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
          </div>
          <div>
            <h3 className="font-display text-base font-black text-slate-950">Device notifications</h3>
            <p className="mt-1 text-xs font-semibold text-slate-500">{detailText}</p>
            <p className="mt-2 text-[10px] font-black uppercase tracking-wide text-slate-400">
              Status: {statusText}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {!registered ? (
            <button
              type="button"
              onClick={handleEnable}
              disabled={busy || !canEnable || permission === 'denied'}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-xs font-black text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <BellRing className="h-4 w-4" />
              {busy ? 'Enabling...' : 'Enable'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDisable}
              disabled={busy}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-black text-slate-950 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <BellOff className="h-4 w-4" />
              {busy ? 'Removing...' : 'Remove device'}
            </button>
          )}
        </div>
      </div>

      {!isNative && !webPushConfigured && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Browser notifications are not configured for this deployment yet.
        </div>
      )}

      {permission === 'denied' && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Notifications are blocked in this browser. Open site settings for CareLoop and allow notifications.
        </div>
      )}

      {message && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
          {message}
        </div>
      )}
    </div>
  );
}
