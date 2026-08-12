import BrandLogo from './BrandLogo';

export default function TermsOfService() {
  const contactEmail = import.meta.env.VITE_CARELOOP_CONTACT_EMAIL || 'luna.xinyu.zhang@gmail.com';

  return (
    <main className="careloop-safe-screen bg-[#f8faf7] px-4 py-8 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <a href="/" className="inline-flex items-center gap-2" aria-label="CareLoop landing page">
          <BrandLogo className="h-12 w-12" wordmarkClassName="font-display text-2xl font-black tracking-normal text-slate-950" />
        </a>

        <article className="mt-8 rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-sm font-black uppercase tracking-normal text-teal-700">Terms</p>
          <h1 className="mt-3 font-display text-4xl font-black tracking-normal text-slate-950">CareLoop Terms of Service</h1>
          <p className="mt-3 text-sm font-semibold text-slate-500">Last updated: August 7, 2026</p>

          <div className="mt-8 space-y-7 text-sm leading-7 text-slate-700">
            <section>
              <h2 className="font-display text-xl font-black text-slate-950">Care Coordination Only</h2>
              <p className="mt-2">
                CareLoop helps families coordinate caregiving tasks, reminders, appointments, notes, and communication. CareLoop is not a medical provider, emergency service, or replacement for professional healthcare advice.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">Emergency and Medical Safety</h2>
              <p className="mt-2">
                Do not use CareLoop for emergencies. If someone may be in danger or needs urgent medical help, contact local emergency services or a trusted nearby person. Users are responsible for verifying medications, appointments, and health-related information with qualified professionals.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">AI Features</h2>
              <p className="mt-2">
                CareLoop AI features may summarize user-provided information and suggest or create non-medical coordination tasks. AI output can be incomplete or wrong, so users must review important details before relying on them.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">Subscriptions</h2>
              <p className="mt-2">
                CareLoop may offer a Free plan and a Premium subscription. Web subscriptions may be handled by Stripe. iOS subscriptions distributed through the App Store should use Apple In-App Purchase once configured in App Store Connect.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">Accounts and Family Access</h2>
              <p className="mt-2">
                Users are responsible for keeping account credentials and family invitation codes private. Only invite people who should have access to the care circle. Family owners may remove members from a care circle.
              </p>
            </section>

            <section>
              <h2 className="font-display text-xl font-black text-slate-950">Contact</h2>
              <p className="mt-2">
                Contact CareLoop at <a className="font-bold text-teal-800 underline" href={`mailto:${contactEmail}`}>{contactEmail}</a>.
              </p>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
