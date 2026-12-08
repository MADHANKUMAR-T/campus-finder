import { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Flag,
  CheckCircle2,
  Trash2,
  RotateCcw,
  Ban,
  BarChart3,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDate } from '../lib/constants';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { PageSkeleton } from '../components/Skeletons';

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'analytics' | 'items' | 'users' | 'moderation' | 'claims'>(
    'analytics'
  );
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [itemsData, setItemsData] = useState<{
    lostItems: any[];
    foundItems: any[];
    moderationReports: any[];
    claims: any[];
  } | null>(null);

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, uRes, iRes] = await Promise.all([
        apiRequest<{ analytics: any }>('/admin/analytics'),
        apiRequest<{ users: any[] }>('/admin/users'),
        apiRequest<any>('/admin/items'),
      ]);
      setAnalytics(aRes.analytics);
      setUsers(uRes.users);
      setItemsData(iRes);
    } catch (err: any) {
      showToast({ type: 'error', title: 'Admin load failed', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const handleToggleSuspend = async (userId: string, suspend: boolean) => {
    try {
      await apiRequest(`/admin/users/${userId}/suspend`, {
        method: 'PATCH',
        body: JSON.stringify({
          suspend,
          reason: suspend ? 'Suspended by campus administrator' : '',
        }),
      });
      showToast({ type: 'success', title: suspend ? 'User suspended' : 'User reinstated' });
      loadAdmin();
    } catch (err: any) {
      showToast({ type: 'error', title: 'Action failed', message: err.message });
    }
  };

  const handleModerateItem = async (
    type: 'lost' | 'found',
    id: string,
    action: 'remove' | 'restore' | 'unflag'
  ) => {
    try {
      await apiRequest(`/admin/items/${type}/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      showToast({ type: 'success', title: `Listing ${action}d` });
      loadAdmin();
    } catch (err: any) {
      showToast({ type: 'error', title: 'Moderation failed', message: err.message });
    }
  };

  const handleResolveReport = async (reportId: string, status: string) => {
    try {
      await apiRequest(`/admin/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast({ type: 'success', title: 'Moderation report updated' });
      loadAdmin();
    } catch (err: any) {
      showToast({ type: 'error', title: 'Update failed', message: err.message });
    }
  };

  if (loading || !analytics || !itemsData) return <PageSkeleton />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <ShieldCheck className="h-6 w-6 text-blue-400" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900">Admin Console</h1>
            <p className="text-sm text-slate-600">
              Campus moderation, user safety, claims oversight, and platform analytics.
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Registered Users', value: analytics.totalUsers, icon: <Users className="h-5 w-5 text-blue-600" /> },
          {
            label: 'Total Listings (L+F)',
            value: analytics.totalLost + analytics.totalFound,
            icon: <BarChart3 className="h-5 w-5 text-blue-600" />,
          },
          {
            label: 'Return Rate',
            value: `${analytics.returnRate}%`,
            icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
          },
          {
            label: 'Open Moderation Flags',
            value: analytics.openReports,
            icon: <Flag className="h-5 w-5 text-rose-600" />,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="cf-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {kpi.label}
              </span>
              {kpi.icon}
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-1">
        {[
          { id: 'analytics', label: 'Analytics' },
          { id: 'items', label: `All Listings (${itemsData.foundItems.length + itemsData.lostItems.length})` },
          { id: 'moderation', label: `Flagged Reports (${itemsData.moderationReports.length})` },
          { id: 'users', label: `Users (${users.length})` },
          { id: 'claims', label: `Claims (${itemsData.claims.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as any)}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t.id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'analytics' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="cf-card p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Found Items by Category
            </h2>
            <div className="space-y-3">
              {analytics.foundByCategory.map((row: any) => (
                <div key={row._id} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-slate-700">
                    <span>{row._id}</span>
                    <span>{row.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{
                        width: `${Math.min(100, Math.round((row.count / Math.max(1, analytics.totalFound)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="cf-card p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Verification &amp; Recovery Metrics
            </h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Total Claims</p>
                <p className="mt-1 font-display text-2xl font-bold text-slate-900">
                  {analytics.totalClaims}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Successful Verifications</p>
                <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
                  {analytics.verifiedCount} / {analytics.totalVerifications}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Items Returned</p>
                <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
                  {analytics.returnedFound}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Suspended Users</p>
                <p className="mt-1 font-display text-2xl font-bold text-rose-700">
                  {analytics.suspendedUsers}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'items' && (
        <div className="space-y-6">
          <div className="cf-card overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Found Item Listings</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Item</th>
                    <th className="px-6 py-3">Finder</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Flag</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {itemsData.foundItems.map((item) => (
                    <tr key={item.id} className={item.isRemoved ? 'bg-rose-50/40' : ''}>
                      <td className="px-6 py-3.5 font-medium text-slate-900">{item.itemName}</td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        {item.finderInfo?.name || '—'}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-6 py-3.5 text-xs">
                        {item.isFlagged ? (
                          <span className="font-semibold text-rose-600">Flagged</span>
                        ) : (
                          'Clean'
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-right space-x-2">
                        {item.isRemoved ? (
                          <button
                            type="button"
                            onClick={() => handleModerateItem('found', item.id, 'restore')}
                            className="cf-btn-secondary py-1 px-2.5 text-xs"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Restore
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleModerateItem('found', item.id, 'remove')}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="cf-card overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Lost Item Reports</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Item</th>
                    <th className="px-6 py-3">Reporter</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {itemsData.lostItems.map((item) => (
                    <tr key={item.id} className={item.isRemoved ? 'bg-rose-50/40' : ''}>
                      <td className="px-6 py-3.5 font-medium text-slate-900">{item.itemName}</td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">{item.reporter?.name}</td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        {item.isRemoved ? (
                          <button
                            type="button"
                            onClick={() => handleModerateItem('lost', item.id, 'restore')}
                            className="cf-btn-secondary py-1 px-2.5 text-xs"
                          >
                            Restore
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleModerateItem('lost', item.id, 'remove')}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Remove
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'moderation' && (
        <div className="space-y-4">
          {itemsData.moderationReports.map((rep) => (
            <div key={rep._id} className="cf-card p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase text-rose-600">
                  {rep.targetType} • {rep.status}
                </span>
                <h3 className="font-display text-base font-bold text-slate-900">{rep.reason}</h3>
                <p className="text-xs text-slate-600">
                  Reported by {rep.reporter?.name} • {formatDate(rep.createdAt)}
                </p>
                {rep.details && <p className="mt-1 text-xs text-slate-500">{rep.details}</p>}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleResolveReport(rep._id, 'action_taken')}
                  className="cf-btn-primary py-1.5 px-3 text-xs"
                >
                  Mark Action Taken
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveReport(rep._id, 'dismissed')}
                  className="cf-btn-secondary py-1.5 px-3 text-xs"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="cf-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">College Email</th>
                  <th className="px-6 py-3">Department</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-6 py-3.5 font-medium text-slate-900">{u.name}</td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">{u.email}</td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">{u.department || '—'}</td>
                    <td className="px-6 py-3.5 text-xs uppercase font-semibold">{u.role}</td>
                    <td className="px-6 py-3.5 text-xs">
                      {u.isSuspended ? (
                        <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700">
                          Suspended
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleToggleSuspend(u.id, !u.isSuspended)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {u.isSuspended ? 'Reinstate' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'claims' && (
        <div className="cf-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Item</th>
                  <th className="px-6 py-3">Claimant</th>
                  <th className="px-6 py-3">Finder</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itemsData.claims.map((c) => (
                  <tr key={c._id}>
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {c.foundItem?.itemName || '—'}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">{c.claimant?.name}</td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">{c.finder?.name}</td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500">
                      {formatDate(c.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
