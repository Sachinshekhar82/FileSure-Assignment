import React from 'react';
import { GitCompare, History, MapPin, Users } from 'lucide-react';
import type { SearchResult } from '../types/company';
import {
  formatCapitalCompact,
  formatCapitalExact,
  formatDate,
  getCompanyAgeLabel,
  getStatusSlug,
} from '../utils/format';
import { CopyButton, HighlightedText } from './Shared';

interface CompanyRowProps {
  result: SearchResult;
  isCompared: boolean;
  compareFull: boolean;
  copiedCin: string | null;
  onCopyCin: (cin: string) => void;
  onToggleCompare: (cin: string) => void;
  onOpenDetail: (cin: string) => void;
  onFilterTwins: (name: string) => void;
}

export const CompanyRow: React.FC<CompanyRowProps> = ({
  result,
  isCompared,
  compareFull,
  copiedCin,
  onCopyCin,
  onToggleCompare,
  onOpenDetail,
  onFilterTwins,
}) => {
  const { company, matchKind, matchLabel, matchedField, matchedOnOldName, matchedTokens } = result;
  const slug = getStatusSlug(company.status);
  const age = getCompanyAgeLabel(company.incorporated);

  const matchPillClass = matchedOnOldName
    ? 'pill-match-old'
    : matchKind === 'fuzzy-name' || matchKind === 'fuzzy-cin'
      ? 'pill-match-fuzzy'
      : 'pill-match';

  // Surface the strongest disambiguation warning when companies share exact or near-identical names
  const twinLabel =
    company.sameNameStateCount > 1
      ? `${company.sameNameStateCount} exact in ${company.state}`
      : company.exactNameCount > 1
        ? `${company.exactNameCount} exact names`
        : company.twinGroupCount > 1
          ? `${company.twinGroupCount} similar names`
          : null;

  return (
    <article
      className={`company-row${isCompared ? ' is-compared' : ''}`}
      onClick={() => onOpenDetail(company.cin)}
    >
      {/* Cell 1: Entity Name, Former Name, and Match/Disambiguation Badges */}
      <div className="cell-entity">
        <div className="entity-name-line">
          <button
            type="button"
            className="entity-name-btn"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetail(company.cin);
            }}
          >
            <HighlightedText
              text={company.name}
              tokens={matchedField === 'name' ? matchedTokens : []}
              className="entity-name"
            />
          </button>
        </div>

        {company.oldName && (
          <div className={`former-line${matchedOnOldName ? ' is-matched' : ''}`}>
            <History size={12} aria-hidden="true" />
            <span className="former-prefix">Formerly:</span>
            <HighlightedText
              text={company.oldName}
              tokens={matchedField === 'oldName' ? matchedTokens : []}
            />
          </div>
        )}

        <div className="entity-badges">
          {matchLabel && (
            <span className={`meta-pill ${matchPillClass}`}>{matchLabel}</span>
          )}
          <span className="meta-pill pill-type">
            {company.parsedCin.entityType === 'PLC' ? 'Public' : 'Private'}
          </span>
          {twinLabel && (
            <button
              type="button"
              className="meta-pill pill-twin"
              title="Click to search all similar companies side by side"
              onClick={(e) => {
                e.stopPropagation();
                onFilterTwins(company.nameCoreNorm);
              }}
            >
              <Users size={11} aria-hidden="true" />
              {twinLabel}
            </button>
          )}
        </div>
      </div>

      {/* Cell 2: CIN & State */}
      <div className="cell-cin">
        <div className="cin-line">
          <HighlightedText
            text={company.cin}
            tokens={matchedField === 'cin' ? matchedTokens : []}
            className="cin-text"
          />
          <CopyButton
            value={company.cin}
            copied={copiedCin === company.cin}
            onCopy={(e) => {
              e.stopPropagation();
              onCopyCin(company.cin);
            }}
          />
        </div>
        <div className="state-line">
          <MapPin size={12} aria-hidden="true" />
          <span>{company.state}</span>
        </div>
      </div>

      {/* Cell 3: Incorporation Date */}
      <div className="cell-date">
        <span className="mobile-label">Inc.</span>
        {formatDate(company.incorporated)}
        <span className="date-sub">{age}</span>
      </div>

      {/* Cell 4: Paid-up Capital */}
      <div className="cell-capital" title={formatCapitalExact(company.paidUpCapitalInr)}>
        <span className="mobile-label">Paid-up capital:</span>
        {formatCapitalCompact(company.paidUpCapitalInr)}
        <span className="capital-sub">Paid-up</span>
      </div>

      {/* Cell 5: Status */}
      <div className="cell-status">
        <span className={`status-badge status-${slug}`}>
          <span className={`status-dot dot-${slug}`} aria-hidden="true" />
          {company.status}
        </span>
      </div>

      {/* Cell 6: Compare Action */}
      <div className="cell-actions">
        <button
          type="button"
          className={`compare-btn${isCompared ? ' is-selected' : ''}`}
          disabled={!isCompared && compareFull}
          aria-pressed={isCompared}
          title={
            isCompared
              ? 'Remove from comparison'
              : compareFull
                ? 'You can compare up to 4 companies at once'
                : 'Select to compare side by side'
          }
          onClick={(e) => {
            e.stopPropagation();
            onToggleCompare(company.cin);
          }}
        >
          <GitCompare size={13} aria-hidden="true" />
          {isCompared ? 'Added' : 'Compare'}
        </button>
      </div>
    </article>
  );
};
