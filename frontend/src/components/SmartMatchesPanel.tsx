import { Link } from 'react-router-dom';
import { Sparkles, MapPin, Calendar, ArrowRight, ShieldAlert } from 'lucide-react';
import { SmartMatch } from '../types';
import { formatDate } from '../lib/constants';
import { StatusBadge } from './StatusBadge';

export function SmartMatchesPanel({
  matches,
  heading = 'You may have found your item!',
}: {
  matches: SmartMatch[];
  heading?: string;
}) {
  if (!matches || matches.length === 0) return null;

  return (
    <section className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/90 to-white p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">{heading}</h3>
            <p className="text-xs text-slate-600">
              Matched by name, category, campus location, date, and description keywords.
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 border border-slate-200">
          <ShieldAlert className="h-3.5 w-3.5 text-blue-600" />
          Verification still required to reveal contact
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {matches.map(({ score, matchLevel, reasons, foundItem }) => (
          <div
            key={foundItem.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                  {score}% • {matchLevel}
                </span>
                <StatusBadge status={foundItem.status} />
              </div>

              <h4 className="mt-2.5 font-display text-base font-bold text-slate-900">
                {foundItem.itemName}
              </h4>
              <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                {foundItem.publicDescription}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {reasons.map((r) => (
                  <span
                    key={r}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  <span>{foundItem.approximateLocation}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  <span>{formatDate(foundItem.dateFound)}</span>
                </div>
              </div>
              <Link
                to={`/found-items/${foundItem.id}`}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition"
              >
                Inspect &amp; Verify
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
