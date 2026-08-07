import BrandLogo from './BrandLogo';

export default function PrivacyPolicy() {
  const contactEmail = import.meta.env.VITE_CARELOOP_CONTACT_EMAIL || 'luna.xinyu.zhang@gmail.com';

  return (
    <main className="min-h-screen bg-[#f8faf7] px-4 py-8 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <a href="/" className="inline-flex items-center gap-2" aria-label="CareLoop landing page">
          <BrandLogo className="h-12 w-12" wordmarkClassName="font-display text-2xl font-black tracking-normal text-slate-950" />
        </a>

        <article className="mt-8 rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-sm font-black uppercase tracking-normal text-teal-700">Privacy Policy</p>
          <h1 className="mt-3 font-display text-4xl font-black tracking-normal text-slate-950">CareLoop Privacy Policy</h1>
          <p className="mt-3 text-sm font-semibold text-slate-500">Last updated: August 7, 2026</p>

          <div className="mt-8 space-y-7 text-sm leading-7 text-slate-700">
            <section>
              <h2 className="font-display text-xl font-black text-slate-950">What CareLoop Collects</h2>
              <p className="mt-2">
                CareLoop may collect account information, family care circle information, tasks, appointments, medication reminders, family notes, elder profile information, AI check-in summaries, notification tokens, newsletter or waitlist signups, and Premium subscription status.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">Why We Use Information</h2>
              <p className="mt-2">
                We use this information to provide the CareLoop app, coordinate care among authorized family members, create reminders and tasks, process AI-assisted summaries when enabled, send requested notifications, manage subscriptions, prevent abuse, and respond to support or deletion requests.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">AI Processing</h2>
              <p className="mt-2">
                CareLoop AI features are intended for non-emergency caregiving coordination. AI may help summarize check-ins, suggest tasks, and organize family updates. CareLoop does not diagnose medical conditions, change medication, replace clinicians, or guarantee caregiver response. Before sending personal information to a third-party AI provider, CareLoop should ask for clear consent inside the app.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">Who Can See Care Information</h2>
              <p className="mt-2">
                Care circle information is intended only for signed-in family members who have joined that care circle. Complete AI conversation transcripts should not be shared with the whole family by default; short useful summaries, tasks, appointments, and important alerts may be shared for coordination.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">Third-Party Services</h2>
              <p className="mt-2">
                CareLoop currently uses Firebase for authentication, database, hosting, cloud functions, and notifications. Stripe is used for Premium billing. Email signup information may be exported to an email provider such as Brevo if you sign up for updates. These providers process information according to their own terms and privacy practices.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">Retention, Correction, and Deletion</h2>
              <p className="mt-2">
                You can request correction or deletion of stored CareLoop information. Inside CareLoop, signed-in users can initiate account deletion from Family & Settings. Deleting an account removes that user profile, notification tokens, and membership data. If a user is the only member of a care circle, the associated family data is also deleted.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">Notifications and Consent</h2>
              <p className="mt-2">
                CareLoop only sends device notifications after a user grants permission. Notifications should avoid sensitive medical details and should direct users back into CareLoop for private information. Users can remove notification access in app settings or device/browser settings.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">Contact</h2>
              <p className="mt-2">
                For privacy questions, correction requests, deletion requests, or consent questions, contact CareLoop at <a className="font-bold text-teal-800 underline" href={`mailto:${contactEmail}`}>{contactEmail}</a>.
              </p>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
