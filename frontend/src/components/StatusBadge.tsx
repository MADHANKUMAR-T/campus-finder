import { ItemStatus } from '../types';

const STATUS_STYLES: Record<string, string> = {
  Lost: 'bg-rose-50 text-rose-700 border-rose-200',
  Found: 'bg-blue-50 text-blue-700 border-blue-200',
  'Pending Verification': 'bg-amber-50 text-amber-700 border-amber-200',
  Claimed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Returned: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-600 border-slate-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function StatusBadge({ status }: { status: ItemStatus | string }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
}
