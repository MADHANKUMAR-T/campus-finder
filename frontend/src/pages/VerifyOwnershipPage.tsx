import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  PackageCheck,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { apiRequest } from '../lib/api';
import { FoundItem, RevealedFoundItem, VerificationQuestionPrompt } from '../types';
import { useToast } from '../context/ToastContext';
import { PageSkeleton } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';

export function VerifyOwnershipPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [item, setItem] = useState<FoundItem | null>(null);
  const [questions, setQuestions] = useState<VerificationQuestionPrompt[]>([]);
  const [answers, setAnswers] = useState<[string, string, string]>(['', '', '']);
  const [verificationState, setVerificationState] = useState<{
    status: string;
    attemptsRemaining: number;
    maxAttempts: number;
    lockedUntil: string | null;
    hasActiveGrant: boolean;
  } | null>(null);

  const [revealedItem, setRevealedItem] = useState<RevealedFoundItem | null>(null);
  const [grantToken, setGrantToken] = useState<string>('');
  const [claimMessage, setClaimMessage] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimSubmitted, setClaimSubmitted] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      setLoadError('');
      try {
        const session = await apiRequest<{
          item: FoundItem;
          questions: VerificationQuestionPrompt[];
          verificationState: any;
        }>(`/found-items/${id}/verify`);

        if (!active) return;
        setItem(session.item);
        setQuestions(session.questions);
        setVerificationState(session.verificationState);

        if (session.verificationState?.hasActiveGrant) {
          const revealed = await apiRequest<{ revealedItem: RevealedFoundItem }>(
            `/found-items/${id}/reveal`
          );
          if (active) setRevealedItem(revealed.revealedItem);
        }
      } catch (err: any) {
        if (active) setLoadError(err.message || 'Could not load verification session.');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) init();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmitAnswers = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (answers.some((a) => !a.trim())) {
      setErrorMessage('Please answer all three verification questions.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        verified: boolean;
        grantToken: string;
        revealedItem: RevealedFoundItem;
      }>(`/found-items/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });

      setGrantToken(res.grantToken);
      setRevealedItem(res.revealedItem);
      showToast({
        type: 'success',
        title: 'Ownership Verified!',
        message: 'Finder contact information and additional item details are now unlocked.',
      });
    } catch (err: any) {
      setErrorMessage(
        err.data?.message || err.message || 'Your answers could not be verified. Please try again.'
      );
      if (err.data) {
        setVerificationState((prev) =>
          prev
            ? {
                ...prev,
                attemptsRemaining: err.data.attemptsRemaining ?? prev.attemptsRemaining,
                lockedUntil: err.data.lockedUntil ?? prev.lockedUntil,
                status: err.data.locked ? 'locked' : prev.status,
              }
            : prev
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaiming(true);
    try {
      await apiRequest('/claims', {
        method: 'POST',
        headers: grantToken ? { 'x-verification-grant': grantToken } : {},
        body: JSON.stringify({
          foundItemId: id,
          message: claimMessage,
        }),
      });
      setClaimSubmitted(true);
      showToast({
        type: 'success',
        title: 'Item Claimed!',
        message: 'The finder has been notified. Coordinate pickup using their contact info.',
      });
    } catch (err: any) {
      showToast({ type: 'error', title: 'Claim failed', message: err.message });
    } finally {
      setClaiming(false);
    }
  };

  if (loading) return <PageSkeleton />;
  if (loadError || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Verification Unavailable"
          description={loadError || 'Unable to open verification flow.'}
          action={
            <Link to={`/found-items/${id}`} className="cf-btn-primary">
              Back to Item Details
            </Link>
          }
        />
      </div>
    );
  }

  const isLocked =
    verificationState?.status === 'locked' &&
    verificationState?.lockedUntil &&
    new Date(verificationState.lockedUntil).getTime() > Date.now();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to={`/found-items/${item.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {item.itemName}
      </Link>

      {/* Item Context Banner */}
      <div className="cf-card mt-5 flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            {item.category} • {item.approximateLocation}
          </span>
          <h1 className="mt-0.5 font-display text-xl font-bold text-slate-900">{item.itemName}</h1>
        </div>
        <StatusBadge status={revealedItem?.status || item.status} />
      </div>

      {/* Verified Success View */}
      {revealedItem ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mt-6 space-y-6"
        >
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-6 sm:p-8 shadow-card">
            <div className="flex flex-col items-center text-center sm:flex-row sm:text-left sm:items-start gap-4">
              <motion.div
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm"
              >
                <CheckCircle2 className="h-8 w-8" />
              </motion.div>
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800">
                  <Sparkles className="h-3.5 w-3.5" />
                  Server-Side Verification Passed
                </div>
                <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
                  Ownership Confirmed!
                </h2>
                <p className="mt-1 text-sm text-slate-700">
                  Finder contact information and additional item details have been unlocked for your
                  account.
                </p>
              </div>
            </div>
          </div>

          {/* Revealed Finder Contact Card */}
          <div className="cf-card p-6 sm:p-8 space-y-5">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Finder Contact Information
            </h3>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                <p className="text-xs font-medium text-slate-500">Finder Name</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {revealedItem.finderContact.finderName}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                <p className="text-xs font-medium text-slate-500">Phone Number</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {revealedItem.finderContact.contactPhone}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                <p className="text-xs font-medium text-slate-500">Email Address</p>
                <p className="mt-1 truncate font-semibold text-slate-900">
                  {revealedItem.finderContact.contactEmail}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={`mailto:${revealedItem.finderContact.contactEmail}?subject=${encodeURIComponent(
                  `Campus Finder: Claiming "${revealedItem.itemName}"`
                )}`}
                className="cf-btn-primary"
              >
                <Mail className="h-4 w-4" />
                Contact via Email
              </a>
              <a
                href={`tel:${revealedItem.finderContact.contactPhone}`}
                className="cf-btn-navy"
              >
                <Phone className="h-4 w-4" />
                Call Finder
              </a>
            </div>

            {(revealedItem.exactLocation || revealedItem.additionalDetails) && (
              <div className="space-y-3 border-t border-slate-100 pt-5">
                <h4 className="font-display text-sm font-bold text-slate-900">
                  Additional Item &amp; Pickup Details
                </h4>
                {revealedItem.exactLocation && (
                  <p className="flex items-center gap-2 text-sm text-slate-700">
                    <MapPin className="h-4 w-4 text-blue-600 shrink-0" />
                    <span>
                      <strong>Exact Location:</strong> {revealedItem.exactLocation}
                    </span>
                  </p>
                )}
                {revealedItem.additionalDetails && (
                  <p className="rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700 border border-slate-100">
                    {revealedItem.additionalDetails}
                  </p>
                )}
              </div>
            )}

            {revealedItem.privateImages?.length > 0 && (
              <div className="border-t border-slate-100 pt-5">
                <h4 className="font-display text-sm font-bold text-slate-900 mb-3">
                  Private Verification Photos
                </h4>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {revealedItem.privateImages.map((img) => (
                    <img
                      key={img.url}
                      src={img.url}
                      alt="Private item detail"
                      className="aspect-square rounded-xl object-cover border border-slate-200"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Claim Item Card */}
          <div className="cf-card p-6 sm:p-8">
            {claimSubmitted ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-emerald-700">
                    Claim Recorded!
                  </h3>
                  <p className="text-sm text-slate-600">
                    Track your pickup and confirm return from your dashboard once you receive your
                    belonging.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="cf-btn-primary"
                >
                  Open Dashboard
                </button>
              </div>
            ) : (
              <form onSubmit={handleClaimItem} className="space-y-4">
                <div className="flex items-center gap-2">
                  <PackageCheck className="h-5 w-5 text-blue-600" />
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Claim This Item
                  </h3>
                </div>
                <p className="text-sm text-slate-600">
                  Send an optional pickup note and officially mark this item as claimed so other
                  users know it&apos;s being returned.
                </p>
                <textarea
                  rows={2}
                  value={claimMessage}
                  onChange={(e) => setClaimMessage(e.target.value)}
                  placeholder="Optional note for the finder (e.g., 'I can meet at the Main Library front desk at 3 PM')..."
                  className="cf-input"
                />
                <button type="submit" disabled={claiming} className="cf-btn-primary">
                  <CheckCircle2 className="h-4 w-4" />
                  {claiming ? 'Submitting Claim...' : 'Claim Item'}
                </button>
              </form>
            )}
          </div>
        </motion.div>
      ) : (
        /* Verification Questions Form */
        <form onSubmit={handleSubmitAnswers} className="cf-card mt-6 p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Verify Ownership
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Answer all three questions provided by the finder. All three answers must match to
                reveal contact information.
              </p>
            </div>
          </div>

          {verificationState && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600 border border-slate-200">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Lock className="h-3.5 w-3.5 text-slate-500" />
                Rate-limited server verification
              </span>
              <span>
                Attempts remaining:{' '}
                <strong className="text-slate-900">
                  {verificationState.attemptsRemaining} / {verificationState.maxAttempts}
                </strong>
              </span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {isLocked ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              Verification for this item is temporarily locked due to repeated unsuccessful
              attempts. Please try again later.
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div key={q.id} className="space-y-1.5">
                  <label htmlFor={`answer-${idx}`} className="cf-label">
                    Question {idx + 1}: {q.prompt}
                  </label>
                  <input
                    id={`answer-${idx}`}
                    type="text"
                    required
                    value={answers[idx]}
                    onChange={(e) => {
                      const next: [string, string, string] = [...answers] as [
                        string,
                        string,
                        string,
                      ];
                      next[idx] = e.target.value;
                      setAnswers(next);
                    }}
                    placeholder="Enter your answer..."
                    className="cf-input"
                  />
                </div>
              ))}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="cf-btn-primary w-full py-3"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {submitting ? 'Verifying Answers...' : 'Submit Answers & Verify'}
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
