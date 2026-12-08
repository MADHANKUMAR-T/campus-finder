import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Flag,
  Lock,
  MapPin,
  ShieldCheck,
  Tag,
  ImageOff,
  CheckCircle2,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDate } from '../lib/constants';
import { FoundItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { PageSkeleton } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';

export function FoundItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [item, setItem] = useState<FoundItem | null>(null);
  const [viewerContext, setViewerContext] = useState<{
    isOwner: boolean;
    hasVerifiedAccess: boolean;
    existingClaim: any;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImg, setActiveImg] = useState(0);

  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState('Suspicious or misleading listing');
  const [flagDetails, setFlagDetails] = useState('');
  const [flagging, setFlagging] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest<{ item: FoundItem; viewerContext: any }>(
          `/found-items/${id}`
        );
        if (!active) return;
        setItem(data.item);
        setViewerContext(data.viewerContext);
      } catch (err: any) {
        if (active) setError(err.message || 'Found item not found.');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleFlagSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFlagging(true);
    try {
      await apiRequest(`/found-items/${id}/flag`, {
        method: 'POST',
        body: JSON.stringify({ reason: flagReason, details: flagDetails }),
      });
      setFlagOpen(false);
      showToast({
        type: 'info',
        title: 'Report submitted',
        message: 'Campus administrators will review this listing.',
      });
    } catch (err: any) {
      showToast({ type: 'error', title: 'Could not submit report', message: err.message });
    } finally {
      setFlagging(false);
    }
  };

  if (loading) return <PageSkeleton />;
  if (error || !item) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="Item not found"
          description={error || 'This found item listing may have been removed.'}
          action={
            <Link to="/found-items" className="cf-btn-primary">
              Back to Found Items
            </Link>
          }
        />
      </div>
    );
  }

  const images = item.publicImages || [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/found-items"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Found Items
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="cf-card overflow-hidden">
            <div className="aspect-[4/3] bg-slate-100">
              {images[activeImg]?.url ? (
                <img
                  src={images[activeImg].url}
                  alt={item.itemName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-slate-400">
                  <ImageOff className="h-10 w-10" />
                  <span className="mt-2 text-xs">No public photo uploaded</span>
                </div>
              )}
            </div>
          </div>

          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => setActiveImg(idx)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImg === idx ? 'border-blue-600' : 'border-slate-200 opacity-75'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Public Details & Verification CTA */}
        <div className="lg:col-span-6 space-y-6">
          <div className="cf-card p-6 sm:p-7">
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

            <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.publicDescription}</p>

            <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 border border-slate-100">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-blue-600 shrink-0" />
                <span>
                  <strong className="font-semibold">Approximate Location:</strong>{' '}
                  {item.approximateLocation}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-blue-600 shrink-0" />
                <span>
                  <strong className="font-semibold">Date Found:</strong>{' '}
                  {formatDate(item.dateFound)}
                </span>
              </div>
            </div>

            {/* Privacy Gate Notice */}
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
                <div className="text-xs text-slate-600">
                  <p className="font-semibold text-slate-800">
                    Finder Contact &amp; Private Details Protected
                  </p>
                  <p className="mt-0.5">
                    Phone number, email, exact pickup spot, and private photos are hidden until you
                    answer the finder&apos;s three verification questions.
                  </p>
                </div>
              </div>
            </div>

            {/* Primary Action */}
            <div className="mt-6 space-y-3">
              {viewerContext?.isOwner ? (
                <Link to="/dashboard" className="cf-btn-navy w-full py-3">
                  You Uploaded This Item — Manage in Dashboard
                </Link>
              ) : ['Returned', 'Closed'].includes(item.status) ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  This item has already been marked as {item.status}.
                </div>
              ) : viewerContext?.hasVerifiedAccess ? (
                <Link
                  to={`/found-items/${item.id}/verify`}
                  className="cf-btn-primary w-full bg-emerald-600 hover:bg-emerald-700 py-3"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Ownership Verified — View Revealed Contact
                </Link>
              ) : (
                <Link to={`/found-items/${item.id}/verify`} className="cf-btn-primary w-full py-3">
                  <ShieldCheck className="h-4 w-4" />
                  Verify Ownership to Reveal Contact
                </Link>
              )}

              {user && !viewerContext?.isOwner && (
                <button
                  type="button"
                  onClick={() => setFlagOpen((p) => !p)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report suspicious listing
                </button>
              )}
            </div>

            {flagOpen && (
              <form
                onSubmit={handleFlagSubmit}
                className="mt-4 space-y-3 rounded-xl border border-rose-200 bg-rose-50/50 p-4"
              >
                <label className="cf-label text-xs">Reason for reporting</label>
                <input
                  type="text"
                  required
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  className="cf-input text-xs"
                />
                <textarea
                  rows={2}
                  value={flagDetails}
                  onChange={(e) => setFlagDetails(e.target.value)}
                  placeholder="Optional details for administrators..."
                  className="cf-input text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setFlagOpen(false)}
                    className="cf-btn-secondary py-1.5 px-3 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={flagging}
                    className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    {flagging ? 'Sending...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
