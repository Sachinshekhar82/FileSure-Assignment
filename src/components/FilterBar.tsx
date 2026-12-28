import React from 'react';
import { ChevronDown, History } from 'lucide-react';
import type { CompanyStatus, EntityType, SearchFilters, SortOption } from '../types/company';
import { getStatusSlug } from '../utils/format';

interface FilterBarProps {
  filters: SearchFilters;
  onChangeFilters: (next: SearchFilters) => void;
  sort: SortOption;
  onChangeSort: (next: SortOption) => void;
  states: string[];
  stateCounts: Record<string, number>;
  statusCounts: Record<string, number>;
  entityTypeCounts: Record<string, number>;
  isSearching: boolean;
  totalUnfilteredCount: number;
}

const ALL_STATUSES: CompanyStatus[] = [
  'Active',
  'Amalgamated',
  'Under Liquidation',
  'Strike Off',
];

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onChangeFilters,
  sort,
  onChangeSort,
  states,
  stateCounts,
  statusCounts,
  entityTypeCounts,
  isSearching,
  totalUnfilteredCount,
}) => {
  const statusTotal = Object.values(statusCounts).reduce((sum, n) => sum + n, 0);

  return (
    <section className="filter-panel" aria-label="Filter and sort results">
      <div className="filter-row">
        <div className="filter-controls">
          <div className="select-wrap">
            <span className="select-label" aria-hidden="true">
              State
            </span>
            <label htmlFor="filter-state" className="sr-only">
              Filter by state
            </label>
            <select
              id="filter-state"
              className={`filter-select has-prefix${filters.state ? ' is-active' : ''}`}
              value={filters.state}
              onChange={(e) =>
                onChangeFilters({ ...filters, state: e.target.value })
              }
            >
              <option value="">All states</option>
              {states.map((st) => (
                <option key={st} value={st}>
                  {st} ({stateCounts[st] ?? 0})
                </option>
              ))}
            </select>
            <ChevronDown className="select-chevron" size={15} aria-hidden="true" />
          </div>

          <div className="select-wrap">
            <span className="select-label" aria-hidden="true">
              Type
            </span>
            <label htmlFor="filter-type" className="sr-only">
              Filter by entity type
            </label>
            <select
              id="filter-type"
              className={`filter-select has-prefix-wide${filters.entityType ? ' is-active' : ''}`}
              value={filters.entityType}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  entityType: e.target.value as EntityType | '',
                })
              }
            >
              <option value="">All types</option>
              <option value="PTC">Private (PTC) ({entityTypeCounts.PTC ?? 0})</option>
              <option value="PLC">Public (PLC) ({entityTypeCounts.PLC ?? 0})</option>
            </select>
            <ChevronDown className="select-chevron" size={15} aria-hidden="true" />
          </div>

          <button
            type="button"
            className={`toggle-chip${filters.onlyWithOldName ? ' is-active' : ''}`}
            aria-pressed={filters.onlyWithOldName}
            onClick={() =>
              onChangeFilters({
                ...filters,
                onlyWithOldName: !filters.onlyWithOldName,
              })
            }
          >
            <History size={14} aria-hidden="true" />
            Renamed only
          </button>
        </div>

        <div className="select-wrap">
          <span className="select-label" aria-hidden="true">
            Sort
          </span>
          <label htmlFor="sort-select" className="sr-only">
            Sort results
          </label>
          <select
            id="sort-select"
            className="filter-select has-prefix-wide"
            value={sort}
            onChange={(e) => onChangeSort(e.target.value as SortOption)}
          >
            <option value="relevance">
              {isSearching ? 'Best match' : 'Active first'}
            </option>
            <option value="name-asc">Name (A–Z)</option>
            <option value="capital-desc">Capital: High to Low</option>
            <option value="capital-asc">Capital: Low to High</option>
            <option value="incorporated-desc">Newest first</option>
            <option value="incorporated-asc">Oldest first</option>
          </select>
          <ChevronDown className="select-chevron" size={15} aria-hidden="true" />
        </div>
      </div>

      <div className="status-pills" role="group" aria-label="Filter by company status">
        <button
          type="button"
          className={`status-pill-btn${filters.status === '' ? ' is-active' : ''}`}
          aria-pressed={filters.status === ''}
          onClick={() => onChangeFilters({ ...filters, status: '' })}
        >
          All statuses
          <span className="pill-count">{isSearching ? statusTotal : totalUnfilteredCount}</span>
        </button>

        {ALL_STATUSES.map((st) => {
          const isActive = filters.status === st;
          const count = statusCounts[st] ?? 0;
          return (
            <button
              key={st}
              type="button"
              className={`status-pill-btn${isActive ? ' is-active' : ''}`}
              aria-pressed={isActive}
              onClick={() => onChangeFilters({ ...filters, status: isActive ? '' : st })}
            >
              <span className={`status-dot dot-${getStatusSlug(st)}`} aria-hidden="true" />
              {st}
              <span className="pill-count">{count}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
