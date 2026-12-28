import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Company } from '../types/company';
import {
  formatCapitalCompact,
  formatCapitalExact,
  formatDate,
  getCompanyAgeLabel,
  getStatusSlug,
} from '../utils/format';

interface CompareModalProps {
  companies: Company[];
  onClose: () => void;
  onRemove: (cin: string) => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  companies,
  onClose,
  onRemove,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const rows: {
    label: string;
    values: string[];
    render: (c: Company) => React.ReactNode;
  }[] = [
    {
      label: 'CIN',
      values: companies.map((c) => c.cin),
      render: (c) => <span className="mono">{c.cin}</span>,
    },
    {
      label: 'Status',
      values: companies.map((c) => c.status),
      render: (c) => {
        const slug = getStatusSlug(c.status);
        return (
          <span className={`status-badge status-${slug}`}>
            <span className={`status-dot dot-${slug}`} aria-hidden="true" />
            {c.status}
          </span>
        );
      },
    },
    {
      label: 'State (RoC)',
      values: companies.map((c) => c.state),
      render: (c) => `${c.state} (${c.parsedCin.stateCode})`,
    },
    {
      label: 'Entity Type',
      values: companies.map((c) => c.parsedCin.entityTypeLabel),
      render: (c) => `${c.parsedCin.entityTypeLabel} (${c.parsedCin.entityType})`,
    },
    {
      label: 'Incorporated',
      values: companies.map((c) => c.incorporated),
      render: (c) => (
        <>
          {formatDate(c.incorporated)}{' '}
          <span style={{ color: 'var(--ink-faint)', fontSize: '0.8em' }}>
            ({getCompanyAgeLabel(c.incorporated)})
          </span>
        </>
      ),
    },
    {
      label: 'Paid-up Capital',
      values: companies.map((c) => String(c.paidUpCapitalInr)),
      render: (c) => (
        <>
          <strong>{formatCapitalCompact(c.paidUpCapitalInr)}</strong>
          <div style={{ fontSize: '0.74rem', color: 'var(--ink-faint)' }}>
            {formatCapitalExact(c.paidUpCapitalInr)}
          </div>
        </>
      ),
    },
    {
      label: 'Former Name',
      values: companies.map((c) => c.oldName || '—'),
      render: (c) => c.oldName || <span style={{ color: 'var(--ink-faint)' }}>None recorded</span>,
    },
    {
      label: 'NIC Industry Code',
      values: companies.map((c) => c.parsedCin.nicCode),
      render: (c) => <span className="mono">{c.parsedCin.nicCode}</span>,
    },
  ];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel is-wide">
        <div className="modal-header">
          <div>
            <h2 id="compare-modal-title" className="modal-title">
              Compare {companies.length} companies side by side
            </h2>
            <p className="modal-subtitle">
              Quickly verify which legal entity you are dealing with before filing or contracting.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close comparison"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <div className="diff-legend">
            <span className="diff-swatch" aria-hidden="true" />
            Highlighted rows differ between the selected companies
          </div>

          <div className="compare-scroll">
            <table className="compare-table">
              <thead>
                <tr>
                  <th>Field</th>
                  {companies.map((c) => (
                    <th key={c.cin}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                        <span>{c.name}</span>
                        {companies.length > 2 && (
                          <button
                            type="button"
                            className="copy-mini-btn"
                            title="Remove from comparison"
                            aria-label={`Remove ${c.name}`}
                            onClick={() => onRemove(c.cin)}
                          >
                            <X size={14} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const unique = new Set(row.values);
                  const differs = unique.size > 1;
                  return (
                    <tr key={row.label} className={differs ? 'is-diff' : undefined}>
                      <th scope="row">{row.label}</th>
                      {companies.map((c) => (
                        <td key={c.cin}>{row.render(c)}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="modal-footer">
          <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
            Tip: Look at CIN, state, and incorporation date first to avoid near-twin mistakes.
          </span>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
