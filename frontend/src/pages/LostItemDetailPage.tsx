import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Mail,
  MapPin,
  Phone,
  Tag,
  User,
  ImageOff,
  Lock,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDate } from '../lib/constants';
import { LostItem, SmartMatch } from '../types';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { PageSkeleton } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';
import { SmartMatchesPanel } from '../components/SmartMatchesPanel';

export function LostItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [item, setItem] = useState<LostItem | null>(null);
  const [matches, setMatches] = useState<SmartMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest<{ item: LostItem; matches: SmartMatch[] }>(
          `/lost-items/${id}`
        );
        if (!active) return;
        setItem(data.item);
        setMatches(data.matches || []);
      } catch (err: any) {
        if (active) setError(err.message || 'Lost item report not found.');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <PageSkeleton />;
  if (error || !item) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="Lost report not found"
          description={error || 'This lost item report may have been removed.'}
          action={
            <Link to="/lost-items" className="cf-btn-primary">
              Back to Lost Items
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <Link
        to="/lost-items"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Lost Items
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="cf-card overflow-hidden">
            <div className="aspect-[4/3] bg-slate-100">
              {item.images?.[0]?.url ? (
                <img
                  src={item.images[0].url}
                  alt={item.itemName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-slate-400">
                  <ImageOff className="h-10 w-10" />
                  <span className="mt-2 text-xs">No image attached</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="cf-card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                <Tag className="h-3.5 w-3.5" />
                {item.category}
              </span>
              <StatusBadge status={item.status} />
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              {item.itemName}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.description}</p>

            <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 border border-slate-100">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-blue-600" />
                <span>
                  <strong>Location Lost:</strong> {item.locationLost}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-blue-600" />
                <span>
                  <strong>Date Lost:</strong> {formatDate(item.dateLost)}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <User className="h-4 w-4 text-blue-600" />
                <span>
                  <strong>Reported By:</strong> {item.reporter.name}
                  {item.reporter.department ? ` (${item.reporter.department})` : ''}
                </span>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-slate-200 p-4">
              <h2 className="text-sm font-bold text-slate-900">Reporter Contact</h2>
              {user && item.contactInfo ? (
                <div className="mt-3 flex flex-wrap gap-3">
                  {item.contactInfo.email && (
                    <a
                      href={`mailto:${item.contactInfo.email}`}
                      className="cf-btn-secondary text-xs py-2"
                    >
                      <Mail className="h-3.5 w-3.5 text-blue-600" />
                      {item.contactInfo.email}
                    </a>
                  )}
                  {item.contactInfo.phone && (
                    <a
                      href={`tel:${item.contactInfo.phone}`}
                      className="cf-btn-secondary text-xs py-2"
                    >
                      <Phone className="h-3.5 w-3.5 text-blue-600" />
                      {item.contactInfo.phone}
                    </a>
                  )}
                </div>
              ) : (
                <div className="mt-2 flex items-center justify-between gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5" />
                    Log in with your college email to view reporter contact details.
                  </span>
                  <Link to="/login" className="font-semibold text-blue-600 hover:underline">
                    Login
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <SmartMatchesPanel matches={matches} heading="Potential Found Item Matches" />
    </div>
  );
}
