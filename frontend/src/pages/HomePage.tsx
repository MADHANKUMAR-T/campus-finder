import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  PlusCircle,
  Upload,
  ShieldCheck,
  Lock,
  Sparkles,
  Users,
  CheckCircle2,
  ArrowRight,
  PackageCheck,
  FileSearch,
  Building2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { apiRequest } from '../lib/api';
import { FoundItem, PublicStats } from '../types';
import { FoundItemCard } from '../components/ItemCard';
import { CardGridSkeleton } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';

export function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTarget, setSearchTarget] = useState<'found' | 'lost'>('found');
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [recentFound, setRecentFound] = useState<FoundItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      try {
        const [statsRes, foundRes] = await Promise.all([
          apiRequest<{ stats: PublicStats }>('/stats'),
          apiRequest<{ items: FoundItem[] }>('/found-items?limit=6&sort=newest'),
        ]);
        if (!active) return;
        setStats(statsRes.stats);
        setRecentFound(foundRes.items);
      } catch {
        // Keep graceful fallback
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPath = searchTarget === 'found' ? '/found-items' : '/lost-items';
    const qs = searchQuery.trim() ? `?search=${encodeURIComponent(searchQuery.trim())}` : '';
    navigate(`${targetPath}${qs}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        {/* Clean campus architectural pattern background */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #2563EB 0%, transparent 45%), radial-gradient(circle at 85% 30%, #38BDF8 0%, transparent 40%)',
          }}
        />
        <svg
          className="pointer-events-none absolute bottom-0 right-0 hidden h-80 w-auto text-blue-500/10 lg:block"
          viewBox="0 0 400 240"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M40 240V110l80-45 80 45v130H40zm180 0V80l70-35 70 35v160H220z" />
        </svg>

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold text-blue-200">
              <Building2 className="h-3.5 w-3.5" />
              Verified Campus Lost &amp; Found Network
            </div>

            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Find What&apos;s Lost. Return What&apos;s Found.
            </h1>

            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-300">
              A smarter way to reconnect lost belongings with their rightful owners on campus.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col gap-2.5 rounded-2xl border border-white/15 bg-white/10 p-2 backdrop-blur-md sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5">
                <Search className="h-5 w-5 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search headphones, ID cards, water bottle, library..."
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  aria-label="Search campus lost and found items"
                />
              </div>

              <select
                value={searchTarget}
                onChange={(e) => setSearchTarget(e.target.value as 'found' | 'lost')}
                className="rounded-xl border border-white/20 bg-slate-800 px-3 py-2.5 text-sm font-medium text-white focus:outline-none"
                aria-label="Search scope"
              >
                <option value="found">Found Items</option>
                <option value="lost">Lost Reports</option>
              </select>

              <button type="submit" className="cf-btn-primary py-2.5 px-6">
                Search
              </button>
            </form>

            {/* Primary CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/report-lost"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-sm hover:bg-slate-100 transition"
              >
                <PlusCircle className="h-4 w-4 text-blue-600" />
                Report Lost Item
              </Link>
              <Link
                to="/upload-found"
                className="inline-flex items-center gap-2 rounded-xl border border-blue-400/40 bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition"
              >
                <Upload className="h-4 w-4" />
                Upload Found Item
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live Database Statistics */}
      <section className="mx-auto -mt-8 max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: 'Lost Items Reported',
              value: stats?.lostItemsReported ?? '—',
              icon: <FileSearch className="h-5 w-5 text-blue-600" />,
            },
            {
              label: 'Found Items Uploaded',
              value: stats?.foundItemsUploaded ?? '—',
              icon: <PackageCheck className="h-5 w-5 text-blue-600" />,
            },
            {
              label: 'Items Successfully Returned',
              value: stats?.itemsReturned ?? '—',
              icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
            },
            {
              label: 'Active Campus Users',
              value: stats?.activeCampusUsers ?? '—',
              icon: <Users className="h-5 w-5 text-slate-700" />,
            },
          ].map((stat) => (
            <div key={stat.label} className="cf-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {stat.label}
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50">
                  {stat.icon}
                </div>
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Recently Found Items */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Latest Campus Finds
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Recently Found Items
            </h2>
          </div>
          <Link
            to="/found-items"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Browse all found items
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <CardGridSkeleton count={6} />
          ) : recentFound.length === 0 ? (
            <EmptyState
              title="No found items uploaded yet"
              description="Be the first to help a fellow student or faculty member by uploading an item you found on campus."
              action={
                <Link to="/upload-found" className="cf-btn-primary">
                  Upload Found Item
                </Link>
              }
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {recentFound.map((item) => (
                <FoundItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200/80 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Simple &amp; Secure Process
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              How Campus Finder Works
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Built to protect both the finder&apos;s privacy and the owner&apos;s rightful claim.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Report or Upload',
                description:
                  'Lost something? File a report with smart matching. Found an item? Upload photos and create three custom verification questions.',
              },
              {
                step: '02',
                title: 'Verify Ownership',
                description:
                  'Claimants answer all three verification questions. Answers are checked securely on the server with attempt limits.',
              },
              {
                step: '03',
                title: 'Recover Your Belongings',
                description:
                  'Once verified, finder contact details and exact pickup details unlock so you can safely meet on campus and mark it returned.',
              },
            ].map((item) => (
              <div key={item.step} className="cf-card p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 font-display text-sm font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Designed For Campus Trust
          </span>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Why Colleges Use Campus Finder
          </h2>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: <ShieldCheck className="h-6 w-6 text-blue-600" />,
              title: 'Secure Verification',
              desc: 'Every found listing requires three owner-only questions hashed on the server—never exposed publicly.',
            },
            {
              icon: <Lock className="h-6 w-6 text-emerald-600" />,
              title: 'Privacy Protection',
              desc: 'Phone numbers, emails, and exact pickup details stay hidden until ownership is verified.',
            },
            {
              icon: <Sparkles className="h-6 w-6 text-blue-600" />,
              title: 'Smart Item Search',
              desc: 'Automatic matching compares lost reports against found uploads by name, category, location, and date.',
            },
            {
              icon: <Users className="h-6 w-6 text-slate-700" />,
              title: 'Campus Community',
              desc: 'College email authentication keeps interactions accountable across students, faculty, and staff.',
            },
          ].map((feat) => (
            <div key={feat.title} className="cf-card p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 border border-slate-100">
                {feat.icon}
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-slate-900">{feat.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Call To Action */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-slate-900 px-6 py-12 text-center text-white shadow-elevated sm:px-12">
          <h2 className="mx-auto max-w-2xl font-display text-2xl font-bold sm:text-3xl">
            Help make your campus a place where nothing stays lost.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300">
            Whether you misplaced your notes before finals or picked up a forgotten laptop charger,
            Campus Finder takes under a minute.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/report-lost" className="cf-btn-primary px-6 py-3">
              <PlusCircle className="h-4 w-4" />
              Report Lost Item
            </Link>
            <Link
              to="/upload-found"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-700 transition"
            >
              <Upload className="h-4 w-4" />
              Upload Found Item
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
