import BrandLogo from './BrandLogo';
import { applePrivacyPolicyHtml } from '../content/applePrivacyPolicyHtml';

export default function PrivacyPolicy() {
  return (
    <main className="careloop-safe-screen bg-[#f8faf7] px-4 py-8 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <a href="/" className="inline-flex items-center gap-2" aria-label="CareLoop landing page">
          <BrandLogo className="h-12 w-12" wordmarkClassName="font-display text-2xl font-black tracking-normal text-slate-950" />
        </a>

        <article
          className="mt-8 rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8 [&_a]:underline [&_h1]:my-2 [&_h2]:my-3 [&_h3]:my-2 [&_li]:ml-5 [&_ul]:list-disc"
          dangerouslySetInnerHTML={{ __html: applePrivacyPolicyHtml }}
        />
      </div>
    </main>
  );
}
