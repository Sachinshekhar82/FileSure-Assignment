import React from 'react';
import { Check, Copy } from 'lucide-react';
import { splitHighlightSegments } from '../utils/format';

export const HighlightedText: React.FC<{
  text: string;
  tokens: string[];
  className?: string;
}> = ({ text, tokens, className }) => {
  const segments = splitHighlightSegments(text, tokens);
  return (
    <span className={className}>
      {segments.map((seg, i) =>
        seg.highlight ? (
          <mark key={i} className="match-hl">
            {seg.text}
          </mark>
        ) : (
          <React.Fragment key={i}>{seg.text}</React.Fragment>
        )
      )}
    </span>
  );
};

export const CopyButton: React.FC<{
  value: string;
  label?: string;
  copied: boolean;
  onCopy: (e: React.MouseEvent) => void;
  className?: string;
}> = ({ value, label = 'Copy CIN', copied, onCopy, className = 'copy-mini-btn' }) => (
  <button
    type="button"
    className={`${className}${copied ? ' is-copied' : ''}`}
    aria-label={copied ? 'Copied' : `${label}: ${value}`}
    title={copied ? 'Copied!' : label}
    onClick={onCopy}
  >
    {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
  </button>
);
