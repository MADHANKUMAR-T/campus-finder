import { Link } from 'react-router-dom';
import { Building2, Shield, Users, CheckCircle2 } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="cf-card p-8 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <Building2 className="h-3.5 w-3.5" />
          About Campus Finder
        </div>
        <h1 className="mt-4 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Built to make campus recovery fast, fair, and private.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          Every semester, hundreds of laptops, water bottles, student IDs, calculators, and keys are
          misplaced across lecture halls, libraries, and dining commons. Campus Finder replaces
          scattered group chats and physical bulletin boards with one centralized, verified hub for
          students, faculty, and staff.
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <Shield className="h-6 w-6 text-blue-600" />
            <h2 className="mt-3 font-display text-base font-bold text-slate-900">
              College Email Gate
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Accounts are restricted to verified campus email domains to keep listings authentic.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <Users className="h-6 w-6 text-blue-600" />
            <h2 className="mt-3 font-display text-base font-bold text-slate-900">
              Community Moderation
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Users can flag suspicious posts, and campus administrators oversee claims and safety.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            <h2 className="mt-3 font-display text-base font-bold text-slate-900">
              End-to-End Tracking
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Track items from Lost or Found through Pending Verification, Claimed, and Returned.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/report-lost" className="cf-btn-primary">
            Report Lost Item
          </Link>
          <Link to="/upload-found" className="cf-btn-secondary">
            Upload Found Item
          </Link>
        </div>
      </div>
    </div>
  );
}
