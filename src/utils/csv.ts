import type { Company, CompanyStatus, EntityType, ParsedCin } from '../types/company';
import { computeNormalizedFields } from './search';

const VALID_STATUSES = new Set<CompanyStatus>([
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
]);

/**
 * Minimal RFC-4180 CSV parser that handles quoted fields, escaped quotes (""),
 * and CRLF/LF line endings without external dependencies.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim().length > 0));
}

/**
 * Decodes an Indian MCA 21-character Corporate Identification Number (CIN).
 * Format: [L|U][5-digit NIC][2-letter State][4-digit Year][PTC|PLC][6-digit Seq]
 */
export function parseCin(cin: string): ParsedCin {
  const clean = cin.trim().toUpperCase();
  const match = clean.match(/^([UL])(\d{5})([A-Z]{2})(\d{4})(PTC|PLC)(\d{6})$/);

  if (!match) {
    return {
      raw: clean,
      listingStatus: '—',
      nicCode: '—',
      stateCode: '—',
      incorporationYear: '—',
      entityType: 'PTC',
      entityTypeLabel: 'Private Limited',
      sequenceNumber: '—',
      isValid: false,
    };
  }

  const entityType = match[5] as EntityType;

  return {
    raw: clean,
    listingStatus: match[1] === 'L' ? 'Listed' : 'Unlisted',
    nicCode: match[2],
    stateCode: match[3],
    incorporationYear: match[4],
    entityType,
    entityTypeLabel: entityType === 'PLC' ? 'Public Limited' : 'Private Limited',
    sequenceNumber: match[6],
    isValid: true,
  };
}

/**
 * Converts CSV text into enriched Company records with precomputed search tokens
 * and near-twin collision counts for instant disambiguation.
 */
export function parseCompaniesCsv(csvText: string): Company[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const idx = {
    cin: header.indexOf('company_number'),
    name: header.indexOf('name'),
    oldName: header.indexOf('old_name'),
    state: header.indexOf('state'),
    incorporated: header.indexOf('incorporated'),
    status: header.indexOf('status'),
    capital: header.indexOf('paid_up_capital_inr'),
  };

  const companies: Company[] = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const cin = (r[idx.cin] ?? '').trim();
    const name = (r[idx.name] ?? '').trim();
    if (!cin || !name) continue;

    const oldName = (r[idx.oldName] ?? '').trim();
    const state = (r[idx.state] ?? '').trim();
    const incorporated = (r[idx.incorporated] ?? '').trim();
    const rawStatus = (r[idx.status] ?? '').trim() as CompanyStatus;
    const status: CompanyStatus = VALID_STATUSES.has(rawStatus) ? rawStatus : 'Active';
    const paidUpCapitalInr = Number.parseInt((r[idx.capital] ?? '0').trim(), 10) || 0;

    const parsedCin = parseCin(cin);
    const incYear = Number.parseInt(incorporated.slice(0, 4), 10) || 0;
    const nameNorms = computeNormalizedFields(name);
    const oldNorms = computeNormalizedFields(oldName);

    companies.push({
      cin,
      name,
      oldName,
      state,
      incorporated,
      incorporationYear: incYear,
      status,
      paidUpCapitalInr,
      parsedCin,
      nameFullNorm: nameNorms.fullNorm,
      nameCoreNorm: nameNorms.coreNorm,
      nameTokens: nameNorms.tokens,
      nameCoreTokens: nameNorms.coreTokens,
      oldFullNorm: oldNorms.fullNorm,
      oldCoreNorm: oldNorms.coreNorm,
      oldTokens: oldNorms.tokens,
      oldCoreTokens: oldNorms.coreTokens,
      cinNorm: cin.replace(/[^A-Z0-9]/gi, '').toUpperCase(),
      exactNameCount: 1,
      sameNameStateCount: 1,
      twinGroupCount: 1,
      twinGroupKey: nameNorms.coreNorm,
    });
  }

  // Compute near-twin and exact-duplicate statistics once at load time.
  const exactNameCounts = new Map<string, number>();
  const sameNameStateCounts = new Map<string, number>();
  const twinGroupCounts = new Map<string, number>();

  for (const c of companies) {
    const exactKey = c.name.toLowerCase();
    const nameStateKey = `${exactKey}|${c.state.toLowerCase()}`;
    exactNameCounts.set(exactKey, (exactNameCounts.get(exactKey) ?? 0) + 1);
    sameNameStateCounts.set(nameStateKey, (sameNameStateCounts.get(nameStateKey) ?? 0) + 1);
    twinGroupCounts.set(c.twinGroupKey, (twinGroupCounts.get(c.twinGroupKey) ?? 0) + 1);
  }

  for (const c of companies) {
    const exactKey = c.name.toLowerCase();
    const nameStateKey = `${exactKey}|${c.state.toLowerCase()}`;
    c.exactNameCount = exactNameCounts.get(exactKey) ?? 1;
    c.sameNameStateCount = sameNameStateCounts.get(nameStateKey) ?? 1;
    c.twinGroupCount = twinGroupCounts.get(c.twinGroupKey) ?? 1;
  }

  return companies;
}
