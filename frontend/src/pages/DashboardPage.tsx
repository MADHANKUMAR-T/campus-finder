import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Edit3,
  FileSearch,
  PackageCheck,
  PlusCircle,
  Trash2,
  Upload,
  Clock,
  Check,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { CAMPUS_LOCATIONS, ITEM_STATUSES, formatDate } from '../lib/constants';
import { ClaimRecord, FoundItem, LostItem, NotificationItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { PageSkeleton } from '../components/Skeletons';

interface DashboardData {
  summary: {
    lostReported: number;
    foundUploaded: number;
    itemsReturned: number;
    pendingClaims: number;
    unreadNotifications: number;
  };
  myLostItems: LostItem[];
  myFoundItems: FoundItem[];
  myClaims: ClaimRecord[];
  receivedClaims: ClaimRecord[];
  notifications: NotificationItem[];
  recentActivity: any[];
}

export function DashboardPage({ defaultTab = 'overview' }: { defaultTab?: string }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<string>(defaultTab);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'lost' | 'found';
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [editTarget, setEditTarget] = useState<{
    type: 'lost' | 'found';
    id: string;
    itemName: string;
    description: string;
    location: string;
  } | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<DashboardData>('/dashboard');
      setData(res);
    } catch (err: any) {
      showToast({ type: 'error', title: 'Error loading dashboard', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleStatusChange = async (type: 'lost' | 'found', id: string, status: string) => {
    try {
      await apiRequest(`/${type}-items/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast({ type: 'success', title: `Status updated to ${status}` });
      await loadDashboard();
    } catch (err: any) {
      showToast({ type: 'error', title: 'Status update failed', message: err.message });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/${deleteTarget.type}-items/${deleteTarget.id}`, { method: 'DELETE' });
      showToast({ type: 'success', title: 'Listing deleted' });
      setDeleteTarget(null);
      await loadDashboard();
    } catch (err: any) {
      showToast({ type: 'error', title: 'Delete failed', message: err.message });
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      const endpoint =
        editTarget.type === 'lost'
          ? `/lost-items/${editTarget.id}`
          : `/found-items/${editTarget.id}`;
      const body =
        editTarget.type === 'lost'
          ? {
              itemName: editTarget.itemName,
              description: editTarget.description,
              locationLost: editTarget.location,
            }
          : {
              itemName: editTarget.itemName,
              publicDescription: editTarget.description,
              approximateLocation: editTarget.location,
            };

      await apiRequest(endpoint, { method: 'PUT', body: JSON.stringify(body) });
      showToast({ type: 'success', title: 'Report updated' });
      setEditTarget(null);
      await loadDashboard();
    } catch (err: any) {
      showToast({ type: 'error', title: 'Update failed', message: err.message });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmReturn = async (claimId: string) => {
    try {
      await apiRequest(`/claims/${claimId}/confirm-return`, { method: 'POST' });
      showToast({
        type: 'success',
        title: 'Item marked as Returned!',
        message: 'Both parties have been notified.',
      });
      await loadDashboard();
    } catch (err: any) {
      showToast({ type: 'error', title: 'Action failed', message: err.message });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      await loadDashboard();
    } catch {
      // ignore
    }
  };

  if (loading || !data) return <PageSkeleton />;

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'reports', label: `My Lost Reports (${data.myLostItems.length})` },
    { id: 'found', label: `My Found Items (${data.myFoundItems.length})` },
    {
      id: 'claims',
      label: `Claims (${data.myClaims.length + data.receivedClaims.length})`,
    },
    {
      id: 'notifications',
      label: `Notifications (${data.summary.unreadNotifications})`,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your lost reports, found uploads, ownership claims, and notifications.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/report-lost" className="cf-btn-secondary">
            <PlusCircle className="h-4 w-4 text-blue-600" />
            Report Lost
          </Link>
          <Link to="/upload-found" className="cf-btn-primary">
            <Upload className="h-4 w-4" />
            Upload Found
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Lost Items Reported',
            value: data.summary.lostReported,
            icon: <FileSearch className="h-5 w-5 text-blue-600" />,
          },
          {
            label: 'Found Items Uploaded',
            value: data.summary.foundUploaded,
            icon: <Upload className="h-5 w-5 text-blue-600" />,
          },
          {
            label: 'Items Returned',
            value: data.summary.itemsReturned,
            icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
          },
          {
            label: 'Pending Claims',
            value: data.summary.pendingClaims,
            icon: <Clock className="h-5 w-5 text-amber-600" />,
          },
        ].map((card) => (
          <div key={card.label} className="cf-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {card.label}
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50">
                {card.icon}
              </div>
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t.id
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview / Lost / Found */}
      {(tab === 'overview' || tab === 'reports') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900">My Lost Reports</h2>
            <Link to="/report-lost" className="text-sm font-semibold text-blue-600 hover:underline">
              + New Lost Report
            </Link>
          </div>
          {data.myLostItems.length === 0 ? (
            <EmptyState
              title="No lost reports yet"
              description="If you misplace something on campus, report it to get smart matching alerts."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {data.myLostItems.map((item) => (
                <div key={item.id} className="cf-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-blue-600">{item.category}</span>
                      <Link
                        to={`/lost-items/${item.id}`}
                        className="block font-display text-lg font-bold text-slate-900 hover:text-blue-600"
                      >
                        {item.itemName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {item.locationLost} • {formatDate(item.dateLost)}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="line-clamp-2 text-sm text-slate-600">{item.description}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <select
                      value={item.status}
                      onChange={(e) => handleStatusChange('lost', item.id, e.target.value)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                      aria-label={`Status for ${item.itemName}`}
                    >
                      {ITEM_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setEditTarget({
                            type: 'lost',
                            id: item.id,
                            itemName: item.itemName,
                            description: item.description,
                            location: item.locationLost,
                          })
                        }
                        className="cf-btn-secondary py-1.5 px-3 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({ type: 'lost', id: item.id, name: item.itemName })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {(tab === 'overview' || tab === 'found') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900">My Found Items</h2>
            <Link
              to="/upload-found"
              className="text-sm font-semibold text-blue-600 hover:underline"
            >
              + Upload Found Item
            </Link>
          </div>
          {data.myFoundItems.length === 0 ? (
            <EmptyState
              title="No found items uploaded yet"
              description="Found a misplaced item on campus? Upload it with three verification questions."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {data.myFoundItems.map((item) => (
                <div key={item.id} className="cf-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-blue-600">{item.category}</span>
                      <Link
                        to={`/found-items/${item.id}`}
                        className="block font-display text-lg font-bold text-slate-900 hover:text-blue-600"
                      >
                        {item.itemName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {item.approximateLocation} • {formatDate(item.dateFound)}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="line-clamp-2 text-sm text-slate-600">{item.publicDescription}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <select
                      value={item.status}
                      onChange={(e) => handleStatusChange('found', item.id, e.target.value)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                      aria-label={`Status for ${item.itemName}`}
                    >
                      {ITEM_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setEditTarget({
                            type: 'found',
                            id: item.id,
                            itemName: item.itemName,
                            description: item.publicDescription,
                            location: item.approximateLocation,
                          })
                        }
                        className="cf-btn-secondary py-1.5 px-3 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({ type: 'found', id: item.id, name: item.itemName })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {(tab === 'overview' || tab === 'claims') && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Claims &amp; Return Confirmations
          </h2>

          {data.receivedClaims.length === 0 && data.myClaims.length === 0 ? (
            <EmptyState
              title="No active or past claims"
              description="Verified ownership claims appear here so finders and owners can confirm item returns."
              icon={<PackageCheck className="h-7 w-7" />}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {data.receivedClaims.map((claim) => (
                <div key={claim._id} className="cf-card p-5 space-y-3 border-blue-200/70">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      Claim on Your Found Item
                    </span>
                    <StatusBadge status={claim.status} />
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {claim.foundItem?.itemName}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Claimant: <strong>{claim.claimant?.name}</strong> ({claim.claimant?.email})
                  </p>
                  {claim.message && (
                    <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                      &ldquo;{claim.message}&rdquo;
                    </p>
                  )}
                  {claim.status !== 'Returned' && (
                    <button
                      type="button"
                      onClick={() => handleConfirmReturn(claim._id)}
                      className="cf-btn-primary bg-emerald-600 hover:bg-emerald-700 py-2 text-xs"
                    >
                      <Check className="h-4 w-4" />
                      Confirm Item Returned
                    </button>
                  )}
                </div>
              ))}

              {data.myClaims.map((claim) => (
                <div key={claim._id} className="cf-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Your Submitted Claim
                    </span>
                    <StatusBadge status={claim.status} />
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {claim.foundItem?.itemName}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Finder: <strong>{claim.finder?.name}</strong> •{' '}
                    {claim.foundItem?.approximateLocation}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/found-items/${claim.foundItem?._id}/verify`}
                      className="cf-btn-secondary py-1.5 px-3 text-xs"
                    >
                      View Contact Details
                    </Link>
                    {claim.status !== 'Returned' && (
                      <button
                        type="button"
                        onClick={() => handleConfirmReturn(claim._id)}
                        className="cf-btn-primary bg-emerald-600 hover:bg-emerald-700 py-1.5 px-3 text-xs"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Confirm Received &amp; Returned
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {(tab === 'overview' || tab === 'notifications') && (
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="cf-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                <Bell className="h-5 w-5 text-blue-600" />
                Notifications
              </h2>
              {data.summary.unreadNotifications > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Mark all read
                </button>
              )}
            </div>
            {data.notifications.length === 0 ? (
              <p className="text-sm text-slate-500">No notifications yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {data.notifications.slice(0, 8).map((n) => (
                  <li
                    key={n._id}
                    className={`rounded-xl border p-3.5 text-sm ${
                      n.isRead
                        ? 'border-slate-100 bg-white text-slate-600'
                        : 'border-blue-200 bg-blue-50/60 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold">{n.title}</p>
                      <span className="text-[11px] text-slate-400">{formatDate(n.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-xs">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="cf-card p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Recent Verification Activity
            </h2>
            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-slate-500">No verification attempts recorded yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {data.recentActivity.map((act) => (
                  <li
                    key={act._id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {act.foundItem?.itemName || 'Found Item'}
                      </p>
                      <p className="text-slate-500">
                        Attempts: {act.attemptCount} • {formatDate(act.updatedAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                        act.status === 'verified'
                          ? 'bg-emerald-50 text-emerald-700'
                          : act.status === 'locked'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {act.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* Edit Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-elevated space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">Edit Report</h3>
            <div>
              <label className="cf-label">Item Name</label>
              <input
                type="text"
                required
                value={editTarget.itemName}
                onChange={(e) => setEditTarget({ ...editTarget, itemName: e.target.value })}
                className="cf-input"
              />
            </div>
            <div>
              <label className="cf-label">Campus Location</label>
              <select
                value={editTarget.location}
                onChange={(e) => setEditTarget({ ...editTarget, location: e.target.value })}
                className="cf-input"
              >
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="cf-label">Description</label>
              <textarea
                rows={3}
                required
                value={editTarget.description}
                onChange={(e) => setEditTarget({ ...editTarget, description: e.target.value })}
                className="cf-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="cf-btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={savingEdit} className="cf-btn-primary">
                {savingEdit ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Listing"
        description={`Are you sure you want to permanently delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
