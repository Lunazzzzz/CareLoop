import { Capacitor } from '@capacitor/core';
import type { PremiumBillingInterval } from './billing';

export const applePremiumProductIds: Record<PremiumBillingInterval, string> = {
  monthly: import.meta.env.VITE_APPLE_IAP_PREMIUM_MONTHLY_PRODUCT_ID || 'careloop_premium_monthly',
  sixMonth: import.meta.env.VITE_APPLE_IAP_PREMIUM_HALF_YEAR_PRODUCT_ID || 'careloop_premium_half_year',
  yearly: import.meta.env.VITE_APPLE_IAP_PREMIUM_YEARLY_PRODUCT_ID || 'careloop_premium_yearly',
};

export const isAppleNativeCareLoopApp = () => {
  const search = new URLSearchParams(window.location.search);
  return search.get('iosOnboarding') === '1'
    || (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios');
};

export async function beginApplePremiumPurchase(interval: PremiumBillingInterval) {
  const productId = applePremiumProductIds[interval];

  alert([
    'Apple in-app purchase is prepared for the iOS app, but the native StoreKit bridge is not connected yet.',
    '',
    `Create this subscription product in App Store Connect: ${productId}`,
    'Then connect a Capacitor StoreKit or RevenueCat plugin in the iOS project.',
  ].join('\n'));

  return { productId, pendingNativeStoreKitSetup: true };
}
