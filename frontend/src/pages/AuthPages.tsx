import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Compass,
  Mail,
  Lock,
  User as UserIcon,
  CheckCircle2,
  AlertCircle,
  KeyRound,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast({ type: 'success', title: `Welcome back, ${user.name}!` });
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="cf-card p-7 sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Sign In</h1>
            <p className="text-xs text-slate-500">Access your Campus Finder account</p>
          </div>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="cf-label">
              College Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.edu"
                className="cf-input pl-10"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="cf-label">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="cf-input pl-10"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="cf-btn-primary w-full py-2.5">
            {submitting ? 'Signing In...' : 'Login'}
          </button>
        </form>

        {/* Demo credentials helper for quick local evaluation */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">Demo Seeded Accounts:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('alex.rivera@campus.edu');
                setPassword('Student123!');
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:border-blue-300"
            >
              Student Demo
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('priya.patel@campus.edu');
                setPassword('Student123!');
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:border-blue-300"
            >
              Student 2 Demo
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@campus.edu');
                setPassword('AdminPass123!');
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-blue-700 hover:border-blue-300"
            >
              Admin Demo
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-slate-600">
          New to Campus Finder?{' '}
          <Link to="/signup" className="font-semibold text-blue-600 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function SignupPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [collegeId, setCollegeId] = useState('');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [devVerifyUrl, setDevVerifyUrl] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({ name, email, password, collegeId, department, phone });
      showToast({
        type: 'success',
        title: 'Account created!',
        message: res.message,
      });
      if (res.devVerificationUrl) {
        setDevVerifyUrl(res.devVerificationUrl);
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (devVerifyUrl) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="cf-card p-7 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Account Created!</h1>
          <p className="text-sm text-slate-600">
            Development email mode is active (no external SMTP configured). Click below to complete
            college email verification:
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <Link to={devVerifyUrl} className="cf-btn-primary w-full">
              Verify College Email Now
            </Link>
            <Link to="/dashboard" className="cf-btn-secondary w-full">
              Continue to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="cf-card p-7 sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <UserIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Create Campus Account</h1>
            <p className="text-xs text-slate-500">
              Requires a valid college email (.edu, .ac.in, .ac.uk, campus.edu)
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-name" className="cf-label">
                Full Name *
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Taylor"
                className="cf-input"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="cf-label">
                College Email *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jtaylor@university.edu"
                className="cf-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="reg-college-id" className="cf-label">
                College ID
              </label>
              <input
                id="reg-college-id"
                type="text"
                value={collegeId}
                onChange={(e) => setCollegeId(e.target.value)}
                placeholder="CS-2026-019"
                className="cf-input"
              />
            </div>
            <div>
              <label htmlFor="reg-dept" className="cf-label">
                Department
              </label>
              <input
                id="reg-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Computer Science"
                className="cf-input"
              />
            </div>
            <div>
              <label htmlFor="reg-phone" className="cf-label">
                Phone
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 234-5678"
                className="cf-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="cf-label">
                Password (min 8 chars) *
              </label>
              <input
                id="reg-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="cf-input"
              />
            </div>
            <div>
              <label htmlFor="reg-confirm" className="cf-label">
                Confirm Password *
              </label>
              <input
                id="reg-confirm"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="cf-input"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="cf-btn-primary w-full py-2.5">
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-blue-600 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your college email...');

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!token) {
        setStatus('error');
        setMessage('Missing verification token.');
        return;
      }
      try {
        const res = await apiRequest<{ message: string }>('/auth/verify-email', {
          method: 'POST',
          body: JSON.stringify({ token }),
        });
        await refreshUser();
        if (active) {
          setStatus('success');
          setMessage(res.message);
        }
      } catch (err: any) {
        if (active) {
          setStatus('error');
          setMessage(err.message || 'Verification failed.');
        }
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [token, refreshUser]);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="cf-card p-8 text-center space-y-4">
        {status === 'loading' && <p className="text-sm text-slate-600">{message}</p>}
        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="font-display text-2xl font-bold text-slate-900">Email Verified</h1>
            <p className="text-sm text-slate-600">{message}</p>
            <Link to="/dashboard" className="cf-btn-primary w-full">
              Go to Dashboard
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <AlertCircle className="mx-auto h-12 w-12 text-rose-600" />
            <h1 className="font-display text-2xl font-bold text-slate-900">Verification Failed</h1>
            <p className="text-sm text-slate-600">{message}</p>
            <Link to="/login" className="cf-btn-secondary w-full">
              Back to Login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ message: string; devResetUrl?: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await apiRequest<{ message: string; devResetUrl?: string }>(
        '/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email }),
        }
      );
      setResult(data);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="cf-card p-7 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">Forgot Password</h1>
            <p className="text-xs text-slate-500">Reset your Campus Finder password</p>
          </div>
        </div>

        {result ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              {result.message}
            </div>
            {result.devResetUrl && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900 space-y-2">
                <p className="font-semibold">Development Mode Reset Link:</p>
                <Link to={result.devResetUrl} className="cf-btn-primary w-full">
                  Open Password Reset Page
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="cf-label">
                College Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.edu"
                className="cf-input"
              />
            </div>
            <button type="submit" disabled={submitting} className="cf-btn-primary w-full">
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      showToast({
        type: 'success',
        title: 'Password Reset Complete',
        message: 'You can now log in with your new password.',
      });
      navigate('/login');
    } catch (err: any) {
      setError(err.message || 'Reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="cf-card p-7 space-y-5">
        <h1 className="font-display text-xl font-bold text-slate-900">Set New Password</h1>
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="new-pass" className="cf-label">
              New Password (min 8 chars)
            </label>
            <input
              id="new-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="cf-input"
            />
          </div>
          <div>
            <label htmlFor="confirm-new-pass" className="cf-label">
              Confirm New Password
            </label>
            <input
              id="confirm-new-pass"
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="cf-input"
            />
          </div>
          <button type="submit" disabled={submitting} className="cf-btn-primary w-full">
            {submitting ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
