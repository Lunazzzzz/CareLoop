<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# CareLoop

CareLoop is an AI-powered family caregiving coordination workspace for shared tasks, appointments, medication reminders, family notes, older-adult demo profiles, document summaries, and daily check-ins.

## Architecture

- Frontend: Vite, React, TypeScript, Tailwind CSS.
- Authentication: Firebase Authentication with email/password.
- Persistent app data: Cloud Firestore.
- AI endpoints: the local Node/Express server in `server.ts`, so `GEMINI_API_KEY` remains server-side.
- Firebase Hosting config is present, but deployment is intentionally manual.

The legacy local `db.json` server routes still exist in `server.ts` and `server/db.ts` for reference and local AI server compatibility, but the React app now uses Firestore for the main product workflow.

## Firebase Console Setup

In your existing Firebase project:

1. Go to Authentication, then Sign-in method, then enable Email/Password.
2. Go to Firestore Database and create a database.
3. Start in test mode for quick local testing, or publish the rules from `firestore.rules`.
4. Open Project settings, then your Web app, and copy the Firebase config values into `.env.local`.

## Environment Variables

Create `.env.local`:

```bash
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
VITE_FIREBASE_API_KEY="YOUR_FIREBASE_WEB_API_KEY"
VITE_FIREBASE_AUTH_DOMAIN="YOUR_PROJECT_ID.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="YOUR_PROJECT_ID"
VITE_FIREBASE_STORAGE_BUCKET="YOUR_PROJECT_ID.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="YOUR_MESSAGING_SENDER_ID"
VITE_FIREBASE_APP_ID="YOUR_FIREBASE_WEB_APP_ID"
VITE_FIREBASE_MEASUREMENT_ID="YOUR_MEASUREMENT_ID_OPTIONAL"
VITE_FIREBASE_VAPID_KEY="YOUR_FIREBASE_WEB_PUSH_CERTIFICATE_KEY"
VITE_STRIPE_PUBLISHABLE_KEY="pk_test_YOUR_STRIPE_PUBLISHABLE_KEY"
VITE_STRIPE_PREMIUM_MONTHLY_LINK="https://buy.stripe.com/YOUR_MONTHLY_LINK"
VITE_STRIPE_PREMIUM_HALF_YEAR_LINK="https://buy.stripe.com/YOUR_HALF_YEAR_LINK"
VITE_STRIPE_PREMIUM_YEARLY_LINK="https://buy.stripe.com/YOUR_YEARLY_LINK"
VITE_STRIPE_PREMIUM_PAYMENT_LINK="https://buy.stripe.com/YOUR_MONTHLY_LINK"
VITE_STRIPE_CUSTOMER_PORTAL_LINK=""
VITE_APPLE_IAP_PREMIUM_MONTHLY_PRODUCT_ID="careloop_premium_monthly"
VITE_APPLE_IAP_PREMIUM_HALF_YEAR_PRODUCT_ID="careloop_premium_half_year"
VITE_APPLE_IAP_PREMIUM_YEARLY_PRODUCT_ID="careloop_premium_yearly"
```

Only `GEMINI_API_KEY` is secret. Do not add it to frontend code.

## Push Notifications

CareLoop supports web push through Firebase Cloud Messaging and native push through the Capacitor Push Notifications plugin.

Web push setup:

1. Open Firebase Console for `careloop-51109`.
2. Go to Project settings, then Cloud Messaging.
3. Under Web configuration or Web Push certificates, generate a key pair if one does not exist.
4. Copy the public key pair value into `.env.local`:
   ```bash
   VITE_FIREBASE_VAPID_KEY="YOUR_FIREBASE_WEB_PUSH_CERTIFICATE_KEY"
   ```
5. Rebuild and redeploy:
   ```bash
   npm run build
   firebase deploy --only hosting --project careloop-51109
   ```
6. Users must sign in, open `Family & Settings`, and click `Enable` under Device notifications. The browser will ask them to allow notifications.

What CareLoop sends:

- Newly assigned or reassigned tasks.
- Newly assigned appointments.
- AI family updates.
- Premium activation, downgrade, or billing-attention messages.

Native Android/iOS push status:

- Android project ID/package is `com.careloop.app`.
- `android/app/google-services.json` must be present.
- Android now declares `POST_NOTIFICATIONS` for Android 13+.
- After changing web or native notification code, run:
  ```bash
  npm run android:sync
  ```
- iOS still requires the final Apple Developer setup: Apple Developer account, iOS app registration, APNs key/certificate uploaded to Firebase, Xcode signing, and App Store Connect configuration.

## Free And Premium Plans

CareLoop Free is limited to 5 family tasks and 5 CareLoop Companion AI updates per day. CareLoop Premium removes those limits.

Premium prices:

- Monthly: $15 for 1 month.
- Half-year: $70 for 6 months.
- Yearly: $120 for 12 months.

### Apple iOS In-App Purchases

For the iOS App Store build, Premium buttons route to Apple in-app purchase product IDs instead of Stripe. Create matching auto-renewable subscriptions in App Store Connect:

```text
careloop_premium_monthly
careloop_premium_half_year
careloop_premium_yearly
```

The current repo prepares the Apple purchase path and prevents iOS from using Stripe checkout. A real App Store purchase still requires a native StoreKit bridge, such as a Capacitor StoreKit plugin or RevenueCat, plus an iOS build signed with your Apple Developer account. That final native step cannot be completed from Windows alone.

To let users pay without adding Stripe secrets to the frontend:

1. Create or log into your Stripe account.
2. Add the new account's public key as `VITE_STRIPE_PUBLISHABLE_KEY` in `.env.local`.
3. Create `.env.stripe.local` locally with `STRIPE_SECRET_KEY="sk_live_..."` for real payments, or `STRIPE_SECRET_KEY="sk_test_..."` for testing. Never put this key in React/Vite code.
4. Run `npm run stripe:create-payment-links`.
5. The script creates recurring Stripe Payment Links for the monthly, half-year, and yearly Premium prices, then updates `.env.local` with the public checkout URLs. Live secret keys create live checkout links; test secret keys create test checkout links.

For automatic premium activation after payment, CareLoop includes a trusted Firebase Function webhook named `stripeWebhook`. It updates `families/{familyId}.plan` to `premium` only after Stripe confirms checkout or subscription status. Do not let frontend code write billing fields directly.

To finish the Stripe webhook setup:

1. Make sure your Firebase project is on the Blaze pay-as-you-go plan. Cloud Functions with external webhook endpoints require billing to be enabled.
2. Store your live Stripe secret key:
   ```bash
   firebase functions:secrets:set STRIPE_SECRET_KEY --project careloop-51109
   ```
3. Deploy the function:
   ```bash
   firebase deploy --only functions:stripeWebhook --project careloop-51109
   ```
4. In Stripe Dashboard, create a webhook endpoint:
   ```text
   https://us-central1-careloop-51109.cloudfunctions.net/stripeWebhook
   ```
5. Subscribe it to these events:
   ```text
   checkout.session.completed
   customer.subscription.created
   customer.subscription.updated
   customer.subscription.deleted
   ```
6. Copy the webhook signing secret from Stripe. It starts with `whsec_`.
7. Store that webhook secret:
   ```bash
   firebase functions:secrets:set STRIPE_WEBHOOK_SECRET --project careloop-51109
   ```
8. Deploy the function again:
   ```bash
   firebase deploy --only functions:stripeWebhook --project careloop-51109
   ```

When a logged-in user clicks a Premium checkout button, CareLoop appends the family's Firestore ID as Stripe's `client_reference_id`. Stripe sends that value back to the webhook after checkout so the function knows which family document to upgrade.

## Privacy And Security Direction

- Billing information stays in Stripe. CareLoop only stores a minimal subscription status such as `plan`, `billingStatus`, and Stripe IDs needed for support.
- Firestore rules prevent client-side edits to billing fields.
- Family documents are readable only by family members. Join codes use minimal `familyInvites/{joinCode}` documents so signed-in users do not need broad access to all family records.
- CareLoop should avoid real medical data during demos. For production, prefer local-only storage for sensitive notes unless the family explicitly chooses cloud sync.

## Waitlist, Newsletter, And Brevo

The landing page includes:

- A waitlist popup.
- A newsletter signup section.
- A cookie accept/reject banner.
- Public contact/social links.

Waitlist and newsletter signups are stored in Firestore at `marketingSignups/{signupId}`. Rules allow public create-only writes with limited fields, and nobody can read the list from the frontend.

Brevo email sending is not called from the Vite frontend because the Brevo API key is secret. To send welcome emails later, use one of these safe options:

1. Use Brevo's hosted signup form and automation.
2. Use Firebase Functions or another trusted backend with `BREVO_API_KEY`.
3. Export Firestore signups and import them into Brevo manually.

The draft welcome email is in `docs/brevo-welcome-email-draft.md`.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Test The Workflow Locally

1. Click `Start coordinating care`.
2. Click `Don't have an account? Sign up`.
3. Create a fictional test account with email/password.
4. Create a family care circle.
5. Create the fictional older-adult profile shown during setup.
6. Add a caregiving task from `Care Hub` -> `Tasks`.
7. Edit, complete, and delete that task.
8. Add an appointment from `Care Hub` -> `Calendar`.
9. Sign out from `Family & Settings`.
10. Sign back in and confirm the task/appointment data persisted from Firestore.

To test another family member, create a second account and use the join code from `Family & Settings`.

## Production Build

```bash
npm run lint
npm run build
```

## Android App

The Android app is a Capacitor wrapper around the CareLoop web app.

Firebase Android app:

- Firebase project: `careloop-51109`
- Android package name: `com.careloop.app`
- Firebase config file location: `android/app/google-services.json`

Useful commands:

```bash
npm run android:sync
npm run android:open
npm run android:run
```

Before building an APK locally, install Android Studio and make sure Java/JDK is available through Android Studio or `JAVA_HOME`.

## Firebase Hosting

This project includes Firebase Hosting config. When you are ready to deploy manually:

```bash
firebase login
firebase use --add
npm run deploy:firebase
```

Do not deploy until your Firebase project has Authentication and Firestore enabled.
