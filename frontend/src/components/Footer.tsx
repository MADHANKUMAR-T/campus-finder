import { Link } from 'react-router-dom';
import { Compass, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Compass className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-bold text-white">
                Campus<span className="text-blue-400">Finder</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              A secure, verified Lost &amp; Found platform built for college students, faculty, and
              campus staff to reunite belongings safely without exposing personal contact details.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              3-Question Server-Verified Ownership Protection
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/found-items" className="hover:text-white transition">
                  Browse Found Items
                </Link>
              </li>
              <li>
                <Link to="/lost-items" className="hover:text-white transition">
                  Browse Lost Reports
                </Link>
              </li>
              <li>
                <Link to="/upload-found" className="hover:text-white transition">
                  Upload Found Item
                </Link>
              </li>
              <li>
                <Link to="/report-lost" className="hover:text-white transition">
                  Report Lost Item
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Resources</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/how-it-works" className="hover:text-white transition">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition">
                  About Campus Finder
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-white transition">
                  User Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Campus Finder. Built for campus communities.</p>
          <p>Privacy-first ownership verification • Verified college emails</p>
        </div>
      </div>
    </footer>
  );
}
