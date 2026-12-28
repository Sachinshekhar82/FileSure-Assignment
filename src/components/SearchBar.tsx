import React, { useEffect, useRef } from 'react';
import { AlertCircle, Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (next: string) => void;
  wasTruncated: boolean;
  truncationLimit: number;
  effectiveQuery: string;
  onSelectSample: (sample: string) => void;
  showSamples: boolean;
}

const SAMPLE_QUERIES: { query: string; tag: string; title: string }[] = [
  { query: 'Manthan Logistics', tag: 'Twins', title: 'Compare 7 similar companies' },
  { query: 'vasundhra chemcals', tag: 'Typo', title: 'Find despite spelling mistake' },
  { query: 'Everline Foods', tag: 'Old name', title: 'Matches a former company name' },
  { query: 'U16488TG1997', tag: 'CIN', title: 'Partial CIN lookup' },
  { query: 'Parvatiya Agro Pvt Ltd', tag: 'Abbrev.', title: 'Handles Pvt Ltd abbreviation' },
];

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  wasTruncated,
  truncationLimit,
  effectiveQuery,
  onSelectSample,
  showSamples,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: press "/" outside inputs to focus search quickly
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <section className="hero-section" aria-label="Search companies">
      <h1 className="hero-title">Find any Indian company record</h1>
      <p className="hero-subtitle">
        Search by registered name, former name, or CIN — spelling mistakes and abbreviations like{' '}
        <span className="mono" style={{ fontSize: '0.86em' }}>Pvt Ltd</span> work automatically.
      </p>

      <div className="search-bar-wrap">
        <div className="search-box">
          <Search className="search-icon" size={20} aria-hidden="true" />
          <label htmlFor="company-search-input" className="sr-only">
            Search by company name, former name, or CIN
          </label>
          <input
            ref={inputRef}
            id="company-search-input"
            type="search"
            className="search-input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Try a company name, former name, or CIN…"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
          />
          <div className="search-actions">
            {value ? (
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  onChange('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                title="Clear search"
              >
                <X size={18} aria-hidden="true" />
              </button>
            ) : (
              <span className="kbd-hint" aria-hidden="true" title="Press / to search">
                /
              </span>
            )}
          </div>
        </div>

        {wasTruncated && (
          <div className="search-notice" role="status">
            <AlertCircle size={16} aria-hidden="true" />
            <span>
              Your search was {value.length.toLocaleString('en-IN')} characters long, so we searched
              the first {truncationLimit} characters:{' '}
              <span className="search-notice-code">&ldquo;{effectiveQuery}&rdquo;</span>
            </span>
          </div>
        )}
      </div>

      {showSamples && (
        <div className="sample-row" aria-label="Example searches">
          <span className="sample-label">Try:</span>
          {SAMPLE_QUERIES.map((item) => (
            <button
              key={item.query}
              type="button"
              className="sample-chip"
              title={item.title}
              onClick={() => onSelectSample(item.query)}
            >
              <span>{item.query}</span>
              <span className="sample-tag">{item.tag}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
