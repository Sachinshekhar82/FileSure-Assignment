import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCompaniesCsv, parseCin } from './csv';
import { formatCapitalCompact, formatCapitalExact, splitHighlightSegments } from './format';
import { MAX_QUERY_LENGTH, searchCompanies } from './search';
import type { SearchFilters } from '../types/company';

const EMPTY_FILTERS: SearchFilters = {
  state: '',
  status: '',
  entityType: '',
  onlyWithOldName: false,
};

const csvText = readFileSync(resolve(process.cwd(), 'public/data/companies.csv'), 'utf-8');
const companies = parseCompaniesCsv(csvText);

describe('CSV parsing & CIN anatomy', () => {
  it('loads all 600 companies cleanly with zero invalid CINs', () => {
    expect(companies).toHaveLength(600);
    expect(companies.every((c) => c.parsedCin.isValid)).toBe(true);
    expect(companies.filter((c) => c.oldName).length).toBe(90);
  });

  it('decodes MCA 21-char CIN accurately', () => {
    const parsed = parseCin('U16488TG1997PTC100685');
    expect(parsed.listingStatus).toBe('Unlisted');
    expect(parsed.nicCode).toBe('16488');
    expect(parsed.stateCode).toBe('TG');
    expect(parsed.incorporationYear).toBe('1997');
    expect(parsed.entityType).toBe('PTC');
    expect(parsed.sequenceNumber).toBe('100685');
  });

  it('detects near-twins and exact same-name + same-state collisions', () => {
    const manthanTg = companies.filter(
      (c) => c.name === 'Manthan Logistics Private Limited' && c.state === 'Telangana'
    );
    expect(manthanTg).toHaveLength(2);
    expect(manthanTg[0].sameNameStateCount).toBe(2);
    expect(manthanTg[0].exactNameCount).toBe(5);
    expect(manthanTg[0].twinGroupCount).toBe(7);
  });
});

describe('Search engine — names, old names, typos & CINs', () => {
  it('finds exact company name and surfaces all near-twins', () => {
    const res = searchCompanies(companies, 'Manthan Logistics', EMPTY_FILTERS);
    expect(res.results.length).toBe(7);
    // Exact core matches rank above India/Limited variants or old-name matches
    expect(res.results[0].company.name).toBe('Manthan Logistics Private Limited');
    expect(res.results[0].matchedOnOldName).toBe(false);
  });

  it('finds company by former name and tags it clearly', () => {
    const res = searchCompanies(companies, 'Everline Foods', EMPTY_FILTERS);
    expect(res.results.some((r) => r.company.cin === 'U91543WB1991PTC100411')).toBe(true);
    const hit = res.results.find((r) => r.company.cin === 'U91543WB1991PTC100411')!;
    expect(hit.matchedOnOldName).toBe(true);
    expect(hit.company.name).toBe('Quillon Agro India Private Limited');
  });

  it('ranks current registered name above another company whose former name matches', () => {
    const res = searchCompanies(companies, 'Udayan Healthcare Limited', EMPTY_FILTERS);
    expect(res.results.length).toBeGreaterThanOrEqual(2);
    // Current name owner (Delhi, Active) must appear before Vasundhra Packaging (formerly Udayan Healthcare)
    expect(res.results[0].company.name).toBe('Udayan Healthcare Limited');
    expect(res.results[0].matchedOnOldName).toBe(false);
    const oldHit = res.results.find((r) => r.company.cin === 'U86586MH2014PLC102740');
    expect(oldHit?.matchedOnOldName).toBe(true);
  });

  it('handles spelling mistakes, transpositions, and Indian transliteration variants', () => {
    const typoCases: [string, string][] = [
      ['vasundhra chemcals', 'Vasundhra Chemicals'],
      ['Vasundhara Chemicals', 'Vasundhra Chemicals'],
      ['chnadika textils', 'Chandika Textiles'],
      ['manthn logisitcs', 'Manthan Logistics'],
      ['arohan stels', 'Aarohan Steels'],
      ['quilon trading', 'Quillon Trading'],
      ['harborly electricls', 'Harbourly Electricals'],
      ['westbrook steels', 'Westbrooke Steels'],
      ['sahyadri foods', 'Sahyadriya Foods'],
      ['kaveri trading', 'Kaveriya Trading'],
    ];

    for (const [query, expectedSubstr] of typoCases) {
      const res = searchCompanies(companies, query, EMPTY_FILTERS);
      expect(res.results.length, `Expected hits for "${query}"`).toBeGreaterThan(0);
      expect(
        res.results[0].company.name.toLowerCase(),
        `Expected top result for "${query}" to include "${expectedSubstr}"`
      ).toContain(expectedSubstr.toLowerCase());
    }
  });

  it('handles corporate abbreviations and (India) parentheticals', () => {
    const abbrev = searchCompanies(companies, 'Parvatiya Agro Pvt Ltd', EMPTY_FILTERS);
    expect(abbrev.results.some((r) => r.company.name === 'Parvatiya Agro Private Limited')).toBe(true);

    const parens = searchCompanies(companies, 'Girnar Infra India Ltd', EMPTY_FILTERS);
    expect(parens.results.some((r) => r.company.name === 'Girnar Infra (India) Limited')).toBe(true);

    const split = searchCompanies(companies, 'blue peak software', EMPTY_FILTERS);
    expect(split.results.some((r) => r.company.name.includes('Bluepeak Software'))).toBe(true);

    const splitHealth = searchCompanies(companies, 'lotus field health care', EMPTY_FILTERS);
    expect(splitHealth.results.some((r) => r.company.name.includes('Lotusfield Healthcare'))).toBe(true);

    const splitWest = searchCompanies(companies, 'west brooke steels', EMPTY_FILTERS);
    expect(splitWest.results.some((r) => r.company.name.includes('Westbrooke Steels'))).toBe(true);
  });

  it('matches exact CIN, lowercase/spaced CIN, partial CIN, and 1-swap CIN typo', () => {
    const exact = searchCompanies(companies, 'U16488TG1997PTC100685', EMPTY_FILTERS);
    expect(exact.results[0].company.cin).toBe('U16488TG1997PTC100685');
    expect(exact.results[0].matchKind).toBe('exact-cin');

    const messy = searchCompanies(companies, 'u16488-tg 1997-ptc 100685', EMPTY_FILTERS);
    expect(messy.results[0].company.cin).toBe('U16488TG1997PTC100685');

    const tail = searchCompanies(companies, '100685', EMPTY_FILTERS);
    expect(tail.results[0].company.cin).toBe('U16488TG1997PTC100685');
    expect(tail.results[0].matchKind).toBe('partial-cin');

    const prefix = searchCompanies(companies, 'U16488TG1997', EMPTY_FILTERS);
    expect(prefix.results.some((r) => r.company.cin === 'U16488TG1997PTC100685')).toBe(true);

    const swapped = searchCompanies(companies, 'U16488GT1997PTC100685', EMPTY_FILTERS);
    expect(swapped.results[0].company.cin).toBe('U16488TG1997PTC100685');
    expect(swapped.results[0].matchKind).toBe('fuzzy-cin');
  });

  it('filters by state, status, entity type, and renamed-only accurately', () => {
    const filtered = searchCompanies(companies, '', {
      state: 'Maharashtra',
      status: 'Active',
      entityType: 'PTC',
      onlyWithOldName: true,
    });
    expect(filtered.results.length).toBeGreaterThan(0);
    for (const r of filtered.results) {
      expect(r.company.state).toBe('Maharashtra');
      expect(r.company.status).toBe('Active');
      expect(r.company.parsedCin.entityType).toBe('PTC');
      expect(r.company.oldName).not.toBe('');
    }
  });
});

describe('Edge cases & recovery', () => {
  it('returns zero results (no spam) for pure gibberish queries', () => {
    const res = searchCompanies(companies, 'zzzzqqqqxxxx999', EMPTY_FILTERS);
    expect(res.results).toHaveLength(0);
    expect(res.filterConflict).toBeNull();
  });

  it('detects when active filters hide matching companies', () => {
    const res = searchCompanies(companies, 'Kaveriya Foods', {
      ...EMPTY_FILTERS,
      state: 'Kerala',
      status: 'Strike Off',
    });
    expect(res.results).toHaveLength(0);
    expect(res.filterConflict).not.toBeNull();
    expect(res.filterConflict!.unfilteredCount).toBeGreaterThan(0);
  });

  it('truncates very long queries safely without slowing down', () => {
    const hugeQuery = `Manthan Logistics ${'extra '.repeat(350)}`;
    const res = searchCompanies(companies, hugeQuery, EMPTY_FILTERS);
    expect(res.wasTruncated).toBe(true);
    expect(res.effectiveQuery.length).toBeLessThanOrEqual(MAX_QUERY_LENGTH);
    expect(res.tookMs).toBeLessThan(500);
  });

  it('returns clickable suggestions for unmatchable near-miss strings', () => {
    const res = searchCompanies(companies, 'KaveriyaXYZ', EMPTY_FILTERS);
    expect(res.results).toHaveLength(0);
    expect(res.suggestions.length).toBeGreaterThan(0);
    expect(res.suggestions.some((s) => s.text.toLowerCase().includes('kaveriya'))).toBe(true);
  });
});

describe('Formatting & safe highlighting', () => {
  it('formats Indian rupee capital accurately in compact and exact forms', () => {
    expect(formatCapitalCompact(42_900_000)).toBe('₹4.29 Cr');
    expect(formatCapitalCompact(142_000_000)).toBe('₹14.2 Cr');
    expect(formatCapitalCompact(600_000)).toBe('₹6 L');
    expect(formatCapitalCompact(450_000)).toBe('₹4.5 L');
    expect(formatCapitalExact(42_900_000)).toBe('₹4,29,00,000');
  });

  it('splits highlight segments safely without overlapping bugs', () => {
    const segs = splitHighlightSegments('Manthan Logistics Private Limited', ['manth', 'log']);
    expect(segs.filter((s) => s.highlight).map((s) => s.text)).toEqual(['Manth', 'Log']);
  });
});
