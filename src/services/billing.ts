import { BillingStatus, Family, User } from '../types';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase';
import { beginApplePremiumPurchase, isAppleNativeCareLoopApp } from './applePurchases';

export const FREE_TASK_LIMIT = 5;
export const FREE_AI_DAILY_UPDATE_LIMIT = 5;
export const BOOTSTRAP_ADMIN_EMAILS = ['luna.xinyu.zhang@gmail.com'];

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
  return import.meta.env.VITE_STRIPE_PREMIUM_PAYMENT_LINK || '';
};

export type PremiumBillingInterval = 'monthly' | 'sixMonth' | 'yearly';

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

export const getPremiumPaymentLinks = () => {
  return {
    monthly: import.meta.env.VITE_STRIPE_PREMIUM_MONTHLY_LINK || getPremiumPaymentLink(),
    sixMonth: import.meta.env.VITE_STRIPE_PREMIUM_HALF_YEAR_LINK || '',
    yearly: import.meta.env.VITE_STRIPE_PREMIUM_YEARLY_LINK || '',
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
) => {
  if (isAppleNativeCareLoopApp()) {
    beginApplePremiumPurchase(interval);
    return;
  }

  const links = getPremiumPaymentLinks();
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
