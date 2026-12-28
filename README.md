# FileSure — Company Registry Search

A fast, typo-tolerant Indian company search page built over the 600-company sample MCA dataset (`public/data/companies.csv`). Designed for Chartered Accountants, lawyers, and business owners who need to quickly find the right legal entity — even when typing a spelling mistake, an abbreviation, a former name, or a partial CIN.

## What It Does

- **Search by current name, former name, or CIN** — including partial CINs (e.g. `100685`, `U16488TG1997`), messy formatting (`u16488-tg 1997 ptc 100685`), and 1–2 character CIN typos (`U16488GT1997PTC100685`).
- **Typo tolerance & Indian corporate normalization** — uses optimal string alignment (Damerau-Levenshtein) plus light spelling/transliteration folding (`Vasundhara` ↔ `Vasundhra`, `Arohan` ↔ `Aarohan`, `Quilon` ↔ `Quillon`, `Harborly` ↔ `Harbourly`, `chnadika textils` ↔ `Chandika Textiles`) and expands common abbreviations (`Pvt` → `Private`, `Ltd` → `Limited`, `(India)` → `India`, split/joined words like `blue peak` ↔ `Bluepeak`).
- **Smart ranking** — exact current-name matches outrank former-name matches (important because **53 of the 90 former names** in this dataset also match another company's current name). Every result shows *why* it matched (`Exact name`, `Close spelling match`, `Former name match`, `Exact CIN`, etc.).
- **Near-twin disambiguation** — this dataset has **132 exact duplicate name groups** and **28 exact name + same state pairs** (for example, two *Active* `Manthan Logistics Private Limited` companies in Telangana). Every row surfaces CIN, state, entity type (`PTC`/`PLC`), incorporation date + age, paid-up capital in Indian format (`₹4.29 Cr` / `₹6 L`), status, and former name. Click **Compare** on 2–4 records to open a side-by-side table that highlights differing fields.
- **Dynamic filtering & sorting** — filter by State, Status (`Active`, `Amalgamated`, `Under Liquidation`, `Strike Off`), Entity Type (`PTC` Private / `PLC` Public), and `Renamed only`, with live cross-filtered counts.
- **Clear empty states & recovery** — if active filters hide real matches, the page explains it and offers one-click filter removal (`Show all N matches`). For genuine misses, it provides fuzzy `"Did you mean"` suggestions and practical tips.
- **Edge-case handling** — very long pasted queries (e.g. 1,000+ chars) are safely truncated at 120 characters with an inline notice; empty input shows a clean status overview and clickable example queries; state is synced to URL query parameters for shareable links.
- **Responsive & accessible** — clean desktop registry table that adapts cleanly into stacked mobile cards, keyboard shortcut (`/`) to focus search, `Escape` to close modals, WCAG AA contrast, and tabular numerals.

## Dataset Findings (600 Companies)

- **600 records**, valid 21-character MCA-format CINs (`U` Unlisted, 1985–2024)
- **506 Private Limited (`PTC`)** / **94 Public Limited (`PLC`)**
- **Status breakdown**: 339 Active · 91 Amalgamated · 85 Strike Off · 85 Under Liquidation
- **10 States**: UP (70), Delhi (70), Gujarat (67), Rajasthan (65), Karnataka (62), Maharashtra (60), West Bengal (57), Tamil Nadu (52), Kerala (52), Telangana (45)
- **90 companies with a former name** (35 using `Pvt Ltd`, 53 overlapping another company's current name)
- **132 exact-name duplicate groups**, **177 near-twin base-name groups**, **28 same-name + same-state pairs**

## Project Architecture

```text
public/
  data/companies.csv          # Source 600-company dataset
  favicon.svg
src/
  types/company.ts            # Shared TypeScript interfaces
  utils/
    csv.ts                    # RFC-4180 CSV parser, CIN anatomy decoder, twin indexing
    format.ts                 # INR (Cr/L) formatting, dates, safe React highlight splitter
    search.ts                 # Normalization, Damerau-Levenshtein, CIN & name scoring, recovery
    search.test.ts            # Vitest test suite covering real dataset queries & edge cases
  components/
    Header.tsx                # Wordmark and dataset status pill
    SearchBar.tsx             # Search input, "/" shortcut, truncation notice, sample chips
    BrowseOverview.tsx        # Clickable status summary strip when query is empty
    FilterBar.tsx             # State, Type, Renamed-only, Sort, and live Status pills
    CompanyRow.tsx            # Scannable row/card with badges, copy CIN, and Compare toggle
    CompareTray.tsx           # Sticky bottom bar for 1–4 selected records
    CompareModal.tsx          # Side-by-side disambiguation table with diff highlighting
    CompanyDetailModal.tsx    # Full record view, 21-char CIN breakdown, and twin peer links
    EmptyState.tsx            # Filter-conflict recovery and "Did you mean" suggestions
    Shared.tsx                # Safe HighlightedText & CopyButton helpers
  App.tsx                     # Data loading, URL state sync, pagination, modal orchestration
  index.css                   # Responsive CSS design system (no external UI framework)
```

## Running Locally

```bash
npm install
npm run dev
```

## Running Tests & Typecheck

```bash
npm run test
npm run typecheck
npm run build
```

## Deployment

`vite.config.ts` uses `base: './'`, so the built `dist/` folder deploys cleanly to **Vercel**, **Netlify**, or **GitHub Pages** without path configuration changes.

- **Vercel / Netlify**: Connect the GitHub repository; build command `npm run build`, output directory `dist`.
- **GitHub Pages**: Build `dist/` via GitHub Actions or serve via Vercel/Netlify for instant HTTPS previews.
