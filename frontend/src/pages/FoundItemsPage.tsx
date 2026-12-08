import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Upload,
  Filter,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../lib/constants';
import { FoundItem } from '../types';
import { FoundItemCard } from '../components/ItemCard';
import { CardGridSkeleton } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';

export function FoundItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<FoundItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const location = searchParams.get('location') || '';
  const dateFrom = searchParams.get('dateFrom') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    let active = true;
    async function fetchFound() {
      setLoading(true);
      setError('');
      try {
        const qs = new URLSearchParams();
        if (search) qs.set('search', search);
        if (category) qs.set('category', category);
        if (location) qs.set('location', location);
        if (dateFrom) qs.set('dateFrom', dateFrom);
        qs.set('sort', sort);
        qs.set('page', String(page));
        qs.set('limit', '9');

        const data = await apiRequest<{
          items: FoundItem[];
          pagination: { total: number; totalPages: number };
        }>(`/found-items?${qs.toString()}`);

        if (!active) return;
        setItems(data.items);
        setTotal(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
      } catch (err: any) {
        if (active) setError(err.message || 'Could not load found items.');
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchFound();
    return () => {
      active = false;
    };
  }, [search, category, location, dateFrom, sort, page]);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.set('page', '1');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Found Items</h1>
          <p className="mt-1 text-sm text-slate-600">
            Spot something that belongs to you? Open the listing and verify ownership to reveal the
            finder&apos;s contact information.
          </p>
        </div>
        <Link to="/upload-found" className="cf-btn-primary">
          <Upload className="h-4 w-4" />
          Upload Found Item
        </Link>
      </div>

      {/* Privacy assurance banner */}
      <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs font-medium text-blue-900">
        <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" />
        <span>
          Finder phone numbers, emails, and verification answers are never exposed in public
          listings.
        </span>
      </div>

      {/* Filters */}
      <div className="cf-card mt-5 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter('search', searchInput.trim());
            }}
            className="flex gap-2 md:col-span-4"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search found item..."
                className="cf-input pl-9"
              />
            </div>
            <button type="submit" className="cf-btn-navy px-4">
              Go
            </button>
          </form>

          <div className="md:col-span-2">
            <select
              value={category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="cf-input"
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={location}
              onChange={(e) => updateFilter('location', e.target.value)}
              className="cf-input"
              aria-label="Filter by location"
            >
              <option value="">All Locations</option>
              {CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => updateFilter('dateFrom', e.target.value)}
              className="cf-input"
              aria-label="Filter from date"
            />
          </div>

          <div className="flex gap-2 md:col-span-2">
            <select
              value={sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="cf-input"
              aria-label="Sort found items"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
            <button
              type="button"
              onClick={resetFilters}
              className="cf-btn-secondary px-3"
              title="Reset filters"
              aria-label="Reset filters"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5" />
            Showing {items.length} of {total} found item(s)
          </span>
        </div>
      </div>

      {/* Results */}
      <div className="mt-8">
        {loading ? (
          <CardGridSkeleton count={6} />
        ) : error ? (
          <EmptyState title="Unable to load found items" description={error} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No found items match those filters"
            description="Try broadening your search, or file a lost item report so we can notify you when a match is uploaded."
            action={
              <Link to="/report-lost" className="cf-btn-primary">
                Report Lost Item
              </Link>
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <FoundItemCard key={item.id} item={item} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.set('page', String(page - 1));
                    setSearchParams(next);
                  }}
                  className="cf-btn-secondary px-3.5 py-2"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <span className="text-sm font-medium text-slate-700">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.set('page', String(page + 1));
                    setSearchParams(next);
                  }}
                  className="cf-btn-secondary px-3.5 py-2"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
