import { execFileSync, spawnSync } from 'node:child_process';

const project = 'careloop-51109';
const webhookUrl = 'https://us-central1-careloop-51109.cloudfunctions.net/stripeWebhook';
const firebaseCommand = process.platform === 'win32'
  ? ['cmd.exe', '/c', 'npx', 'firebase-tools']
  : ['npx', 'firebase-tools'];
const events = [
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
];

function firebase(args) {
  const [command, ...baseArgs] = firebaseCommand;
  return execFileSync(command, [...baseArgs, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

const stripeSecret = process.env.STRIPE_SECRET_KEY || firebase([
  'functions:secrets:access',
  'STRIPE_SECRET_KEY',
  '--project',
  project,
]).trim();

if (!stripeSecret.startsWith('sk_live_')) {
  throw new Error('Stored STRIPE_SECRET_KEY is not a live Stripe key.');
}

const body = new URLSearchParams();
body.set('url', webhookUrl);
body.set('description', 'CareLoop premium subscription webhook');
events.forEach((eventName) => body.append('enabled_events[]', eventName));

const response = await fetch('https://api.stripe.com/v1/webhook_endpoints', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${stripeSecret}`,
    'Content-Type': 'application/x-www-form-urlencoded',
  },
  body,
});

const endpoint = await response.json();
if (!response.ok) {
  throw new Error(endpoint.error?.message || 'Stripe webhook endpoint creation failed.');
}

if (!endpoint.secret?.startsWith('whsec_')) {
  throw new Error('Stripe did not return a webhook signing secret.');
}

const [storeCommand, ...storeBaseArgs] = firebaseCommand;
const store = spawnSync(storeCommand, [
  ...storeBaseArgs,
  'functions:secrets:set',
  'STRIPE_WEBHOOK_SECRET',
  '--project',
  project,
], {
  input: `${endpoint.secret}\n`,
  encoding: 'utf8',
  stdio: ['pipe', 'ignore', 'ignore'],
});

if (store.status !== 0) {
  throw new Error('Failed to store STRIPE_WEBHOOK_SECRET.');
}

console.log(JSON.stringify({
  id: endpoint.id,
  url: endpoint.url,
  events: endpoint.enabled_events,
}, null, 2));
