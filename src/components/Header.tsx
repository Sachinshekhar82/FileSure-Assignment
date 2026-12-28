import React from 'react';

interface HeaderProps {
  totalCount: number;
  onReset: () => void;
}

export const Header: React.FC<HeaderProps> = ({ totalCount, onReset }) => (
  <header className="site-header">
    <div className="header-inner">
      <button
        type="button"
        className="brand-link"
        onClick={onReset}
        aria-label="FileSure Company Registry Search — reset to home"
      >
        <svg
          className="brand-mark"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
        >
          <rect width="36" height="36" rx="9" fill="#1E3A8A" />
          <path
            d="M11 10h14a1.5 1.5 0 0 1 1.5 1.5v2.25a.75.75 0 0 1-.75.75H13.5v3.25h9.25a.75.75 0 0 1 .75.75v2.25a.75.75 0 0 1-.75.75H13.5V26a.75.75 0 0 1-.75.75h-2.5A.75.75 0 0 1 9.5 26V11.5A1.5 1.5 0 0 1 11 10Z"
            fill="#FFFFFF"
          />
          <circle cx="25.5" cy="24.5" r="3" fill="#60A5FA" />
        </svg>
        <span className="brand-text">
          <span className="brand-wordmark">FileSure</span>
          <span className="brand-sub">Company Registry Search</span>
        </span>
      </button>

      <div className="header-meta">
        <span className="dataset-pill" title="Client-side index of sample MCA company records">
          <span className="dataset-dot" aria-hidden="true" />
          {totalCount > 0 ? `${totalCount} records indexed` : 'Loading records…'}
        </span>
      </div>
    </div>
  </header>
);
