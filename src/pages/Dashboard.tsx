import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Check,
  Clock,
  Copy,
  FileText,
  Pencil,
  Plus,
  RefreshCcw,
  Search,
  Tags,
  Users,
} from 'lucide-react';
import { metadataApi } from '../utils/api';
import type { MetadataRecord } from '../types';

/** Syriac Unicode block: U+0700–U+074F */
const SYRIAC_RE = /[\u0700-\u074F]/;
const containsSyriac = (value?: string | null): boolean => !!value && SYRIAC_RE.test(value);

// Utility formatters
const formatDate = (dateString?: string) => {
  if (!dateString) return 'Unknown';
  try {
    return new Date(dateString).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return 'Unknown';
  }
};

const numberFmt = (n: number) => new Intl.NumberFormat().format(n);

const truncateId = (id: string, len = 8) => (id.length > len ? `${id.slice(0, len)}…` : id);

/** Deterministic soft palette for genre/category pill badges */
const GENRE_PALETTE = ['badge-indigo', 'badge-amber', 'badge-emerald', 'badge-sky', 'badge-rose'];
const genreBadgeClass = (genre: string): string => {
  let hash = 0;
  for (let i = 0; i < genre.length; i += 1) hash = (hash * 31 + genre.charCodeAt(i)) >>> 0;
  return GENRE_PALETTE[hash % GENRE_PALETTE.length];
};

const getAuthorText = (record: MetadataRecord): string => {
  const authors = record.metadata?.authors;
  if (Array.isArray(authors)) return authors.filter(Boolean).join(', ');
  if (typeof authors === 'string') return authors.trim();
  return '';
};

/** Truncated monospace record ID with one-click copy-to-clipboard and tooltip */
const CopyIdButton = ({ id }: { id: string }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(id);
    } catch {
      /* Clipboard API unavailable in this context — still show feedback */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied!' : `Copy full ID — ${id}`}
      aria-label={copied ? 'Copied record ID' : `Copy record ID ${id}`}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-xs text-slate-500 transition-all duration-150 hover:bg-slate-100 hover:text-slate-700"
    >
      {truncateId(id)}
      {copied ? (
        <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
      ) : (
        <Copy
          className="h-3 w-3 opacity-0 transition-opacity duration-150 group-hover:opacity-100"
          aria-hidden="true"
        />
      )}
    </button>
  );
};

const Dashboard = () => {
  const [allRecords, setAllRecords] = useState<MetadataRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [query, setQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const records = await metadataApi.getAllRecords();
      setAllRecords(records);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error fetching records:', err);
      setError('Failed to load records.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    await loadData();
  };

  /** Distinct genres across the corpus — powers filter pills and the KPI card */
  const genres = useMemo(() => {
    const set = new Set<string>();
    allRecords.forEach((r) => {
      const g = r.metadata?.genre;
      if (typeof g === 'string' && g.trim()) set.add(g.trim());
    });
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [allRecords]);

  const uniqueAuthors = useMemo(() => {
    const set = new Set<string>();
    allRecords.forEach((r) => {
      const text = getAuthorText(r);
      if (text) text.split(',').forEach((a) => a.trim() && set.add(a.trim().toLowerCase()));
    });
    return set.size;
  }, [allRecords]);

  const updatedCount = useMemo(
    () => allRecords.filter((r) => r.updatedAt && r.updatedAt !== r.createdAt).length,
    [allRecords]
  );

  /** Client-side filtering: newest first, then free-text query and genre pill */
  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allRecords
      .slice()
      .sort((a, b) => {
        const dateA = new Date(a.updatedAt || a.createdAt || 0).getTime();
        const dateB = new Date(b.updatedAt || b.createdAt || 0).getTime();
        return dateB - dateA;
      })
      .filter((r) => {
        if (genreFilter) {
          const g = typeof r.metadata?.genre === 'string' ? r.metadata.genre.trim() : '';
          if (g.toLowerCase() !== genreFilter.toLowerCase()) return false;
        }
        if (!q) return true;
        const haystack = `${r.metadata?.title ?? ''} ${getAuthorText(r)}`.toLowerCase();
        return haystack.includes(q);
      });
  }, [allRecords, query, genreFilter]);

  const recentRecords = useMemo(() => filteredRecords.slice(0, 8), [filteredRecords]);

  // Loading Skeletons — mirrors final layout so nothing shifts on load
  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-live="polite">
        {/* Header skeleton */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="skeleton h-8 w-64" />
            <div className="skeleton h-4 w-80 max-w-full" />
          </div>
          <div className="flex gap-3">
            <div className="skeleton h-10 w-28" />
            <div className="skeleton h-10 w-36" />
          </div>
        </div>
        {/* KPI skeleton */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card p-5">
              <div className="skeleton h-3 w-24" />
              <div className="skeleton mt-3 h-8 w-16" />
              <div className="skeleton mt-3 h-3 w-32" />
            </div>
          ))}
        </div>
        {/* Record list skeleton */}
        <div className="card divide-y divide-slate-200">
          <div className="px-5 py-4">
            <div className="skeleton h-4 w-40" />
          </div>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4">
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-2/3" />
                <div className="skeleton h-3 w-1/3" />
              </div>
              <div className="skeleton h-8 w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" aria-live="polite">
      {/* Compact horizontal page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Metadata Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Overview of your corpus metadata.
            {lastUpdated && (
              <span className="ml-2 text-xs text-slate-500">
                Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-secondary"
          >
            <RefreshCcw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {refreshing ? 'Refreshing' : 'Refresh'}
          </button>
          <Link to="/create" className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" /> New Record
          </Link>
        </div>
      </div>

      {/* KPI stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Records"
          value={numberFmt(allRecords.length)}
          caption="All metadata entries"
          icon={FileText}
          tint="bg-blue-50 text-blue-700"
        />
        <StatCard
          label="Genres / Categories"
          value={numberFmt(genres.length)}
          caption={genres.length ? genres.slice(0, 3).join(', ') + (genres.length > 3 ? '…' : '') : 'No categories yet'}
          icon={Tags}
          tint="bg-indigo-50 text-indigo-700"
        />
        <StatCard
          label="Unique Authors"
          value={numberFmt(uniqueAuthors)}
          caption="Distinct author names in corpus"
          icon={Users}
          tint="bg-amber-50 text-amber-700"
        />
        <StatCard
          label="Recently Updated"
          value={numberFmt(updatedCount)}
          caption="Edited since first saved"
          icon={Activity}
          tint="bg-emerald-50 text-emerald-700"
        />
      </div>

      {/* Recent Records panel */}
      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
              Recent Records
            </h2>
            <span className="text-xs text-slate-500">
              showing {recentRecords.length} of {allRecords.length}
            </span>
          </div>
          {/* Instant client-side filter */}
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title or author…"
              aria-label="Filter records by title or author"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-150 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {/* Genre filter pills */}
        {genres.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-5 py-3">
            <button
              type="button"
              onClick={() => setGenreFilter(null)}
              aria-pressed={genreFilter === null}
              className={`badge transition-all duration-150 ${
                genreFilter === null
                  ? 'bg-blue-700 text-white ring-1 ring-inset ring-blue-700'
                  : 'badge-slate hover:bg-slate-200'
              }`}
            >
              All
            </button>
            {genres.map((g) => {
              const active = genreFilter?.toLowerCase() === g.toLowerCase();
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenreFilter(active ? null : g)}
                  aria-pressed={active}
                  className={`badge transition-all duration-150 ${
                    active ? 'bg-blue-700 text-white ring-1 ring-inset ring-blue-700' : `${genreBadgeClass(g)} hover:brightness-95`
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        )}

        {error ? (
          <div className="space-y-4 p-8 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden="true" />
            <p className="text-sm font-medium text-rose-600">{error}</p>
            <button type="button" onClick={handleRefresh} className="btn-secondary mx-auto">
              <RefreshCcw className="h-4 w-4" aria-hidden="true" /> Retry
            </button>
          </div>
        ) : recentRecords.length === 0 ? (
          <div className="space-y-5 p-10 text-center">
            <FileText className="mx-auto h-12 w-12 text-slate-300" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-base font-medium text-slate-700">
                {allRecords.length === 0 ? 'No records yet' : 'No records match your filter'}
              </p>
              {allRecords.length === 0 && (
                <p className="mx-auto max-w-md text-sm text-slate-500">
                  Create your first metadata record to populate the dashboard.
                </p>
              )}
            </div>
            {allRecords.length === 0 && (
              <Link to="/create" className="btn-primary">
                <Plus className="h-4 w-4" aria-hidden="true" /> Create Record
              </Link>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {recentRecords.map((record) => {
              const title = String(record.metadata?.title || 'Untitled');
              const isSyriac = containsSyriac(title);
              const authorText = getAuthorText(record);
              const genre = record.metadata?.genre;
              return (
                <li key={record.id} className="group transition-all duration-150 hover:bg-slate-50">
                  <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          dir={isSyriac ? 'rtl' : undefined}
                          lang={isSyriac ? 'syr' : undefined}
                          className={`max-w-full truncate text-sm font-semibold text-slate-900 ${
                            isSyriac ? 'syriac-text py-1 leading-[1.9]' : ''
                          }`}
                          title={title}
                        >
                          {title}
                        </h3>
                        {genre && (
                          <span className={`badge shrink-0 ${genreBadgeClass(String(genre))}`}>
                            {String(genre)}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        {authorText ? (
                          <span className="inline-flex min-w-0 items-center gap-1">
                            <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                            <span className="truncate" title={authorText}>{authorText}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 italic text-slate-400">
                            <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            Unknown author
                          </span>
                        )}
                        <CopyIdButton id={record.id} />
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="whitespace-nowrap text-xs text-slate-500">
                        Updated {formatDate(record.updatedAt || record.createdAt)}
                      </span>
                      <Link
                        to={`/records/${record.id}/edit`}
                        className="btn-secondary !px-3 !py-1.5 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

interface StatCardProps {
  label: string;
  value: string | number;
  caption?: string;
  icon: ComponentType<{ className?: string }>;
  tint?: string; // soft tinted classes for the icon badge
}

const StatCard = ({ label, value, caption, icon: Icon, tint }: StatCardProps) => (
  <div className="card flex items-start justify-between gap-3 p-5 transition-all duration-150 hover:shadow-md">
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      {caption && (
        <p className="mt-1 truncate text-xs text-slate-500" title={caption}>
          {caption}
        </p>
      )}
    </div>
    <div className={`shrink-0 rounded-lg p-2 ${tint || 'bg-blue-50 text-blue-700'}`}>
      <Icon className="h-5 w-5" aria-hidden="true" />
    </div>
  </div>
);

export default Dashboard;