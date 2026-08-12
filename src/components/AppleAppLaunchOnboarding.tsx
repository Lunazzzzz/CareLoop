import { useState } from 'react';
import { Bell, CheckCircle, ChevronRight, HeartHandshake, LockKeyhole, Sparkles, UsersRound } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { requestCareLoopNotificationPermissionOnly } from '../services/notifications';

interface AppleAppLaunchOnboardingProps {
  onComplete: () => void;
}

export const appleOnboardingStorageKey = 'careloop_apple_launch_onboarding_complete_v1';

export default function AppleAppLaunchOnboarding({ onComplete }: AppleAppLaunchOnboardingProps) {
  const [notificationsStatus, setNotificationsStatus] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedAi, setAcceptedAi] = useState(false);

  const canContinue = acceptedTerms && acceptedPrivacy && acceptedAi;

  const handleEnableNotifications = async () => {
    try {
      const permission = await requestCareLoopNotificationPermissionOnly();
      setNotificationsStatus(permission === 'granted'
        ? 'Notifications are allowed. After you log in, CareLoop will finish registering this device.'
        : 'Notifications were not allowed. You can enable them later in iOS Settings or CareLoop settings.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not request notifications.';
      setNotificationsStatus(message);
    }
  };

  const handleContinue = () => {
    localStorage.setItem(appleOnboardingStorageKey, 'true');
    onComplete();
  };

  return (
    <div className="careloop-safe-screen bg-[#f8faf7] px-4 py-6 text-slate-950">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-3xl flex-col justify-center">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/10 sm:p-8">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-14 w-14" showWordmark={false} />
            <div>
              <p className="text-sm font-black uppercase text-teal-700">Welcome to CareLoop</p>
              <h1 className="font-display text-3xl font-black tracking-normal text-slate-950">Set up your iPhone app</h1>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              { icon: HeartHandshake, title: 'Family care coordination', copy: 'Tasks, appointments, medication reminders, and care updates in one circle.' },
              { icon: Sparkles, title: 'CareLoop AI', copy: 'Check-ins, notes, documents, and chat can become organized summaries and tasks.' },
              { icon: UsersRound, title: 'Profile setup', copy: 'Choose elder, family caregiver, professional caregiver, or observer.' },
              { icon: LockKeyhole, title: 'Privacy controls', copy: 'Family-only access, account deletion, privacy policy, and notification controls.' },
            ].map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <Icon className="h-5 w-5 text-purple-700" />
                  <h2 className="mt-3 text-sm font-black text-slate-950">{feature.title}</h2>
                  <p className="mt-1 text-xs font-semibold leading-5 text-slate-600">{feature.copy}</p>
                </article>
              );
            })}
          </div>

          <div className="mt-6 rounded-xl border border-purple-100 bg-purple-50 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Bell className="mt-0.5 h-5 w-5 shrink-0 text-purple-700" />
                <div>
                  <h2 className="text-sm font-black text-purple-950">Notifications</h2>
                  <p className="mt-1 text-xs font-semibold leading-5 text-purple-900/80">
                    CareLoop uses notifications for check-ins, assigned tasks, upcoming events, AI replies, and medication reminders. Notifications should not contain sensitive medical details.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-purple-700 px-4 text-xs font-black text-white hover:bg-purple-800"
              >
                Allow notifications
              </button>
            </div>
            {notificationsStatus && <p className="mt-3 text-xs font-bold text-purple-900">{notificationsStatus}</p>}
          </div>

          <div className="mt-6 space-y-3">
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm font-bold text-slate-800">
              <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} className="mt-1" />
              <span>I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-teal-800 underline">Terms of Service</a>.</span>
            </label>
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm font-bold text-slate-800">
              <input type="checkbox" checked={acceptedPrivacy} onChange={(event) => setAcceptedPrivacy(event.target.checked)} className="mt-1" />
              <span>I agree to the <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-teal-800 underline">Privacy Policy</a>.</span>
            </label>
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm font-bold text-slate-800">
              <input type="checkbox" checked={acceptedAi} onChange={(event) => setAcceptedAi(event.target.checked)} className="mt-1" />
              <span>I understand CareLoop is for care coordination, not emergencies, diagnosis, medication changes, or guaranteed caregiver response. AI features may process my check-ins, notes, documents, and chat to organize care tasks.</span>
            </label>
          </div>

          <div className="mt-6 rounded-xl border border-teal-100 bg-teal-50 p-4">
            <h2 className="text-sm font-black text-teal-950">Next: create or log in</h2>
            <p className="mt-1 text-xs font-semibold leading-5 text-teal-900/80">
              After this, you can create an account or log in, choose your profile type, create a family care circle, or enter a family invitation code.
            </p>
          </div>

          <button
            type="button"
            onClick={handleContinue}
            disabled={!canContinue}
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 text-sm font-black text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Continue to CareLoop account
            {canContinue ? <ChevronRight className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
          </button>
        </section>
      </div>
    </div>
  );
}
