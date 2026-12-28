import React from 'react';
import type { CompanyStatus } from '../types/company';
import { getStatusSlug } from '../utils/format';

interface BrowseOverviewProps {
  totalCount: number;
  statusCounts: Record<string, number>;
  selectedStatus: CompanyStatus | '';
  onSelectStatus: (status: CompanyStatus | '') => void;
}

const STATUS_META: { status: CompanyStatus; desc: string }[] = [
  { status: 'Active', desc: 'Currently operational' },
  { status: 'Amalgamated', desc: 'Merged into another entity' },
  { status: 'Under Liquidation', desc: 'Winding-up in progress' },
  { status: 'Strike Off', desc: 'Removed from register' },
];

export const BrowseOverview: React.FC<BrowseOverviewProps> = ({
  totalCount,
  statusCounts,
  selectedStatus,
  onSelectStatus,
}) => (
  <div className="overview-grid" role="group" aria-label="Filter by company status summary">
    {STATUS_META.map(({ status, desc }) => {
      const count = statusCounts[status] ?? 0;
      const isSelected = selectedStatus === status;
      const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
      return (
        <button
          key={status}
          type="button"
          className={`overview-card${isSelected ? ' is-selected' : ''}`}
          aria-pressed={isSelected}
          onClick={() => onSelectStatus(isSelected ? '' : status)}
        >
          <span className="overview-card-top">
            <span className={`status-dot dot-${getStatusSlug(status)}`} aria-hidden="true" />
            {status}
          </span>
          <span className="overview-card-value">{count.toLocaleString('en-IN')}</span>
          <span className="overview-card-sub">
            {pct}% · {desc}
          </span>
        </button>
      );
    })}
  </div>
);
