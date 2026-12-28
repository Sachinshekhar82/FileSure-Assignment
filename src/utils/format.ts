import type { CompanyStatus } from '../types/company';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

/**
 * Formats INR into crisp Indian scale units (Cr / L) for quick scanning
 * while keeping exact formatting available for tooltips and detail views.
 */
export function formatCapitalCompact(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '—';
  if (amount >= 1_00_00_000) {
    const cr = amount / 1_00_00_000;
    return `₹${cr >= 10 ? cr.toFixed(1) : cr.toFixed(2)} Cr`;
  }
  if (amount >= 1_00_000) {
    const lakh = amount / 1_00_000;
    return `₹${lakh.toFixed(lakh % 1 === 0 ? 0 : 1)} L`;
  }
  return `₹${inrFormatter.format(amount)}`;
}

export function formatCapitalExact(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '—';
  return `₹${inrFormatter.format(amount)}`;
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatDate(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return isoDate || '—';
  const monthIdx = Number.parseInt(m[2], 10) - 1;
  const day = Number.parseInt(m[3], 10);
  return `${day} ${MONTHS[monthIdx] ?? m[2]} ${m[1]}`;
}

export function getCompanyAgeLabel(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const year = Number.parseInt(m[1], 10);
  const currentYear = new Date().getFullYear();
  const diff = currentYear - year;
  if (diff <= 0) return 'New';
  return diff === 1 ? '1 yr' : `${diff} yrs`;
}

export function getStatusSlug(status: CompanyStatus): string {
  switch (status) {
    case 'Active':
      return 'active';
    case 'Amalgamated':
      return 'amalgamated';
    case 'Under Liquidation':
      return 'liquidation';
    case 'Strike Off':
      return 'strike-off';
  }
}

export function getStatusExplanation(status: CompanyStatus): string {
  switch (status) {
    case 'Active':
      return 'Incorporated and operational under MCA records.';
    case 'Amalgamated':
      return 'Merged into another entity via scheme of amalgamation.';
    case 'Under Liquidation':
      return 'Currently undergoing winding-up / liquidation proceedings.';
    case 'Strike Off':
      return 'Removed from the Register of Companies by the RoC.';
  }
}

/**
 * Splits text into matched/unmatched segments for clean, safe React highlighting
 * (never uses dangerouslySetInnerHTML).
 */
export function splitHighlightSegments(
  text: string,
  tokens: string[]
): { text: string; highlight: boolean }[] {
  if (!text || tokens.length === 0) {
    return [{ text, highlight: false }];
  }

  const cleanTokens = Array.from(
    new Set(
      tokens
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);

  if (cleanTokens.length === 0) {
    return [{ text, highlight: false }];
  }

  const lower = text.toLowerCase();
  const ranges: { start: number; end: number }[] = [];

  for (const token of cleanTokens) {
    let from = 0;
    while (from < lower.length) {
      const idx = lower.indexOf(token, from);
      if (idx === -1) break;
      ranges.push({ start: idx, end: idx + token.length });
      from = idx + token.length;
    }
  }

  if (ranges.length === 0) {
    return [{ text, highlight: false }];
  }

  // Merge overlapping ranges
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: { start: number; end: number }[] = [ranges[0]];
  for (let i = 1; i < ranges.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = ranges[i];
    if (curr.start <= prev.end) {
      prev.end = Math.max(prev.end, curr.end);
    } else {
      merged.push(curr);
    }
  }

  const segments: { text: string; highlight: boolean }[] = [];
  let cursor = 0;
  for (const r of merged) {
    if (r.start > cursor) {
      segments.push({ text: text.slice(cursor, r.start), highlight: false });
    }
    segments.push({ text: text.slice(r.start, r.end), highlight: true });
    cursor = r.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlight: false });
  }
  return segments;
}

export function truncateMiddle(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  const keep = Math.max(4, Math.floor((maxLen - 1) / 2));
  return `${str.slice(0, keep)}…${str.slice(-keep)}`;
}
