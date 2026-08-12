import { type FormEvent, useEffect, useState } from 'react';
import BrandLogo from './BrandLogo';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import {
  Activity,
  ArrowRight,
  Bell,
  Bot,
  CalendarClock,
  CheckCircle,
  ClipboardList,
  Cookie,
  Download,
  Facebook,
  Instagram,
  Mail,
  MessageCircle,
  Monitor,
  Pill,
  Newspaper,
  ShieldCheck,
  Sparkles,
  UsersRound,
  X,
} from 'lucide-react';
import {
  detectPremiumPricingRegion,
  getPremiumPriceOptions,
  hasSeenPricingLocationPrompt,
  openPremiumCheckout,
  requestPremiumPricingRegionFromLocation,
  type PremiumPricingRegion,
} from '../services/billing';
import { LanguageSwitcher } from '../i18n';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface LandingPageProps {
  onGetStarted: () => void;
}

export default function LandingPage({ onGetStarted }: LandingPageProps) {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installMessage, setInstallMessage] = useState('');
  const [previewTab, setPreviewTab] = useState<'elder' | 'family' | 'calendar' | 'messages'>('elder');
  const [showWaitlistPopup, setShowWaitlistPopup] = useState(false);
  const [popupEmail, setPopupEmail] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [signupStatus, setSignupStatus] = useState('');
  const [cookieChoice, setCookieChoice] = useState(() => localStorage.getItem('careloop_cookie_choice') || '');
  const [pricingRegion, setPricingRegion] = useState<PremiumPricingRegion>(() => detectPremiumPricingRegion());
  const regionalPremiumPrices = getPremiumPriceOptions(pricingRegion);
  const googlePlayUrl = import.meta.env.VITE_GOOGLE_PLAY_URL || '';
  const appStoreUrl = import.meta.env.VITE_APP_STORE_URL || '';
  const contactEmail = import.meta.env.VITE_CARELOOP_CONTACT_EMAIL || 'luna.xinyu.zhang@gmail.com';
  const instagramUrl = import.meta.env.VITE_CARELOOP_INSTAGRAM_URL || 'https://www.instagram.com/careloop.app_/';
  const facebookUrl = import.meta.env.VITE_CARELOOP_FACEBOOK_URL || 'https://www.facebook.com/profile.php?id=61591976617367';
  const waitlistUrl = import.meta.env.VITE_CARELOOP_WAITLIST_URL || 'https://tally.so/r/ODZpOA';

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  useEffect(() => {
    if (localStorage.getItem('careloop_waitlist_prompt_seen') === 'true') return;
    const timer = window.setTimeout(() => setShowWaitlistPopup(true), 900);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (hasSeenPricingLocationPrompt()) return;
    const timer = window.setTimeout(async () => {
      const region = await requestPremiumPricingRegionFromLocation();
      setPricingRegion(region);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, []);

  const closeWaitlistPopup = () => {
    localStorage.setItem('careloop_waitlist_prompt_seen', 'true');
    setShowWaitlistPopup(false);
  };

  const saveSignup = async (email: string, kind: 'waitlist' | 'newsletter', source: 'landing-popup' | 'landing-newsletter') => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setSignupStatus('Please enter a valid email address.');
      return;
    }

    await addDoc(collection(db, 'marketingSignups'), {
      email: normalizedEmail,
      kind,
      source,
      consentMarketing: true,
      createdAt: serverTimestamp(),
    });

    setSignupStatus(kind === 'waitlist'
      ? 'You are on the CareLoop waitlist. Thank you!'
      : 'You are signed up for CareLoop updates.');
  };

  const handlePopupSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (waitlistUrl) {
      window.open(waitlistUrl, '_blank', 'noopener,noreferrer');
      closeWaitlistPopup();
      return;
    }
    try {
      await saveSignup(popupEmail, 'waitlist', 'landing-popup');
      setPopupEmail('');
      closeWaitlistPopup();
    } catch {
      setSignupStatus('CareLoop could not save your email. Please try again.');
    }
  };

  const handleNewsletterSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (waitlistUrl) {
      window.open(waitlistUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      await saveSignup(newsletterEmail, 'newsletter', 'landing-newsletter');
      setNewsletterEmail('');
    } catch {
      setSignupStatus('CareLoop could not save your email. Please try again.');
    }
  };

  const handleCookieChoice = (choice: 'accepted' | 'rejected') => {
    localStorage.setItem('careloop_cookie_choice', choice);
    setCookieChoice(choice);
  };

  const handleDownloadApp = async () => {
    const userAgent = navigator.userAgent.toLowerCase();
    const isiOS = /iphone|ipad|ipod/.test(userAgent);
    const isAndroid = /android/.test(userAgent);

    if (isAndroid && googlePlayUrl) {
      window.open(googlePlayUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    if (isiOS && appStoreUrl) {
      window.open(appStoreUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    if (installPrompt) {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      return;
    }

    setInstallMessage('Open this site in Chrome, Edge, or Safari and choose Add to Home Screen or Install App.');
  };

  const pillars = [
    {
      icon: CalendarClock,
      title: 'Shared care schedule',
      copy: 'Keep medications, appointments, rides, and daily tasks visible to everyone helping out.',
    },
    {
      icon: Sparkles,
      title: 'AI care summaries',
      copy: 'Turn check-ins and documents into concise updates that help families act sooner.',
    },
    {
      icon: UsersRound,
      title: 'Family coordination',
      copy: 'Give caregivers, older adults, and observers one calm place to stay in sync.',
    },
  ];

  const previewTabs = [
    { id: 'elder' as const, label: 'CareLoop Companion', icon: Bot },
    { id: 'family' as const, label: 'Care Hub', icon: ClipboardList },
    { id: 'calendar' as const, label: 'Calendar', icon: CalendarClock },
    { id: 'messages' as const, label: 'Messages', icon: MessageCircle },
  ];

  const SectionDivider = ({ flip = false }: { flip?: boolean }) => (
    <div className={`relative h-14 overflow-hidden bg-inherit ${flip ? 'rotate-180' : ''}`} aria-hidden="true">
      <svg className="absolute inset-x-0 top-0 h-full w-full" viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path d="M0 28 C180 70 310 2 480 32 C650 64 820 72 1010 30 C1190 -10 1320 10 1440 38 L1440 80 L0 80 Z" fill="#ccfbf1" opacity="0.7" />
        <path d="M0 46 C220 12 360 78 560 42 C760 8 900 6 1100 42 C1250 70 1360 58 1440 38 L1440 80 L0 80 Z" fill="#f3e8ff" opacity="0.85" />
        <path d="M0 58 C160 42 260 34 420 52 C590 72 760 68 940 46 C1120 24 1280 22 1440 50 L1440 80 L0 80 Z" fill="#fff7ed" />
      </svg>
      <div className="absolute left-1/2 top-5 h-3 w-3 -translate-x-1/2 rounded-full bg-teal-500 shadow-[38px_8px_0_#a855f7,-42px_-2px_0_#f59e0b]" />
    </div>
  );

  const previewContent = {
    elder: (
      <div className="grid gap-4 rounded-[24px] border border-teal-100 bg-white p-4 shadow-sm">
        <div className="rounded-2xl bg-[#fcf7f0] p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-black uppercase text-teal-800">CareLoop Companion</p>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">Elder default page</span>
          </div>
          <button type="button" className="mt-4 flex min-h-28 w-full items-center justify-center gap-3 rounded-2xl bg-teal-600 px-5 text-2xl font-black text-white shadow-lg shadow-teal-900/20 transition hover:bg-teal-700">
            <Bot className="h-9 w-9" />
            Talk to CareLoop
          </button>
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-lg font-black text-slate-950">Hi Margaret, ready to check in?</p>
            <p className="mt-2 text-base font-semibold leading-7 text-slate-600">CareLoop asks one gentle question at a time, then organizes the useful details for the family.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {['Repeat question', 'Switch to text', 'End talk'].map((label) => (
            <button key={label} type="button" className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-800 transition hover:border-teal-400 hover:bg-teal-50">
              {label}
            </button>
          ))}
        </div>
      </div>
    ),
    family: (
      <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ['Tasks', '4 open', ClipboardList],
            ['Appointments', '2 this week', CalendarClock],
            ['Medications', '1 due tonight', Pill],
          ].map(([label, value, Icon]) => (
            <div key={label as string} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <Icon className="h-5 w-5 text-teal-700" />
              <p className="mt-3 text-sm font-black text-slate-500">{label as string}</p>
              <p className="text-xl font-black text-slate-950">{value as string}</p>
            </div>
          ))}
        </div>
        {[
          ['Pick up prescription', 'CareLoop assigned this to Alua because her calendar is open nearby.', 'Accepted'],
          ['Confirm dentist paperwork', 'Created from an uploaded note and pinned for the family.', 'Requested'],
        ].map(([title, copy, status]) => (
          <div key={title} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-black text-slate-950">{title}</p>
                <p className="mt-1 text-sm font-semibold leading-6 text-slate-600">{copy}</p>
              </div>
              <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-black text-teal-800">{status}</span>
            </div>
          </div>
        ))}
      </div>
    ),
    calendar: (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xl font-black text-slate-950">August</p>
          <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-black text-purple-800">3 appointments</span>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-2 text-center text-xs font-black text-slate-500">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day) => <span key={day}>{day}</span>)}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-2">
          {Array.from({ length: 35 }, (_, index) => {
            const day = index - 2;
            const hasEvent = [6, 14, 23].includes(day);
            return (
              <button key={index} type="button" className={`min-h-16 rounded-xl border p-1.5 text-left transition ${day > 0 ? 'border-slate-200 bg-slate-50 hover:border-teal-300' : 'border-transparent bg-transparent'} ${hasEvent ? 'bg-teal-50 ring-2 ring-teal-100' : ''}`}>
                {day > 0 && <span className="text-sm font-black text-slate-800">{day}</span>}
                {hasEvent && <span className="mt-1 block rounded bg-purple-700 px-1.5 py-1 text-[10px] font-black leading-tight text-white">Visit</span>}
              </button>
            );
          })}
        </div>
      </div>
    ),
    messages: (
      <div className="rounded-3xl border border-teal-100 bg-[#fbf7ef] p-4 text-slate-950 shadow-xl">
        <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-teal-50 via-[#fff7ed] to-purple-50 px-4 py-3">
          <div>
            <p className="text-lg font-black">Family group chat</p>
            <p className="text-xs font-bold text-slate-500">CareLoop is listening for action items</p>
          </div>
          <Bell className="h-5 w-5 text-teal-700" />
        </div>
        <div className="mt-4 space-y-3">
          <div className="max-w-[78%] rounded-2xl rounded-tl-md bg-white p-3 shadow-sm">
            <p className="text-xs font-black text-purple-800">Alua</p>
            <p className="mt-1 text-sm font-semibold">I can drive Tuesday morning.</p>
          </div>
          <div className="ml-auto max-w-[78%] rounded-2xl rounded-tr-md bg-teal-600 p-3 text-white">
            <p className="text-xs font-black text-white/80">You</p>
            <p className="mt-1 text-sm font-semibold">Great, I uploaded the dentist note.</p>
          </div>
          <div className="rounded-2xl bg-amber-100 p-3 text-slate-950">
            <p className="flex items-center gap-2 text-xs font-black"><Sparkles className="h-4 w-4" /> CareLoop pinned</p>
            <p className="mt-1 text-sm font-bold">Tuesday dentist visit needs insurance card and a driver.</p>
          </div>
        </div>
      </div>
    ),
  };

  const tiers = [
    {
      name: 'Free',
      price: '$0',
      description: 'For one family getting organized with starter limits.',
      features: ['Private care circle', 'Up to 5 shared tasks total', 'Appointments and family notes', '5 CareLoop Companion AI updates per day'],
      action: 'Use free web app',
    },
    {
      name: 'Premium',
      price: '$15+',
      description: 'For families that want CareLoop to handle more coordination automatically.',
      features: ['Unlimited shared tasks', 'Unlimited CareLoop Companion AI updates', 'Automatic AI task creation and assignment', 'Document summaries and organized follow-ups'],
      action: 'Upgrade with Stripe',
    },
  ];

  return (
    <div className="careloop-safe-screen bg-[#f8faf7] text-[17px] text-slate-950 font-sans">
      <header className="absolute inset-x-0 top-[env(safe-area-inset-top,0px)] z-20">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="/" className="flex items-center gap-2" aria-label="CareLoop landing page">
            <BrandLogo className="h-12 w-12" wordmarkClassName="font-display text-2xl font-black tracking-normal text-purple-950" />
          </a>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-600 px-4 text-sm font-bold text-white shadow-lg shadow-teal-900/10 transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-300"
            >
              Use web app
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative min-h-[92vh] overflow-hidden bg-[#fffaf4]">
          <div className="absolute inset-x-0 top-20 mx-auto hidden max-w-6xl grid-cols-3 gap-4 px-8 opacity-80 lg:grid" aria-hidden="true">
            <div className="h-28 rounded-full bg-teal-100" />
            <div className="h-28 rounded-full bg-amber-100" />
            <div className="h-28 rounded-full bg-purple-100" />
          </div>
          <div className="relative z-10 mx-auto grid min-h-[92vh] max-w-7xl items-center gap-10 px-4 pb-16 pt-28 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:px-8">
            <div className="max-w-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white px-4 py-2 text-sm font-bold uppercase tracking-normal text-purple-800 shadow-sm">
                <ShieldCheck className="h-4 w-4 text-purple-700" />
                Care for one parent, coordinated by the whole family
              </div>
              <h1 className="font-display text-6xl font-black leading-[0.95] tracking-normal text-purple-950 sm:text-7xl lg:text-8xl">
                CareLoop
              </h1>
              <p className="mt-6 max-w-2xl text-xl font-semibold leading-9 text-slate-700 sm:text-2xl">
                A shared workspace for families caring for an aging parent, with tasks, appointments, reminders, notes, and care updates in one place.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleDownloadApp}
                  className="inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-teal-600 px-7 text-base font-black text-white shadow-xl shadow-teal-900/20 transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-300"
                >
                  Download app
                  <Download className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex h-14 items-center justify-center gap-2 rounded-xl border border-purple-200 bg-white px-7 text-base font-black text-purple-950 shadow-sm transition hover:border-purple-300 hover:bg-purple-50 focus:outline-none focus:ring-2 focus:ring-purple-300"
                >
                  Use web app
                  <Monitor className="h-4 w-4" />
                </button>
              </div>
              {installMessage && (
                <p className="mt-3 max-w-md rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                  {installMessage}
                </p>
              )}
            </div>

            <div className="relative">
              <div className="mx-auto max-w-xl rotate-1 rounded-[32px] border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/12">
                <div className="rounded-[24px] border border-slate-100 bg-[#fbf4ef] p-5">
                  <div className="flex items-center justify-between">
                    <BrandLogo className="h-14 w-14" showWordmark={false} />
                    <span className="rounded-full bg-purple-100 px-3 py-1 text-[10px] font-black uppercase tracking-normal text-purple-800">
                      Care circle
                    </span>
                  </div>
                  <div className="mt-6 grid gap-3">
                    <div className="rounded-lg bg-white p-4 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-slate-900">Today</span>
                        <Activity className="h-4 w-4 text-purple-700" />
                      </div>
                      <div className="mt-3 space-y-2">
                        <div className="h-2.5 w-5/6 rounded-full bg-purple-200" />
                        <div className="h-2.5 w-2/3 rounded-full bg-teal-200" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg bg-white p-4 shadow-sm">
                        <div className="h-8 w-8 rounded-lg bg-purple-100" />
                        <div className="mt-4 h-2.5 rounded-full bg-slate-200" />
                      </div>
                      <div className="rounded-lg bg-white p-4 shadow-sm">
                        <div className="h-8 w-8 rounded-lg bg-teal-100" />
                        <div className="mt-4 h-2.5 rounded-full bg-slate-200" />
                      </div>
                    </div>
                    <div className="rounded-lg bg-gradient-to-r from-teal-500 to-purple-500 p-4 text-white">
                      <Sparkles className="h-5 w-5 text-amber-100" />
                      <div className="mt-3 h-2.5 w-4/5 rounded-full bg-white/70" />
                      <div className="mt-2 h-2.5 w-2/5 rounded-full bg-white/40" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <SectionDivider />

        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8 lg:items-start">
            <div>
              <p className="text-base font-black uppercase tracking-normal text-purple-700">Try the product story</p>
              <h2 className="mt-3 font-display text-4xl font-black tracking-normal text-purple-950 sm:text-5xl">
                A tiny interactive tour of the real CareLoop flow.
              </h2>
              <p className="mt-4 text-lg font-semibold leading-8 text-slate-600">
                Click through the parts families actually use: the elder check-in, care hub, shared calendar, and group chat.
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {previewTabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = previewTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewTab(tab.id)}
                      className={`flex min-h-14 items-center gap-3 rounded-xl border px-4 text-left text-base font-black transition ${
                        active ? 'border-purple-400 bg-purple-50 text-purple-950' : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[28px] border border-slate-200 bg-[#f8faf7] p-4 shadow-xl shadow-slate-900/8">
              {previewContent[previewTab]}
            </div>
          </div>
        </section>

        <SectionDivider flip />

        <section className="bg-[#f8faf7] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-base font-black uppercase tracking-normal text-purple-700">Plans</p>
              <h2 className="mt-3 font-display text-4xl font-black tracking-normal text-purple-950 sm:text-5xl">
                Start free. Upgrade when your family needs more support.
              </h2>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {tiers.map((tier) => (
                <article key={tier.name} className={`rounded-lg border bg-white p-6 shadow-sm ${tier.name === 'Premium' ? 'border-purple-200 shadow-purple-900/5' : 'border-teal-100 shadow-teal-900/5'}`}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className={`font-display text-3xl font-black tracking-normal ${tier.name === 'Premium' ? 'text-purple-950' : 'text-teal-950'}`}>{tier.name}</h3>
                      <p className="mt-2 text-base font-semibold leading-7 text-slate-600">{tier.description}</p>
                    </div>
                    <span className={`rounded-lg px-3 py-2 text-sm font-black text-white ${tier.name === 'Premium' ? 'bg-purple-700' : 'bg-teal-600'}`}>{tier.price}</span>
                  </div>

                  <ul className="mt-6 grid gap-3">
                    {tier.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-base font-bold text-slate-700">
                        <span className={`h-2 w-2 rounded-full ${tier.name === 'Premium' ? 'bg-purple-500' : 'bg-teal-500'}`} />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  {tier.name === 'Premium' ? (
                    <div className="mt-6 space-y-3">
                      <div className="grid gap-2 sm:grid-cols-3">
                        {regionalPremiumPrices.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => openPremiumCheckout(option.id, undefined, pricingRegion)}
                            className="min-h-20 rounded-lg border border-purple-200 bg-white px-3 py-3 text-left transition hover:border-purple-400 hover:bg-purple-50 focus:outline-none focus:ring-2 focus:ring-purple-300"
                          >
                            <span className="block text-xs font-black text-slate-500">{option.label}</span>
                            <span className="mt-1 block text-xl font-black text-purple-950">{option.price}</span>
                            <span className="mt-0.5 block text-[10px] font-bold text-slate-500">{option.detail}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={onGetStarted}
                      className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 text-sm font-black text-white transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-300"
                    >
                      {tier.action}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        <SectionDivider />

        <section id="how-it-works" className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
              <div>
                <p className="text-base font-black uppercase tracking-normal text-teal-700">Built for real family logistics</p>
              <h2 className="mt-3 font-display text-4xl font-black tracking-normal text-purple-950 sm:text-5xl">
                  Less chasing updates. More confidence that care is covered.
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {pillars.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article key={item.title} className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                      <Icon className="h-6 w-6 text-purple-700" />
                      <h3 className="mt-4 text-xl font-black text-purple-950">{item.title}</h3>
                      <p className="mt-2 text-base font-semibold leading-7 text-slate-600">{item.copy}</p>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <SectionDivider flip />

        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_0.9fr] lg:px-8">
            <div className="rounded-lg border border-slate-200 bg-[#f8faf7] p-6">
              <div className="flex items-center gap-2 text-teal-700">
                <Newspaper className="h-5 w-5" />
                <p className="text-sm font-black uppercase tracking-normal">CareLoop updates</p>
              </div>
              <h2 className="mt-3 font-display text-3xl font-black tracking-normal text-slate-950">
                Join the newsletter
              </h2>
              <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-slate-600">
                Get product updates, caregiving coordination tips, and early access notes as CareLoop grows.
              </p>
              <form onSubmit={handleNewsletterSignup} className="mt-5 flex flex-col gap-3 sm:flex-row">
                <label htmlFor="newsletter-email" className="sr-only">Email address</label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(event) => setNewsletterEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="h-12 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-950 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                />
                <button
                  type="submit"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 text-sm font-black text-white transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-300"
                >
                  Sign up
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
              {signupStatus && (
                <p className="mt-3 flex items-center gap-2 text-xs font-bold text-teal-800">
                  <CheckCircle className="h-4 w-4" />
                  {signupStatus}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <p className="text-sm font-black uppercase tracking-normal text-teal-700">Connect</p>
              <h2 className="mt-3 font-display text-3xl font-black tracking-normal text-slate-950">
                Follow CareLoop
              </h2>
              <div className="mt-6 grid gap-3">
                <a
                  href={`mailto:${contactEmail}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-black text-slate-800 transition hover:border-teal-500 hover:bg-teal-50"
                >
                  <span className="flex items-center gap-2"><Mail className="h-5 w-5 text-teal-700" /> Email</span>
                  <span className="text-xs font-bold text-slate-500">{contactEmail}</span>
                </a>
                <a
                  href={instagramUrl || '#'}
                  target={instagramUrl ? '_blank' : undefined}
                  rel={instagramUrl ? 'noopener noreferrer' : undefined}
                  aria-disabled={!instagramUrl}
                  className={`flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-black transition ${
                    instagramUrl ? 'text-slate-800 hover:border-teal-500 hover:bg-teal-50' : 'cursor-not-allowed text-slate-400'
                  }`}
                >
                  <span className="flex items-center gap-2"><Instagram className="h-5 w-5 text-pink-600" /> Instagram</span>
                  <span className="text-xs font-bold">{instagramUrl ? 'Open' : 'Add URL'}</span>
                </a>
                <a
                  href={facebookUrl || '#'}
                  target={facebookUrl ? '_blank' : undefined}
                  rel={facebookUrl ? 'noopener noreferrer' : undefined}
                  aria-disabled={!facebookUrl}
                  className={`flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-black transition ${
                    facebookUrl ? 'text-slate-800 hover:border-teal-500 hover:bg-teal-50' : 'cursor-not-allowed text-slate-400'
                  }`}
                >
                  <span className="flex items-center gap-2"><Facebook className="h-5 w-5 text-blue-700" /> Facebook</span>
                  <span className="text-xs font-bold">{facebookUrl ? 'Open' : 'Add URL'}</span>
                </a>
                <a
                  href="/privacy"
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-black text-slate-800 transition hover:border-teal-500 hover:bg-teal-50"
                >
                  <span className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-teal-700" /> Privacy Policy</span>
                  <span className="text-xs font-bold text-slate-500">Open</span>
                </a>
                <a
                  href="/terms"
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-black text-slate-800 transition hover:border-teal-500 hover:bg-teal-50"
                >
                  <span className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-teal-700" /> Terms of Service</span>
                  <span className="text-xs font-bold text-slate-500">Open</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {showWaitlistPopup && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 px-4 py-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-black uppercase tracking-normal text-teal-700">CareLoop waitlist</p>
                <h2 className="mt-2 font-display text-3xl font-black tracking-normal text-slate-950">
                  Get new CareLoop updates
                </h2>
                <p className="mt-2 text-sm font-medium leading-6 text-slate-600">
                  Join the list for product news, early access updates, and family caregiving coordination tips.
                </p>
              </div>
              <button
                type="button"
                onClick={closeWaitlistPopup}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-950"
                aria-label="Close waitlist popup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
              <form onSubmit={handlePopupSignup} className="mt-5 space-y-3">
                <label htmlFor="waitlist-email" className="sr-only">Email address</label>
                <input
                  id="waitlist-email"
                  type="email"
                  required={!waitlistUrl}
                  value={popupEmail}
                  onChange={(event) => setPopupEmail(event.target.value)}
                  placeholder="you@example.com"
                className="h-12 w-full rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-950 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
              />
              <button
                type="submit"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 text-sm font-black text-white transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-300"
              >
                Join waitlist
                <ArrowRight className="h-4 w-4" />
              </button>
              {waitlistUrl && (
                <a
                  href={waitlistUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center text-xs font-bold text-teal-800 underline"
                  onClick={closeWaitlistPopup}
                >
                  Open full waitlist form
                </a>
              )}
            </form>
          </div>
        </div>
      )}

      {!cookieChoice && (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom,0px))] left-4 right-4 z-[70] mx-auto max-w-4xl rounded-lg border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/15">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
              <div>
                <p className="text-sm font-black text-slate-950">Cookie preferences</p>
                <p className="mt-1 text-xs font-semibold leading-5 text-slate-600">
                  CareLoop uses essential local storage for sign-in, app preferences, and signup prompts. You can accept or reject non-essential cookies.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => handleCookieChoice('rejected')}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 px-4 text-xs font-black text-slate-800 transition hover:bg-slate-50"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => handleCookieChoice('accepted')}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-teal-600 px-4 text-xs font-black text-white transition hover:bg-teal-700"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
