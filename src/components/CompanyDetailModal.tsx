import React, { useEffect } from 'react';
import { ChevronRight, GitCompare, History, X } from 'lucide-react';
import type { Company } from '../types/company';
import {
  formatCapitalCompact,
  formatCapitalExact,
  formatDate,
  getCompanyAgeLabel,
  getStatusExplanation,
  getStatusSlug,
} from '../utils/format';
import { CopyButton } from './Shared';

interface CompanyDetailModalProps {
  company: Company;
  twins: Company[];
  isCompared: boolean;
  compareFull: boolean;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  onToggleCompare: (cin: string) => void;
  onSelectTwin: (cin: string) => void;
  onCompareWithTwins: (twins: Company[]) => void;
  onClose: () => void;
}

export const CompanyDetailModal: React.FC<CompanyDetailModalProps> = ({
  company,
  twins,
  isCompared,
  compareFull,
  copiedKey,
  onCopy,
  onToggleCompare,
  onSelectTwin,
  onCompareWithTwins,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const slug = getStatusSlug(company.status);
  const p = company.parsedCin;
  const summaryText = [
    company.name,
    `CIN: ${company.cin}`,
    `Status: ${company.status}`,
    `State: ${company.state}`,
    `Incorporated: ${formatDate(company.incorporated)}`,
    `Paid-up Capital: ${formatCapitalCompact(company.paidUpCapitalInr)} (${formatCapitalExact(company.paidUpCapitalInr)})`,
    company.oldName ? `Formerly: ${company.oldName}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <div style={{ marginBottom: 8 }}>
              <span className={`status-badge status-${slug}`}>
                <span className={`status-dot dot-${slug}`} aria-hidden="true" />
                {company.status}
              </span>
            </div>
            <h2 id="detail-modal-title" className="modal-title">
              {company.name}
            </h2>
            <p className="modal-subtitle">
              <span className="mono">{company.cin}</span>
              <CopyButton
                value={company.cin}
                copied={copiedKey === 'cin'}
                onCopy={() => onCopy(company.cin, 'cin')}
              />
              <span>· {p.entityTypeLabel}</span>
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close company details"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <div className="detail-grid">
            {company.oldName && (
              <div className="detail-item is-full" style={{ background: 'var(--former-bg)', borderColor: 'var(--former-border)' }}>
                <div className="detail-label" style={{ color: 'var(--former-ink)' }}>
                  <History size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} aria-hidden="true" />
                  Previous Registered Name
                </div>
                <div className="detail-value" style={{ color: 'var(--former-ink)' }}>
                  {company.oldName}
                </div>
              </div>
            )}

            <div className="detail-item">
              <div className="detail-label">State of Registration</div>
              <div className="detail-value">{company.state}</div>
              <div className="detail-note">RoC state code: {p.stateCode}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Date of Incorporation</div>
              <div className="detail-value">{formatDate(company.incorporated)}</div>
              <div className="detail-note">{getCompanyAgeLabel(company.incorporated)} since incorporation</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Paid-up Capital</div>
              <div className="detail-value tabular">
                {formatCapitalCompact(company.paidUpCapitalInr)}
              </div>
              <div className="detail-note tabular">
                {formatCapitalExact(company.paidUpCapitalInr)}
              </div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Company Status</div>
              <div className="detail-value">{company.status}</div>
              <div className="detail-note">{getStatusExplanation(company.status)}</div>
            </div>
          </div>

          {p.isValid && (
            <div className="section-block">
              <h3 className="section-heading">CIN Breakdown</h3>
              <div className="cin-anatomy-grid">
                <div className="cin-part">
                  <div className="cin-part-code">{p.raw[0]}</div>
                  <div className="cin-part-label">{p.listingStatus}</div>
                </div>
                <div className="cin-part">
                  <div className="cin-part-code">{p.nicCode}</div>
                  <div className="cin-part-label">NIC industry</div>
                </div>
                <div className="cin-part">
                  <div className="cin-part-code">{p.stateCode}</div>
                  <div className="cin-part-label">State code</div>
                </div>
                <div className="cin-part">
                  <div className="cin-part-code">{p.incorporationYear}</div>
                  <div className="cin-part-label">Inc. year</div>
                </div>
                <div className="cin-part">
                  <div className="cin-part-code">{p.entityType}</div>
                  <div className="cin-part-label">{p.entityTypeLabel.split(' ')[0]}</div>
                </div>
                <div className="cin-part">
                  <div className="cin-part-code">{p.sequenceNumber}</div>
                  <div className="cin-part-label">Reg. seq.</div>
                </div>
              </div>
            </div>
          )}

          {twins.length > 0 && (
            <div className="section-block">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
                <h3 className="section-heading" style={{ margin: 0 }}>
                  {twins.length} other {twins.length === 1 ? 'company' : 'companies'} with a similar name
                </h3>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: 30, padding: '4px 10px', fontSize: '0.76rem' }}
                  onClick={() => onCompareWithTwins([company, ...twins].slice(0, 4))}
                >
                  <GitCompare size={13} aria-hidden="true" />
                  Compare side by side
                </button>
              </div>
              <div className="twin-list">
                {twins.map((peer) => {
                  const pSlug = getStatusSlug(peer.status);
                  return (
                    <button
                      key={peer.cin}
                      type="button"
                      className="twin-item"
                      onClick={() => onSelectTwin(peer.cin)}
                    >
                      <div className="twin-item-main">
                        <div className="twin-item-name">
                          {peer.name}
                          {peer.state === company.state && peer.name === company.name && (
                            <span
                              className="meta-pill pill-twin"
                              style={{ marginLeft: 8, verticalAlign: '1px' }}
                            >
                              Same state &amp; name
                            </span>
                          )}
                        </div>
                        <div className="twin-item-meta">
                          <span className="mono">{peer.cin}</span> · {peer.state} ·{' '}
                          {peer.incorporationYear} · {formatCapitalCompact(peer.paidUpCapitalInr)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <span className={`status-badge status-${pSlug}`} style={{ padding: '2px 8px', fontSize: '0.7rem' }}>
                          {peer.status}
                        </span>
                        <ChevronRight size={15} color="var(--ink-faint)" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${isCompared ? 'btn-primary' : 'btn-secondary'}`}
              disabled={!isCompared && compareFull}
              onClick={() => onToggleCompare(company.cin)}
            >
              <GitCompare size={15} aria-hidden="true" />
              {isCompared ? 'Added to compare' : 'Add to compare'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onCopy(summaryText, 'summary')}
            >
              {copiedKey === 'summary' ? 'Copied summary!' : 'Copy summary'}
            </button>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
