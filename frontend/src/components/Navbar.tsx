import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  Menu,
  X,
  LayoutDashboard,
  FileText,
  UserCircle,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    showToast({ type: 'info', title: 'Signed out', message: 'You have been logged out safely.' });
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive
        ? 'bg-blue-50 text-blue-600'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group" onClick={() => setMobileOpen(false)}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm group-hover:bg-blue-700 transition">
            <Compass className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              Campus<span className="text-blue-600">Finder</span>
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/lost-items" className={navLinkClass}>
            Lost Items
          </NavLink>
          <NavLink to="/found-items" className={navLinkClass}>
            Found Items
          </NavLink>
          <NavLink to="/how-it-works" className={navLinkClass}>
            How It Works
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2 lg:flex">
          {!user ? (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Login
              </Link>
              <Link to="/signup" className="cf-btn-primary">
                Sign Up
              </Link>
            </>
          ) : (
            <>
              <NavLink to="/dashboard" end className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </span>
              </NavLink>
              <NavLink to="/my-reports" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="h-4 w-4" />
                  My Reports
                </span>
              </NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin" className={navLinkClass}>
                  <span className="inline-flex items-center gap-1.5 text-blue-700">
                    <ShieldCheck className="h-4 w-4" />
                    Admin
                  </span>
                </NavLink>
              )}
              <NavLink to="/profile" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <UserCircle className="h-4 w-4" />
                  Profile
                </span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden border-t border-slate-200 bg-white lg:hidden"
          >
            <div className="space-y-1 px-4 py-4">
              <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <span className="block">Home</span>
              </NavLink>
              <NavLink
                to="/lost-items"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <span className="block">Lost Items</span>
              </NavLink>
              <NavLink
                to="/found-items"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <span className="block">Found Items</span>
              </NavLink>
              <NavLink
                to="/how-it-works"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <span className="block">How It Works</span>
              </NavLink>
              <NavLink to="/about" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <span className="block">About</span>
              </NavLink>

              <div className="my-2 border-t border-slate-100 pt-2">
                {!user ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="cf-btn-secondary w-full"
                    >
                      Login
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setMobileOpen(false)}
                      className="cf-btn-primary w-full"
                    >
                      Sign Up
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <NavLink
                      to="/dashboard"
                      end
                      className={navLinkClass}
                      onClick={() => setMobileOpen(false)}
                    >
                      <span className="block">Dashboard</span>
                    </NavLink>
                    <NavLink
                      to="/my-reports"
                      className={navLinkClass}
                      onClick={() => setMobileOpen(false)}
                    >
                      <span className="block">My Reports</span>
                    </NavLink>
                    {user.role === 'admin' && (
                      <NavLink
                        to="/admin"
                        className={navLinkClass}
                        onClick={() => setMobileOpen(false)}
                      >
                        <span className="block text-blue-700">Admin Dashboard</span>
                      </NavLink>
                    )}
                    <NavLink
                      to="/profile"
                      className={navLinkClass}
                      onClick={() => setMobileOpen(false)}
                    >
                      <span className="block">Profile</span>
                    </NavLink>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
