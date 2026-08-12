import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const localStripeEnvPath = path.join(rootDir, '.env.stripe.local');
const appEnvPath = path.join(rootDir, '.env.local');

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  return Object.fromEntries(
    fs.readFileSync(filePath, 'utf8')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const [key, ...rest] = line.split('=');
        return [key.trim(), rest.join('=').trim().replace(/^"|"$/g, '')];
      }),
  );
}

const localStripeEnv = parseEnvFile(localStripeEnvPath);
const stripeSecretKey = process.env.STRIPE_SECRET_KEY || localStripeEnv.STRIPE_SECRET_KEY || '';
const stripePublishableKey = process.env.VITE_STRIPE_PUBLISHABLE_KEY || localStripeEnv.VITE_STRIPE_PUBLISHABLE_KEY || '';
const successUrl = process.env.STRIPE_SUCCESS_URL || localStripeEnv.STRIPE_SUCCESS_URL || 'https://careloop-51109.web.app/app?checkout=success';

if (!stripeSecretKey || stripeSecretKey.length < 20 || !stripeSecretKey.startsWith('sk_')) {
  console.error('Missing or incomplete STRIPE_SECRET_KEY.');
  console.error('Create .env.stripe.local with STRIPE_SECRET_KEY="sk_live_..." for live payments, or "sk_test_..." for test payments, then run this again.');
  process.exit(1);
}

async function stripeRequest(pathname, params) {
  const response = await fetch(`https://api.stripe.com/v1/${pathname}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeSecretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(params),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || `Stripe request failed for ${pathname}`);
  }

  return data;
}

function upsertEnvValues(filePath, nextValues) {
  const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
  const lines = existing.split(/\r?\n/);
  const seen = new Set();

  const updated = lines.map((line) => {
    const match = line.match(/^([A-Z0-9_]+)=/);
    if (!match) return line;
    const key = match[1];
    if (!(key in nextValues)) return line;
    seen.add(key);
    return `${key}="${nextValues[key]}"`;
  });

  Object.entries(nextValues).forEach(([key, value]) => {
    if (!seen.has(key)) updated.push(`${key}="${value}"`);
  });

  fs.writeFileSync(filePath, `${updated.filter((line, index, all) => line || index < all.length - 1).join('\n')}\n`);
}

const product = await stripeRequest('products', {
  name: 'CareLoop Premium',
  description: 'Premium family caregiving coordination with expanded CareLoop Companion support.',
});

const priceSpecs = {
  monthly: {
    envKey: 'VITE_STRIPE_PREMIUM_MONTHLY_LINK',
    amount: '1500',
    interval: 'month',
    intervalCount: '1',
    nickname: 'CareLoop Premium Monthly',
  },
  sixMonth: {
    envKey: 'VITE_STRIPE_PREMIUM_HALF_YEAR_LINK',
    amount: '7000',
    interval: 'month',
    intervalCount: '6',
    nickname: 'CareLoop Premium Half-Year',
  },
  yearly: {
    envKey: 'VITE_STRIPE_PREMIUM_YEARLY_LINK',
    amount: '12000',
    interval: 'year',
    intervalCount: '1',
    nickname: 'CareLoop Premium Yearly',
  },
};

const envUpdates = {};

for (const spec of Object.values(priceSpecs)) {
  const price = await stripeRequest('prices', {
    product: product.id,
    currency: 'usd',
    unit_amount: spec.amount,
    'recurring[interval]': spec.interval,
    'recurring[interval_count]': spec.intervalCount,
    nickname: spec.nickname,
  });

  const link = await stripeRequest('payment_links', {
    'line_items[0][price]': price.id,
    'line_items[0][quantity]': '1',
    'after_completion[type]': 'redirect',
    'after_completion[redirect][url]': successUrl,
  });

  envUpdates[spec.envKey] = link.url;
}

envUpdates.VITE_STRIPE_PREMIUM_PAYMENT_LINK = envUpdates.VITE_STRIPE_PREMIUM_MONTHLY_LINK;
if (stripePublishableKey) envUpdates.VITE_STRIPE_PUBLISHABLE_KEY = stripePublishableKey;

upsertEnvValues(appEnvPath, envUpdates);

console.log('Created CareLoop Premium Stripe payment links.');
console.log(`Monthly: ${envUpdates.VITE_STRIPE_PREMIUM_MONTHLY_LINK}`);
console.log(`Half-year: ${envUpdates.VITE_STRIPE_PREMIUM_HALF_YEAR_LINK}`);
console.log(`Yearly: ${envUpdates.VITE_STRIPE_PREMIUM_YEARLY_LINK}`);
console.log('Updated .env.local with public checkout links only.');
