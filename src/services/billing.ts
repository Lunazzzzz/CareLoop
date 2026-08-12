import { BillingStatus, Family, User } from '../types';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase';
import { beginApplePremiumPurchase, isAppleNativeCareLoopApp } from './applePurchases';

export const FREE_TASK_LIMIT = 5;
export const FREE_AI_DAILY_UPDATE_LIMIT = 5;
export const BOOTSTRAP_ADMIN_EMAILS = ['luna.xinyu.zhang@gmail.com'];

export type PremiumBillingInterval = 'monthly' | 'sixMonth' | 'yearly';
export type PremiumPricingRegion = 'us' | 'cn' | 'kr' | 'kz' | 'eg' | 'tr';

const defaultPremiumPaymentLinks = {
  monthly: 'https://buy.stripe.com/aFacN7gB4fCU6vW0cz3Ru00',
  sixMonth: 'https://buy.stripe.com/fZu00l0C61M47A0bVh3Ru01',
  yearly: 'https://buy.stripe.com/3cIcN73Oi2Q8dYocZl3Ru02',
} satisfies Record<PremiumBillingInterval, string>;

const pricingRegionStorageKey = 'careloop_geo_pricing_region';
const pricingLocationPromptStorageKey = 'careloop_pricing_location_prompt_seen_v2';

export const premiumPricingRegions: Array<{
  id: PremiumPricingRegion;
  label: string;
  shortLabel: string;
}> = [
  { id: 'us', label: 'United States', shortLabel: 'US' },
  { id: 'cn', label: 'China', shortLabel: 'China' },
  { id: 'kr', label: 'Korea', shortLabel: 'Korea' },
  { id: 'kz', label: 'Kazakhstan', shortLabel: 'Kazakhstan' },
  { id: 'eg', label: 'Egypt', shortLabel: 'Egypt' },
  { id: 'tr', label: 'Turkey', shortLabel: 'Turkey' },
];

const regionPriceOptions: Record<PremiumPricingRegion, Record<PremiumBillingInterval, {
  price: string;
  detail: string;
  compactDetail?: string;
}>> = {
  us: {
    monthly: { price: '$15', detail: '1 month', compactDetail: 'mo' },
    sixMonth: { price: '$70', detail: '6 months' },
    yearly: { price: '$120', detail: '12 months' },
  },
  cn: {
    monthly: { price: 'CN¥25.00', detail: 'per month', compactDetail: 'mo' },
    sixMonth: { price: '¥329', detail: '6 months' },
    yearly: { price: '¥599', detail: '12 months' },
  },
  kr: {
    monthly: { price: '₩18,000', detail: 'per month', compactDetail: 'mo' },
    sixMonth: { price: '₩69,000', detail: '6 months' },
    yearly: { price: '₩119,000', detail: '12 months' },
  },
  kz: {
    monthly: { price: 'KZT 3,260', detail: 'per month', compactDetail: 'mo' },
    sixMonth: { price: '₸23,900', detail: '6 months' },
    yearly: { price: '₸41,900', detail: '12 months' },
  },
  eg: {
    monthly: { price: 'EGP 79.00', detail: 'per month', compactDetail: 'mo' },
    sixMonth: { price: 'E£1,899', detail: '6 months' },
    yearly: { price: 'E£3,399', detail: '12 months' },
  },
  tr: {
    monthly: { price: 'TRY 230.00', detail: 'per month', compactDetail: 'mo' },
    sixMonth: { price: '₺2,399', detail: '6 months' },
    yearly: { price: '₺4,199', detail: '12 months' },
  },
};

const regionalPaymentLinks = {
  us: {
    monthly: import.meta.env.VITE_STRIPE_PREMIUM_MONTHLY_LINK || defaultPremiumPaymentLinks.monthly,
    sixMonth: import.meta.env.VITE_STRIPE_PREMIUM_HALF_YEAR_LINK || defaultPremiumPaymentLinks.sixMonth,
    yearly: import.meta.env.VITE_STRIPE_PREMIUM_YEARLY_LINK || defaultPremiumPaymentLinks.yearly,
  },
  cn: {
    monthly: import.meta.env.VITE_STRIPE_PREMIUM_CN_MONTHLY_LINK || 'https://buy.stripe.com/6oU4gB84y9ew8E4f7t3Ru04',
    sixMonth: import.meta.env.VITE_STRIPE_PREMIUM_CN_HALF_YEAR_LINK || '',
    yearly: import.meta.env.VITE_STRIPE_PREMIUM_CN_YEARLY_LINK || '',
  },
  kr: {
    monthly: import.meta.env.VITE_STRIPE_PREMIUM_KR_MONTHLY_LINK || 'https://buy.stripe.com/eVq00lgB42Q81bC0cz3Ru07',
    sixMonth: import.meta.env.VITE_STRIPE_PREMIUM_KR_HALF_YEAR_LINK || '',
    yearly: import.meta.env.VITE_STRIPE_PREMIUM_KR_YEARLY_LINK || '',
  },
  kz: {
    monthly: import.meta.env.VITE_STRIPE_PREMIUM_KZ_MONTHLY_LINK || 'https://buy.stripe.com/cNiaEZgB4cqI8E4cZl3Ru03',
    sixMonth: import.meta.env.VITE_STRIPE_PREMIUM_KZ_HALF_YEAR_LINK || '',
    yearly: import.meta.env.VITE_STRIPE_PREMIUM_KZ_YEARLY_LINK || '',
  },
  eg: {
    monthly: import.meta.env.VITE_STRIPE_PREMIUM_EG_MONTHLY_LINK || 'https://buy.stripe.com/7sY9AV3Oi3UcbQgbVh3Ru05',
    sixMonth: import.meta.env.VITE_STRIPE_PREMIUM_EG_HALF_YEAR_LINK || '',
    yearly: import.meta.env.VITE_STRIPE_PREMIUM_EG_YEARLY_LINK || '',
  },
  tr: {
    monthly: import.meta.env.VITE_STRIPE_PREMIUM_TR_MONTHLY_LINK || 'https://buy.stripe.com/6oU8wR4Sm1M4bQg1gD3Ru06',
    sixMonth: import.meta.env.VITE_STRIPE_PREMIUM_TR_HALF_YEAR_LINK || '',
    yearly: import.meta.env.VITE_STRIPE_PREMIUM_TR_YEARLY_LINK || '',
  },
} satisfies Record<PremiumPricingRegion, Record<PremiumBillingInterval, string>>;

const isPricingRegion = (value: string | null): value is PremiumPricingRegion => (
  value === 'us' || value === 'cn' || value === 'kr' || value === 'kz' || value === 'eg' || value === 'tr'
);

export const detectPremiumPricingRegion = (): PremiumPricingRegion => {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(pricingRegionStorageKey) : null;
  if (isPricingRegion(saved)) return saved;

  const languages = typeof navigator !== 'undefined'
    ? [navigator.language, ...(navigator.languages || [])].filter(Boolean).map((language) => language.toLowerCase())
    : [];
  const language = languages.join(' ');
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const isKazakhstanTimezone = [
    'Asia/Almaty',
    'Asia/Aqtau',
    'Asia/Aqtobe',
    'Asia/Atyrau',
    'Asia/Oral',
    'Asia/Qostanay',
    'Asia/Qyzylorda',
  ].includes(timezone);

  if (language.includes('zh') || language.includes('-cn') || language.includes('_cn') || timezone === 'Asia/Shanghai') return 'cn';
  if (language.includes('ko') || language.includes('-kr') || language.includes('_kr') || timezone === 'Asia/Seoul') return 'kr';
  if (language.includes('kk') || language.includes('-kz') || language.includes('_kz') || isKazakhstanTimezone) return 'kz';
  if (language.includes('tr') || language.includes('-tr') || language.includes('_tr') || timezone === 'Europe/Istanbul') return 'tr';
  if (language.includes('-eg') || language.includes('_eg') || timezone === 'Africa/Cairo') return 'eg';
  return 'us';
};

export const savePremiumPricingRegion = (region: PremiumPricingRegion) => {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(pricingRegionStorageKey, region);
  }
};

export const hasSeenPricingLocationPrompt = () => {
  return typeof localStorage !== 'undefined' && localStorage.getItem(pricingLocationPromptStorageKey) === 'true';
};

export const markPricingLocationPromptSeen = () => {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(pricingLocationPromptStorageKey, 'true');
  }
};

const detectPricingRegionFromCoordinates = (latitude: number, longitude: number): PremiumPricingRegion | null => {
  if (latitude >= 40 && latitude <= 56.5 && longitude >= 46 && longitude <= 88.5) return 'kz';
  if (latitude >= 18 && latitude <= 54.5 && longitude >= 73 && longitude <= 135.5) return 'cn';
  if (latitude >= 33 && latitude <= 39.5 && longitude >= 124 && longitude <= 132) return 'kr';
  if (latitude >= 22 && latitude <= 32.5 && longitude >= 25 && longitude <= 37.5) return 'eg';
  if (latitude >= 35 && latitude <= 43.5 && longitude >= 25 && longitude <= 45) return 'tr';
  if (latitude >= 18 && latitude <= 72 && longitude >= -170 && longitude <= -66) return 'us';
  return null;
};

export const requestPremiumPricingRegionFromLocation = async (): Promise<PremiumPricingRegion> => {
  markPricingLocationPromptSeen();

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    const region = detectPremiumPricingRegion();
    savePremiumPricingRegion(region);
    return region;
  }

  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        maximumAge: 1000 * 60 * 60 * 12,
        timeout: 8000,
      });
    });
    const region = detectPricingRegionFromCoordinates(position.coords.latitude, position.coords.longitude)
      || detectPremiumPricingRegion();
    savePremiumPricingRegion(region);
    return region;
  } catch {
    const region = detectPremiumPricingRegion();
    savePremiumPricingRegion(region);
    return region;
  }
};

export const isCareLoopAdmin = (user?: User | null) => {
  const email = user?.email?.trim().toLowerCase();
  return Boolean(user?.admin || (email && BOOTSTRAP_ADMIN_EMAILS.includes(email)));
};

export const getPlan = (family?: Family | null): 'free' | 'premium' => {
  return family?.plan === 'premium' ? 'premium' : 'free';
};

export const isPremiumPlan = (family?: Family | null) => getPlan(family) === 'premium';

export const hasComplimentaryPremium = (user?: User | null) => {
  if (isCareLoopAdmin(user)) return true;
  if (!user?.complimentaryPremium) return false;
  const until = user.complimentaryPremiumUntil as { toDate?: () => Date; seconds?: number } | string | undefined;
  if (!until) return true;

  const date = typeof until === 'string'
    ? new Date(until)
    : until.toDate?.() || (until.seconds ? new Date(until.seconds * 1000) : null);

  return !date || Number.isNaN(date.getTime()) || date.getTime() > Date.now();
};

export const getPremiumPaymentLink = () => {
  return import.meta.env.VITE_STRIPE_PREMIUM_PAYMENT_LINK || defaultPremiumPaymentLinks.monthly;
};

export const premiumPriceOptions: Array<{
  id: PremiumBillingInterval;
  label: string;
  price: string;
  detail: string;
  envKey: string;
}> = [
  {
    id: 'monthly',
    label: 'Monthly',
    price: '$15',
    detail: '1 month',
    envKey: 'VITE_STRIPE_PREMIUM_MONTHLY_LINK',
  },
  {
    id: 'sixMonth',
    label: 'Half-year',
    price: '$70',
    detail: '6 months',
    envKey: 'VITE_STRIPE_PREMIUM_HALF_YEAR_LINK',
  },
  {
    id: 'yearly',
    label: 'Yearly',
    price: '$120',
    detail: '12 months',
    envKey: 'VITE_STRIPE_PREMIUM_YEARLY_LINK',
  },
];

export const getPremiumPriceOptions = (region: PremiumPricingRegion = detectPremiumPricingRegion()) => (
  premiumPriceOptions.map((option) => ({
    ...option,
    price: regionPriceOptions[region][option.id].price,
    detail: regionPriceOptions[region][option.id].detail,
  }))
);

export const getMonthlyPremiumPriceLabel = (region: PremiumPricingRegion = detectPremiumPricingRegion()) => {
  const monthly = regionPriceOptions[region].monthly;
  return `${monthly.price}/${monthly.compactDetail || monthly.detail}`;
};

export const getPremiumPaymentLinks = (region: PremiumPricingRegion = detectPremiumPricingRegion()) => {
  const regionalLinks = regionalPaymentLinks[region];
  return {
    monthly: regionalLinks.monthly || getPremiumPaymentLink(),
    sixMonth: regionalLinks.sixMonth || defaultPremiumPaymentLinks.sixMonth,
    yearly: regionalLinks.yearly || defaultPremiumPaymentLinks.yearly,
  } satisfies Record<PremiumBillingInterval, string>;
};

export const getBillingPortalLink = () => {
  return import.meta.env.VITE_STRIPE_CUSTOMER_PORTAL_LINK || '';
};

export const createBillingPortalSession = async () => {
  const createSession = httpsCallable<void, { url: string }>(functions, 'createBillingPortalSession');
  const result = await createSession();
  return result.data.url;
};

export const openBillingLink = (link: string) => {
  if (!link) {
    alert('Premium checkout is not configured yet. Add VITE_STRIPE_PREMIUM_PAYMENT_LINK to your environment.');
    return;
  }

  window.open(link, '_blank', 'noopener,noreferrer');
};

export const withCheckoutContext = (link: string, context?: { familyId?: string; email?: string }) => {
  if (!link || (!context?.familyId && !context?.email)) return link;

  try {
    const url = new URL(link);
    if (context.familyId) url.searchParams.set('client_reference_id', context.familyId);
    if (context.email) url.searchParams.set('prefilled_email', context.email);
    return url.toString();
  } catch {
    return link;
  }
};

export const openPremiumCheckout = (
  interval: PremiumBillingInterval = 'monthly',
  context?: { familyId?: string; email?: string },
  region: PremiumPricingRegion = detectPremiumPricingRegion(),
) => {
  if (isAppleNativeCareLoopApp()) {
    beginApplePremiumPurchase(interval);
    return;
  }

  const links = getPremiumPaymentLinks(region);
  const link = withCheckoutContext(links[interval], context);
  if (!link) {
    alert(`Premium ${premiumPriceOptions.find((option) => option.id === interval)?.label || ''} checkout is not configured yet. Add the matching Stripe Payment Link environment variable.`);
    return;
  }

  openBillingLink(link);
};

export const defaultBillingStatus = (family?: Family | null, user?: User | null): BillingStatus => {
  const complimentaryPremium = hasComplimentaryPremium(user);
  const premium = isPremiumPlan(family) || complimentaryPremium;
  return {
    plan: premium ? 'premium' : 'free',
    isPremium: premium,
    billingStatus: complimentaryPremium ? 'active' : family?.billingStatus,
    currentPeriodEnd: complimentaryPremium ? user?.complimentaryPremiumUntil : family?.currentPeriodEnd,
    limits: {
      tasks: premium ? null : FREE_TASK_LIMIT,
      aiUpdatesPerDay: premium ? null : FREE_AI_DAILY_UPDATE_LIMIT,
    },
    usage: {
      tasks: 0,
      aiUpdatesToday: 0,
    },
  };
};
