import React from 'react';
import { FilterX, SearchX, Sparkles } from 'lucide-react';
import type { FilterConflictInfo, SearchFilters, Suggestion } from '../types/company';
import { truncateMiddle } from '../utils/format';

interface EmptyStateProps {
  query: string;
  filters: SearchFilters;
  filterConflict: FilterConflictInfo | null;
  suggestions: Suggestion[];
  onApplySuggestion: (text: string) => void;
  onUpdateFilters: (next: SearchFilters) => void;
  onClearFilters: () => void;
  onResetAll: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  query,
  filters,
  filterConflict,
  suggestions,
  onApplySuggestion,
  onUpdateFilters,
  onClearFilters,
  onResetAll,
}) => {
  const displayQuery = truncateMiddle(query.trim(), 48);

  // Case 1: Matches exist, but active filters are hiding them!
  if (filterConflict && filterConflict.unfilteredCount > 0) {
    const { unfilteredCount, matchingStates, matchingStatuses } = filterConflict;
    const activeLabels: string[] = [];
    if (filters.state) activeLabels.push(filters.state);
    if (filters.status) activeLabels.push(filters.status);
    if (filters.entityType) activeLabels.push(filters.entityType === 'PLC' ? 'Public' : 'Private');
    if (filters.onlyWithOldName) activeLabels.push('Renamed only');

    return (
      <div className="state-card" role="status">
        <div className="state-icon is-conflict">
          <FilterX size={24} aria-hidden="true" />
        </div>
        <h2 className="state-title">
          {unfilteredCount} matching {unfilteredCount === 1 ? 'company is' : 'companies are'} hidden by your filters
        </h2>
        <p className="state-desc">
          Nothing matched{' '}
          {query ? (
            <>
              <strong>&ldquo;{displayQuery}&rdquo;</strong> with{' '}
            </>
          ) : null}
          <strong>{activeLabels.join(' · ')}</strong>. Relax a filter below to see those records.
        </p>

        <div className="recovery-actions">
          <button type="button" className="btn btn-primary" onClick={onClearFilters}>
            Show all {unfilteredCount} {unfilteredCount === 1 ? 'match' : 'matches'}
          </button>

          {filters.state && filterConflict.countWithoutState > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onUpdateFilters({ ...filters, state: '' })}
            >
              Remove state ({filterConflict.countWithoutState})
            </button>
          )}

          {filters.status && filterConflict.countWithoutStatus > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onUpdateFilters({ ...filters, status: '' })}
            >
              Remove status ({filterConflict.countWithoutStatus})
            </button>
          )}

          {filters.entityType && filterConflict.countWithoutEntityType > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onUpdateFilters({ ...filters, entityType: '' })}
            >
              Remove type ({filterConflict.countWithoutEntityType})
            </button>
          )}

          {filters.onlyWithOldName && filterConflict.countWithoutOldNameOnly > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onUpdateFilters({ ...filters, onlyWithOldName: false })}
            >
              Include non-renamed ({filterConflict.countWithoutOldNameOnly})
            </button>
          )}
        </div>

        {(matchingStates.length > 0 || matchingStatuses.length > 0) && (
          <div className="suggestion-section">
            <p className="suggestion-heading">Where matches exist</p>
            <div className="suggestion-list">
              {matchingStates.slice(0, 4).map((st) => (
                <button
                  key={st.value}
                  type="button"
                  className="suggestion-btn"
                  onClick={() =>
                    onUpdateFilters({ ...filters, state: st.value, status: '', entityType: '' })
                  }
                >
                  {st.value} ({st.count})
                </button>
              ))}
              {matchingStatuses
                .filter((s) => s.value !== filters.status)
                .slice(0, 3)
                .map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    className="suggestion-btn"
                    onClick={() =>
                      onUpdateFilters({ ...filters, status: s.value, state: '' })
                    }
                  >
                    {s.value} ({s.count})
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Case 2: Genuine no match (wrong spelling, non-existent company, gibberish, etc.)
  return (
    <div className="state-card" role="status">
      <div className="state-icon">
        <SearchX size={24} aria-hidden="true" />
      </div>
      <h2 className="state-title">
        No companies found for &ldquo;{displayQuery}&rdquo;
      </h2>
      <p className="state-desc">
        We checked registered names, former names, and CIN numbers across all 600 companies in this
        registry.
      </p>

      <div className="recovery-actions">
        <button type="button" className="btn btn-primary" onClick={onResetAll}>
          Browse all 600 companies
        </button>
      </div>

      {suggestions.length > 0 && (
        <div className="suggestion-section">
          <p className="suggestion-heading">
            <Sparkles size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} aria-hidden="true" />
            Did you mean
          </p>
          <div className="suggestion-list">
            {suggestions.map((s) => (
              <button
                key={`${s.kind}-${s.text}`}
                type="button"
                className="suggestion-btn"
                onClick={() => onApplySuggestion(s.text)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="tips-list">
        <p>What to try next</p>
        <ul>
          <li>Search just the main brand word — for example, &ldquo;Kaveriya&rdquo; or &ldquo;Bluepeak&rdquo;.</li>
          <li>Try an earlier registered name if the company was renamed.</li>
          <li>Paste the full 21-character CIN or just its last 6 digits (e.g. <span className="mono">100685</span>).</li>
          <li>Check if this dataset covers the entity — LLPs are not included in this 600-company sample.</li>
        </ul>
      </div>
    </div>
  );
};
