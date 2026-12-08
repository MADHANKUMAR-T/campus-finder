import { Link } from 'react-router-dom';
import { ShieldCheck, Upload, KeyRound, CheckCircle2, Lock, Sparkles } from 'lucide-react';

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
          Verification-First Workflow
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
          How Campus Finder Works
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600">
          Unlike open message boards where anyone can claim an item or harvest phone numbers,
          Campus Finder protects every found item behind three server-verified ownership questions.
        </p>
      </div>

      <div className="mt-12 space-y-6">
        {[
          {
            icon: <Upload className="h-6 w-6 text-blue-600" />,
            step: 'Step 1 — Report or Upload',
            title: 'Describe the item & set three secret questions',
            text: 'Finders upload public photos, an approximate campus location, and three custom questions only the true owner would know (like a sticker inside a case, engraving, or specific contents). Answers are normalized and HMAC-hashed on our server.',
          },
          {
            icon: <KeyRound className="h-6 w-6 text-blue-600" />,
            step: 'Step 2 — Verify Ownership',
            title: 'Answer all three questions securely',
            text: 'When a student recognizes their belonging, they click "Verify Ownership to Reveal Contact." Attempts are rate-limited and locked temporarily after repeated failures. Failed attempts never reveal which specific answer was wrong.',
          },
          {
            icon: <CheckCircle2 className="h-6 w-6 text-emerald-600" />,
            step: 'Step 3 — Recover Your Belongings',
            text: 'Passing all three questions issues a short-lived server authorization grant that unlocks the finder’s contact info, exact pickup location, and private details. After pickup, both parties can confirm the item as Returned.',
            title: 'Unlock contact details & confirm return',
          },
        ].map((item) => (
          <div key={item.step} className="cf-card flex flex-col gap-4 p-6 sm:flex-row sm:items-start">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50">
              {item.icon}
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">{item.step}</p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-900">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <div className="cf-card p-6">
          <Lock className="h-6 w-6 text-slate-800" />
          <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
            Zero Public Contact Exposure
          </h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Public APIs strip phone numbers, emails, private images, and answer hashes before data
            ever reaches the browser.
          </p>
        </div>
        <div className="cf-card p-6">
          <Sparkles className="h-6 w-6 text-blue-600" />
          <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
            Automatic Smart Matching
          </h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Filing a lost item report automatically scores active found items using item name,
            category, campus building, date proximity, and description keywords.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link to="/found-items" className="cf-btn-primary">
          <ShieldCheck className="h-4 w-4" />
          Browse Found Items
        </Link>
        <Link to="/upload-found" className="cf-btn-secondary">
          Upload Found Item
        </Link>
      </div>
    </div>
  );
}
