import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Company, CompanyStatus, EntityType, SearchFilters, SortOption } from './types/company';
import { parseCompaniesCsv } from './utils/csv';
import { searchCompanies } from './utils/search';
import { truncateMiddle } from './utils/format';
import { Header } from './components/Header';
import { SearchBar } from './components/SearchBar';
import { BrowseOverview } from './components/BrowseOverview';
import { FilterBar } from './components/FilterBar';
import { CompanyRow } from './components/CompanyRow';
import { EmptyState } from './components/EmptyState';
import { CompareTray } from './components/CompareTray';
import { CompareModal } from './components/CompareModal';
import { CompanyDetailModal } from './components/CompanyDetailModal';

const PAGE_SIZE = 25;
const MAX_COMPARE = 4;

const EMPTY_FILTERS: SearchFilters = {
  state: '',
  status: '',
  entityType: '',
  onlyWithOldName: false,
};

function readInitialUrlState(): {
  query: string;
  filters: SearchFilters;
  sort: SortOption;
} {
  if (typeof window === 'undefined') {
    return { query: '', filters: EMPTY_FILTERS, sort: 'relevance' };
  }
  const params = new URLSearchParams(window.location.search);
  const validSorts: SortOption[] = [
    'relevance',
    'name-asc',
    'capital-desc',
    'capital-asc',
    'incorporated-desc',
    'incorporated-asc',
  ];
  const rawSort = params.get('sort') as SortOption | null;
  const sort = rawSort && validSorts.includes(rawSort) ? rawSort : 'relevance';

  return {
    query: params.get('q') ?? '',
    filters: {
      state: params.get('state') ?? '',
      status: (params.get('status') as CompanyStatus) || '',
      entityType: (params.get('type') as EntityType) || '',
      onlyWithOldName: params.get('renamed') === '1',
    },
    sort,
  };
}

export default function App() {
  const initial = useMemo(() => readInitialUrlState(), []);

  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [query, setQuery] = useState(initial.query);
  const [filters, setFilters] = useState<SearchFilters>(initial.filters);
  const [sort, setSort] = useState<SortOption>(initial.sort);
  const [page, setPage] = useState(1);

  const [selectedCin, setSelectedCin] = useState<string | null>(null);
  const [compareCins, setCompareCins] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const [copiedCin, setCopiedCin] = useState<string | null>(null);
  const [modalCopiedKey, setModalCopiedKey] = useState<string | null>(null);

  // Load and parse CSV dataset once
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    fetch('./data/companies.csv')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}: could not load companies.csv`);
        return res.text();
      })
      .then((text) => {
        if (cancelled) return;
        const parsed = parseCompaniesCsv(text);
        if (parsed.length === 0) throw new Error('The company dataset appears to be empty.');
        setCompanies(parsed);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load company data.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync search & filter state to URL query parameters (shareable links for CAs/lawyers)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim().slice(0, 200));
    if (filters.state) params.set('state', filters.state);
    if (filters.status) params.set('status', filters.status);
    if (filters.entityType) params.set('type', filters.entityType);
    if (filters.onlyWithOldName) params.set('renamed', '1');
    if (sort !== 'relevance') params.set('sort', sort);

    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [query, filters, sort]);

  // Reset to page 1 whenever query/filters/sort change
  useEffect(() => {
    setPage(1);
  }, [query, filters, sort]);

  const states = useMemo(() => {
    const unique = new Set(companies.map((c) => c.state));
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [companies]);

  const baseStatusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of companies) {
      counts[c.status] = (counts[c.status] ?? 0) + 1;
    }
    return counts;
  }, [companies]);

  const searchResponse = useMemo(
    () => searchCompanies(companies, query, filters, sort),
    [companies, query, filters, sort]
  );

  const isSearching = searchResponse.effectiveQuery.length > 0;
  const totalResults = searchResponse.results.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const visibleResults = searchResponse.results.slice(pageStart, pageStart + PAGE_SIZE);

  const hasAnyFilter =
    Boolean(filters.state) ||
    Boolean(filters.status) ||
    Boolean(filters.entityType) ||
    filters.onlyWithOldName;

  const selectedCompany = useMemo(
    () => (selectedCin ? companies.find((c) => c.cin === selectedCin) ?? null : null),
    [companies, selectedCin]
  );

  const selectedTwins = useMemo(() => {
    if (!selectedCompany) return [];
    return companies
      .filter(
        (c) =>
          c.cin !== selectedCompany.cin &&
          c.twinGroupKey === selectedCompany.twinGroupKey
      )
      .sort((a, b) => {
        // Put exact same-name + same-state twins right at the top
        const aExact = a.name === selectedCompany.name && a.state === selectedCompany.state ? 0 : 1;
        const bExact = b.name === selectedCompany.name && b.state === selectedCompany.state ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        const aName = a.name === selectedCompany.name ? 0 : 1;
        const bName = b.name === selectedCompany.name ? 0 : 1;
        return aName - bName || a.state.localeCompare(b.state);
      });
  }, [companies, selectedCompany]);

  const compareCompanies = useMemo(
    () =>
      compareCins
        .map((cin) => companies.find((c) => c.cin === cin))
        .filter((c): c is Company => Boolean(c)),
    [companies, compareCins]
  );

  const copyText = useCallback((text: string): Promise<boolean> => {
    if (navigator.clipboard?.writeText) {
      return navigator.clipboard.writeText(text).then(
        () => true,
        () => false
      );
    }
    return Promise.resolve(false);
  }, []);

  const handleCopyCin = useCallback(
    (cin: string) => {
      void copyText(cin);
      setCopiedCin(cin);
      window.setTimeout(() => {
        setCopiedCin((prev) => (prev === cin ? null : prev));
      }, 1600);
    },
    [copyText]
  );

  const handleModalCopy = useCallback(
    (text: string, key: string) => {
      void copyText(text);
      setModalCopiedKey(key);
      window.setTimeout(() => {
        setModalCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    },
    [copyText]
  );

  const handleToggleCompare = useCallback((cin: string) => {
    setCompareCins((prev) => {
      if (prev.includes(cin)) return prev.filter((id) => id !== cin);
      if (prev.length >= MAX_COMPARE) return prev;
      return [...prev, cin];
    });
  }, []);

  const handleCompareWithTwins = useCallback((twinGroup: Company[]) => {
    setCompareCins(twinGroup.slice(0, MAX_COMPARE).map((c) => c.cin));
    setSelectedCin(null);
    setCompareOpen(true);
  }, []);

  const handleResetAll = useCallback(() => {
    setQuery('');
    setFilters(EMPTY_FILTERS);
    setSort('relevance');
    setSelectedCin(null);
  }, []);

  const handleFilterTwins = useCallback((coreName: string) => {
    const titleCased = coreName
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' ');
    setFilters(EMPTY_FILTERS);
    setQuery(titleCased);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const oldNameMatchCount = useMemo(
    () => (isSearching ? searchResponse.results.filter((r) => r.matchedOnOldName).length : 0),
    [isSearching, searchResponse.results]
  );

  return (
    <div className="app-shell">
      <Header totalCount={companies.length} onReset={handleResetAll} />

      <main className="main-content">
        <SearchBar
          value={query}
          onChange={setQuery}
          wasTruncated={searchResponse.wasTruncated}
          truncationLimit={searchResponse.truncationLimit}
          effectiveQuery={searchResponse.effectiveQuery}
          onSelectSample={(sample) => {
            setFilters(EMPTY_FILTERS);
            setQuery(sample);
          }}
          showSamples={!isSearching && !loading && !loadError}
        />

        {loadError && (
          <div className="state-card" role="alert">
            <div className="state-icon is-error">
              <AlertTriangle size={24} aria-hidden="true" />
            </div>
            <h2 className="state-title">Could not load company records</h2>
            <p className="state-desc">{loadError}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        )}

        {!loadError && (
          <>
            {!isSearching && !loading && (
              <BrowseOverview
                totalCount={companies.length}
                statusCounts={baseStatusCounts}
                selectedStatus={filters.status}
                onSelectStatus={(status) => setFilters({ ...filters, status })}
              />
            )}

            <FilterBar
              filters={filters}
              onChangeFilters={setFilters}
              sort={sort}
              onChangeSort={setSort}
              states={states}
              stateCounts={searchResponse.stateCounts}
              statusCounts={searchResponse.statusCounts}
              entityTypeCounts={searchResponse.entityTypeCounts}
              isSearching={isSearching}
              totalUnfilteredCount={companies.length}
            />

            {/* Results summary + active filter chips */}
            {!loading && (
              <div className="active-filters-row">
                <div className="results-summary" aria-live="polite">
                  {isSearching ? (
                    <>
                      Showing <strong>{totalResults}</strong>{' '}
                      {totalResults === 1 ? 'company' : 'companies'} for{' '}
                      <strong>&ldquo;{truncateMiddle(searchResponse.effectiveQuery, 38)}&rdquo;</strong>
                      {oldNameMatchCount > 0 && (
                        <span>
                          {' '}
                          (including <strong>{oldNameMatchCount}</strong> via former name)
                        </span>
                      )}
                      <span className="results-timing">
                        {searchResponse.tookMs < 1
                          ? '<1 ms'
                          : `${searchResponse.tookMs.toFixed(1)} ms`}
                      </span>
                    </>
                  ) : (
                    <>
                      Showing{' '}
                      <strong>
                        {totalResults === 0 ? 0 : `${pageStart + 1}–${Math.min(pageStart + PAGE_SIZE, totalResults)}`}
                      </strong>{' '}
                      of <strong>{totalResults}</strong>{' '}
                      {hasAnyFilter ? 'matching companies' : 'companies'}
                    </>
                  )}
                </div>

                {hasAnyFilter && (
                  <div className="active-chips" aria-label="Active filters">
                    {filters.state && (
                      <span className="active-chip">
                        {filters.state}
                        <button
                          type="button"
                          aria-label={`Remove state filter ${filters.state}`}
                          onClick={() => setFilters({ ...filters, state: '' })}
                        >
                          <X size={12} aria-hidden="true" />
                        </button>
                      </span>
                    )}
                    {filters.status && (
                      <span className="active-chip">
                        {filters.status}
                        <button
                          type="button"
                          aria-label={`Remove status filter ${filters.status}`}
                          onClick={() => setFilters({ ...filters, status: '' })}
                        >
                          <X size={12} aria-hidden="true" />
                        </button>
                      </span>
                    )}
                    {filters.entityType && (
                      <span className="active-chip">
                        {filters.entityType === 'PLC' ? 'Public (PLC)' : 'Private (PTC)'}
                        <button
                          type="button"
                          aria-label="Remove entity type filter"
                          onClick={() => setFilters({ ...filters, entityType: '' })}
                        >
                          <X size={12} aria-hidden="true" />
                        </button>
                      </span>
                    )}
                    {filters.onlyWithOldName && (
                      <span className="active-chip">
                        Renamed only
                        <button
                          type="button"
                          aria-label="Remove renamed only filter"
                          onClick={() => setFilters({ ...filters, onlyWithOldName: false })}
                        >
                          <X size={12} aria-hidden="true" />
                        </button>
                      </span>
                    )}
                    <button
                      type="button"
                      className="clear-all-link"
                      onClick={() => setFilters(EMPTY_FILTERS)}
                    >
                      Clear filters
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Main List / Empty / Loading */}
            {loading ? (
              <div className="results-card" aria-busy="true" aria-label="Loading companies">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="skeleton-row">
                    <div className="skeleton-bar" style={{ width: `${55 - (idx % 3) * 8}%` }} />
                    <div className="skeleton-bar" style={{ width: '32%', height: 11 }} />
                  </div>
                ))}
              </div>
            ) : totalResults === 0 ? (
              <EmptyState
                query={searchResponse.effectiveQuery}
                filters={filters}
                filterConflict={searchResponse.filterConflict}
                suggestions={searchResponse.suggestions}
                onApplySuggestion={(text) => setQuery(text)}
                onUpdateFilters={setFilters}
                onClearFilters={() => setFilters(EMPTY_FILTERS)}
                onResetAll={handleResetAll}
              />
            ) : (
              <div className="results-card">
                <div className="results-header-bar" aria-hidden="true">
                  <span>Company</span>
                  <span>CIN &amp; State</span>
                  <span>Incorporated</span>
                  <span className="align-right">Capital</span>
                  <span>Status</span>
                  <span className="align-right">Compare</span>
                </div>

                {visibleResults.map((res) => (
                  <CompanyRow
                    key={res.company.cin}
                    result={res}
                    isCompared={compareCins.includes(res.company.cin)}
                    compareFull={compareCins.length >= MAX_COMPARE}
                    copiedCin={copiedCin}
                    onCopyCin={handleCopyCin}
                    onToggleCompare={handleToggleCompare}
                    onOpenDetail={setSelectedCin}
                    onFilterTwins={handleFilterTwins}
                  />
                ))}

                {totalPages > 1 && (
                  <div className="pagination-bar">
                    <span className="pagination-info">
                      Page <strong>{safePage}</strong> of <strong>{totalPages}</strong> ·{' '}
                      {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, totalResults)} of {totalResults}
                    </span>
                    <div className="pagination-buttons">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={safePage <= 1}
                        onClick={() => {
                          setPage((p) => Math.max(1, p - 1));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        <ChevronLeft size={15} aria-hidden="true" />
                        Previous
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={safePage >= totalPages}
                        onClick={() => {
                          setPage((p) => Math.min(totalPages, p + 1));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        Next
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <span>FileSure Registry Search · Demo over 600 fictional MCA-style records</span>
          <span>Tip: Select any 2–4 companies to compare fields side by side</span>
        </div>
      </footer>

      <CompareTray
        selected={compareCompanies}
        onRemove={(cin) => setCompareCins((prev) => prev.filter((id) => id !== cin))}
        onClear={() => setCompareCins([])}
        onOpenCompare={() => setCompareOpen(true)}
      />

      {compareOpen && compareCompanies.length >= 2 && (
        <CompareModal
          companies={compareCompanies}
          onClose={() => setCompareOpen(false)}
          onRemove={(cin) => {
            setCompareCins((prev) => {
              const next = prev.filter((id) => id !== cin);
              if (next.length < 2) setCompareOpen(false);
              return next;
            });
          }}
        />
      )}

      {selectedCompany && (
        <CompanyDetailModal
          company={selectedCompany}
          twins={selectedTwins}
          isCompared={compareCins.includes(selectedCompany.cin)}
          compareFull={compareCins.length >= MAX_COMPARE}
          copiedKey={modalCopiedKey}
          onCopy={handleModalCopy}
          onToggleCompare={handleToggleCompare}
          onSelectTwin={(cin) => setSelectedCin(cin)}
          onCompareWithTwins={handleCompareWithTwins}
          onClose={() => setSelectedCin(null)}
        />
      )}
    </div>
  );
}
