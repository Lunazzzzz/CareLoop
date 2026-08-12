import { useCallback, useEffect, useMemo, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Bell, BellRing, Heart, X } from 'lucide-react';
import { User } from '../types';
import { listenForForegroundNotifications, registerCareLoopNotifications } from '../services/notifications';

interface AIFriendlyCheckInsProps {
  user: User;
}

const CHECK_IN_SLOTS = [
  {
    id: 'morning',
    hour: 9,
    minute: 30,
    messages: [
      'Good morning! I hope your day is starting gently. Would you like to tell the family how you slept or what would make today easier?',
      'Hi there. A tiny morning check-in from CareLoop: have you had water, breakfast, or a moment in the sun yet?',
      'Good morning. No rush, but your family would love to know how you are feeling today when you have energy.',
    ],
  },
  {
    id: 'evening',
    hour: 18,
    minute: 30,
    messages: [
      'Good evening! Before the day gets quiet, would you like to share one thing that felt good and one thing you might need tomorrow?',
      'Hi again. I hope today was kind to you. A short note to the family can help everyone feel close, even from far away.',
      'Evening check-in: are you comfortable, a little bored, or ready for rest? Your family will be glad to hear from you.',
    ],
  },
];

const notificationKey = (userId: string, slotId: string) => {
  const today = new Date().toISOString().slice(0, 10);
  return `careloop_checkin_${userId}_${today}_${slotId}`;
};

const messageForSlot = (slot: (typeof CHECK_IN_SLOTS)[number]) => {
  const dayIndex = new Date().getDate() % slot.messages.length;
  return slot.messages[dayIndex];
};

export default function AIFriendlyCheckIns({ user }: AIFriendlyCheckInsProps) {
  const [permission, setPermission] = useState<NotificationPermission>(
    'Notification' in window ? Notification.permission : 'denied',
  );
  const [activeMessage, setActiveMessage] = useState('');
  const [dismissedPermissionPrompt, setDismissedPermissionPrompt] = useState(
    localStorage.getItem(`careloop_notifications_dismissed_${user.id}`) === 'true',
  );
  const [notificationStatus, setNotificationStatus] = useState('');

  const isElder = user.role === 'elder';
  const canAskForNotifications = useMemo(() => {
    return (Capacitor.isNativePlatform() || 'Notification' in window)
      && permission !== 'granted'
      && permission !== 'denied'
      && !dismissedPermissionPrompt;
  }, [dismissedPermissionPrompt, permission]);

  const showFriendlyCheckIn = useCallback(async (message: string) => {
    setActiveMessage(message);

    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    const registration = await navigator.serviceWorker?.ready.catch(() => null);
    if (registration?.showNotification) {
      await registration.showNotification('CareLoop Companion check-in', {
        body: message,
        icon: '/careloop-logo.svg',
        badge: '/careloop-logo.svg',
        tag: `careloop-${user.id}-friendly-checkin`,
        data: { url: '/app' },
      });
      return;
    }

    new Notification('CareLoop Companion check-in', {
      body: message,
      icon: '/careloop-logo.svg',
    });
  }, [user.id]);

  const runCheckInSchedule = useCallback(() => {
    if (!isElder) return;

    const now = new Date();
    CHECK_IN_SLOTS.forEach((slot) => {
      const slotTime = new Date();
      slotTime.setHours(slot.hour, slot.minute, 0, 0);

      if (now < slotTime) return;

      const key = notificationKey(user.id, slot.id);
      if (localStorage.getItem(key)) return;

      localStorage.setItem(key, 'sent');
      showFriendlyCheckIn(messageForSlot(slot));
    });
  }, [isElder, showFriendlyCheckIn, user.id]);

  useEffect(() => {
    runCheckInSchedule();
    const interval = window.setInterval(runCheckInSchedule, 60 * 1000);
    return () => window.clearInterval(interval);
  }, [runCheckInSchedule]);

  useEffect(() => {
    let unsubscribe = () => {};

    listenForForegroundNotifications((payload) => {
      setActiveMessage(payload.body);
    }).then((stopListening) => {
      unsubscribe = stopListening;
    });

    return () => unsubscribe();
  }, []);

  const handleEnableNotifications = async () => {
    try {
      await registerCareLoopNotifications(user);
      setPermission('Notification' in window ? Notification.permission : 'granted');
      const message = isElder
        ? 'CareLoop Companion notifications are on. I will check in gently twice a day, and your family can receive task and calendar updates.'
        : 'CareLoop notifications are on. You will receive assigned task, calendar, and AI family updates on this device.';
      setNotificationStatus(message);
      showFriendlyCheckIn(message);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'CareLoop could not enable notifications on this device.';
      setNotificationStatus(message);
    }
  };

  const handleDismissPermissionPrompt = () => {
    localStorage.setItem(`careloop_notifications_dismissed_${user.id}`, 'true');
    setDismissedPermissionPrompt(true);
  };

  return (
    <>
      {canAskForNotifications && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Bell className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
              <div>
                <p className="text-sm font-black text-teal-950">Enable CareLoop notifications</p>
                <p className="mt-1 text-xs font-medium leading-5 text-teal-800">
                  {isElder
                    ? 'CareLoop can send friendly morning and evening check-ins, plus replies from your family.'
                    : 'CareLoop can alert you when tasks are assigned, appointments are coming up, and AI updates need attention.'}
                </p>
                {notificationStatus && <p className="mt-2 text-xs font-bold text-teal-900">{notificationStatus}</p>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-teal-700 px-3 text-xs font-black text-white transition hover:bg-teal-800"
              >
                <BellRing className="h-4 w-4" />
                Enable
              </button>
              <button
                type="button"
                onClick={handleDismissPermissionPrompt}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-teal-200 bg-white text-teal-800 transition hover:bg-teal-100"
                aria-label="Dismiss notification prompt"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {activeMessage && (
        <div className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-xl rounded-xl border border-purple-100 bg-white p-4 shadow-2xl shadow-slate-900/15 md:bottom-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
              <Heart className="h-5 w-5 fill-purple-700" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-slate-950">CareLoop Companion</p>
              <p className="mt-1 text-sm font-medium leading-6 text-slate-700">{activeMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveMessage('')}
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close CareLoop check-in"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
