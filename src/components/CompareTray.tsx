import React from 'react';
import { GitCompare, X } from 'lucide-react';
import type { Company } from '../types/company';

interface CompareTrayProps {
  selected: Company[];
  onRemove: (cin: string) => void;
  onClear: () => void;
  onOpenCompare: () => void;
}

export const CompareTray: React.FC<CompareTrayProps> = ({
  selected,
  onRemove,
  onClear,
  onOpenCompare,
}) => {
  if (selected.length === 0) return null;
  const ready = selected.length >= 2;

  return (
    <div className="compare-tray" role="region" aria-label="Selected companies for comparison">
      <div className="compare-tray-info">
        <strong>{selected.length}</strong> selected
        {!ready && <span style={{ opacity: 0.72 }}> · pick 1 more</span>}
      </div>

      <div className="compare-tray-chips">
        {selected.map((c) => (
          <span key={c.cin} className="tray-chip" title={`${c.name} (${c.cin})`}>
            <span className="tray-chip-text">{c.name}</span>
            <button
              type="button"
              onClick={() => onRemove(c.cin)}
              aria-label={`Remove ${c.name} from comparison`}
            >
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button type="button" className="tray-clear-btn" onClick={onClear}>
          Clear
        </button>
        <button
          type="button"
          className="tray-compare-btn"
          disabled={!ready}
          onClick={onOpenCompare}
        >
          <GitCompare size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} aria-hidden="true" />
          Compare{ready ? ` (${selected.length})` : ''}
        </button>
      </div>
    </div>
  );
};
