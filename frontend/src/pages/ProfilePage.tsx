import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MailCheck, ShieldAlert, UserCircle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [collegeId, setCollegeId] = useState(user?.collegeId || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [devVerifyUrl, setDevVerifyUrl] = useState('');

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = await apiRequest<{ user: any; message: string }>('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, collegeId, department, phone }),
      });
      setUser(data.user);
      showToast({ type: 'success', title: 'Profile updated', message: data.message });
    } catch (err: any) {
      showToast({ type: 'error', title: 'Update failed', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerify = async () => {
    try {
      const res = await apiRequest<{ message: string; devVerificationUrl?: string }>(
        '/auth/resend-verification',
        { method: 'POST' }
      );
      if (res.devVerificationUrl) setDevVerifyUrl(res.devVerificationUrl);
      showToast({ type: 'info', title: 'Verification link generated', message: res.message });
    } catch (err: any) {
      showToast({ type: 'error', title: 'Failed', message: err.message });
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white">
          <UserCircle className="h-7 w-7" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Campus Profile</h1>
          <p className="text-sm text-slate-600">{user.email}</p>
        </div>
      </div>

      {/* Email Verification Card */}
      <div className="cf-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {user.isEmailVerified ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          ) : (
            <ShieldAlert className="h-6 w-6 text-amber-600" />
          )}
          <div>
            <p className="text-sm font-bold text-slate-900">
              {user.isEmailVerified
                ? 'College Email Verified'
                : 'College Email Pending Verification'}
            </p>
            <p className="text-xs text-slate-500">
              {user.isEmailVerified
                ? 'Your campus identity badge is active.'
                : 'Verify your college email to complete your campus trust profile.'}
            </p>
          </div>
        </div>
        {!user.isEmailVerified && (
          <div className="flex items-center gap-2">
            {devVerifyUrl ? (
              <Link to={devVerifyUrl} className="cf-btn-primary text-xs py-2">
                <MailCheck className="h-4 w-4" />
                Click to Verify Email
              </Link>
            ) : (
              <button type="button" onClick={handleResendVerify} className="cf-btn-secondary text-xs">
                Generate Verification Link
              </button>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="cf-card p-6 sm:p-8 space-y-5">
        <h2 className="font-display text-lg font-bold text-slate-900">Personal Details</h2>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="cf-label">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="cf-input"
            />
          </div>
          <div>
            <label htmlFor="prof-id" className="cf-label">
              College ID
            </label>
            <input
              id="prof-id"
              type="text"
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              className="cf-input"
            />
          </div>
          <div>
            <label htmlFor="prof-dept" className="cf-label">
              Department
            </label>
            <input
              id="prof-dept"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="cf-input"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="cf-label">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="cf-input"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="cf-btn-primary">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
