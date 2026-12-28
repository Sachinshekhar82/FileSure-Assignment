import type {
  Company,
  CompanyStatus,
  FilterConflictInfo,
  MatchKind,
  SearchFilters,
  SearchResponse,
  SearchResult,
  SortOption,
  Suggestion,
} from '../types/company';

/**
 * Safety cap so pasting a massive paragraph or random string never stalls the browser
 * or overflows UI banners.
 */
export const MAX_QUERY_LENGTH = 120;
const MAX_TOKENS = 8;

const ABBREVIATION_MAP: Record<string, string> = {
  pvt: 'private',
  priv: 'private',
  prv: 'private',
  pv: 'private',
  ltd: 'limited',
  lmtd: 'limited',
  lim: 'limited',
  co: 'company',
  ind: 'india',
  inds: 'india',
  intl: 'international',
  tech: 'software',
  health: 'health',
  infra: 'infra',
  log: 'logistics',
  mfg: 'manufacturing',
};

const BOILERPLATE_TOKENS = new Set([
  'private',
  'limited',
  'india',
  'company',
  'the',
  'and',
  'of',
  'm',
  's',
]);

const STATUS_PRIORITY: Record<CompanyStatus, number> = {
  Active: 0,
  Amalgamated: 1,
  'Under Liquidation': 2,
  'Strike Off': 3,
};

export function truncateQuery(raw: string): {
  effective: string;
  wasTruncated: boolean;
} {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= MAX_QUERY_LENGTH) {
    return { effective: cleaned, wasTruncated: false };
  }
  const sliced = cleaned.slice(0, MAX_QUERY_LENGTH);
  const lastSpace = sliced.lastIndexOf(' ');
  const effective =
    lastSpace >= MAX_QUERY_LENGTH * 0.7 ? sliced.slice(0, lastSpace).trim() : sliced.trim();
  return { effective, wasTruncated: true };
}

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[()[\]{}.,;:'"`/\\|&_-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function expandToken(token: string): string {
  return ABBREVIATION_MAP[token] ?? token;
}

export function computeNormalizedFields(input: string): {
  fullNorm: string;
  coreNorm: string;
  tokens: string[];
  coreTokens: string[];
} {
  if (!input) {
    return { fullNorm: '', coreNorm: '', tokens: [], coreTokens: [] };
  }
  const rawTokens = normalizeText(input)
    .split(' ')
    .filter(Boolean)
    .map(expandToken);
  const coreTokens = rawTokens.filter((t) => !BOILERPLATE_TOKENS.has(t));
  return {
    fullNorm: rawTokens.join(' '),
    coreNorm: coreTokens.join(' '),
    tokens: rawTokens,
    coreTokens: coreTokens.length > 0 ? coreTokens : rawTokens,
  };
}

/**
 * Light Indian-English spelling / transliteration folding used as a secondary check
 * so e.g. "Vasundhara" <-> "Vasundhra", "Arohan" <-> "Aarohan", "Quilon" <-> "Quillon",
 * "Harborly" <-> "Harbourly", "Westbrook" <-> "Westbrooke" score cleanly.
 */
function foldSpelling(token: string): string {
  return token
    .toLowerCase()
    .replace(/ph/g, 'f')
    .replace(/ou/g, 'o')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/e$/g, '');
}

/**
 * Optimal string alignment (Damerau-Levenshtein) distance: counts insertions, deletions,
 * substitutions, and adjacent transpositions ("chnadika" -> "chandika" is distance 1).
 */
export function damerauLevenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;

  const dp: number[][] = Array.from({ length: la + 1 }, () => new Array<number>(lb + 1).fill(0));
  for (let i = 0; i <= la; i++) dp[i][0] = i;
  for (let j = 0; j <= lb; j++) dp[0][j] = j;

  for (let i = 1; i <= la; i++) {
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, dp[i - 2][j - 2] + 1); // transposition
      }
      dp[i][j] = val;
    }
  }
  return dp[la][lb];
}

function maxEditsForToken(len: number): number {
  if (len <= 3) return 0;
  if (len <= 5) return 1;
  if (len <= 9) return 2;
  return 3;
}

interface TokenMatch {
  similarity: number; // 0..1
  exact: boolean;
  prefix: boolean;
  matchedTargetToken: string;
}

/**
 * Matches a single query token against candidate tokens, returning the best hit.
 */
function matchTokenAgainstList(
  queryToken: string,
  targetTokens: string[]
): TokenMatch | null {
  let best: TokenMatch | null = null;
  const qLen = queryToken.length;
  const qFold = foldSpelling(queryToken);
  const maxDist = maxEditsForToken(qLen);

  for (const target of targetTokens) {
    if (queryToken === target) {
      return { similarity: 1, exact: true, prefix: false, matchedTargetToken: target };
    }

    // Prefix match (only meaningful for 3+ char tokens, e.g. "manth" -> "manthan")
    if (qLen >= 3 && target.startsWith(queryToken)) {
      const ratio = 0.88 + 0.1 * (qLen / target.length);
      if (!best || ratio > best.similarity) {
        best = {
          similarity: Math.min(0.98, ratio),
          exact: false,
          prefix: true,
          matchedTargetToken: target,
        };
      }
      continue;
    }

    // Skip DP when length difference already exceeds max allowed edits
    if (Math.abs(qLen - target.length) > Math.max(maxDist, 2)) {
      continue;
    }

    // Phonetic/transliteration folding check (e.g. "arohan" vs "aarohan", "vasundhra" vs "vasundhara")
    const tFold = foldSpelling(target);
    if (qLen >= 4 && qFold === tFold) {
      const sim = 0.94;
      if (!best || sim > best.similarity) {
        best = { similarity: sim, exact: false, prefix: false, matchedTargetToken: target };
      }
      continue;
    }

    // Raw Damerau-Levenshtein distance
    const dist = damerauLevenshtein(queryToken, target);
    const effectiveMax = Math.max(
      maxEditsForToken(Math.min(qLen, target.length)),
      Math.min(maxDist, 2)
    );
    if (dist <= effectiveMax) {
      const maxLen = Math.max(qLen, target.length);
      const sim = 1 - dist / (maxLen + 0.35);
      // Guard against very short tokens matching unrelated words
      if (sim >= 0.62 && (!best || sim > best.similarity)) {
        best = { similarity: sim, exact: false, prefix: false, matchedTargetToken: target };
      }
      continue;
    }

    // Folded distance for combined vowel/double-letter typos (e.g. "vasundhra" + missing letter)
    if (qLen >= 5 && Math.abs(qFold.length - tFold.length) <= 2) {
      const fDist = damerauLevenshtein(qFold, tFold);
      if (fDist <= 1 && qFold.length >= 4) {
        const sim = Math.max(0.7, 0.9 - fDist * 0.14);
        if (!best || sim > best.similarity) {
          best = { similarity: sim, exact: false, prefix: false, matchedTargetToken: target };
        }
      }
    }
  }

  return best;
}

/**
 * Collapses adjacent query tokens ONLY where their concatenation matches a target token,
 * so "blue peak software" -> ["bluepeak", "software"] and "health care" -> ["healthcare"].
 */
function collapseMatchedPairs(queryTokens: string[], targetTokens: string[]): string[] {
  if (queryTokens.length < 2) return queryTokens;
  const targetSet = new Set(targetTokens);
  const result: string[] = [];
  let i = 0;
  while (i < queryTokens.length) {
    if (i < queryTokens.length - 1) {
      const joined = queryTokens[i] + queryTokens[i + 1];
      if (targetSet.has(joined)) {
        result.push(joined);
        i += 2;
        continue;
      }
    }
    result.push(queryTokens[i]);
    i++;
  }
  return result;
}

function isCinLike(rawClean: string): boolean {
  if (rawClean.length < 4 || rawClean.length > 24) return false;
  if (/\s/.test(rawClean)) return false;
  const digits = (rawClean.match(/\d/g) ?? []).length;
  // Pure sequence digits (e.g. "100685") or mixed alphanumeric CIN fragments (e.g. "U16488TG", "TG1997")
  return digits >= 4 || (/^[UL]\d{2,}/.test(rawClean)) || (/^[A-Z]{2}\d{2,}/.test(rawClean));
}

function evaluateCinMatch(
  queryCin: string,
  company: Company
): { score: number; matchKind: MatchKind; matchLabel: string } | null {
  if (!isCinLike(queryCin)) return null;

  const target = company.cinNorm;
  if (queryCin === target) {
    return { score: 1000, matchKind: 'exact-cin', matchLabel: 'Exact CIN' };
  }

  // Exact substring match (e.g., last 6 digits, state+year, prefix)
  if (target.includes(queryCin)) {
    const posBonus = target.startsWith(queryCin) ? 30 : target.endsWith(queryCin) ? 20 : 0;
    const lenRatio = queryCin.length / target.length;
    return {
      score: 830 + Math.round(lenRatio * 90) + posBonus,
      matchKind: 'partial-cin',
      matchLabel: 'CIN match',
    };
  }

  // Typo-tolerant CIN match when user enters nearly a full CIN (length 15..23)
  if (queryCin.length >= 15 && queryCin.length <= 23) {
    const dist = damerauLevenshtein(queryCin, target);
    if (dist <= 2) {
      return {
        score: dist === 1 ? 760 : 700,
        matchKind: 'fuzzy-cin',
        matchLabel: `CIN close match (${dist} char${dist > 1 ? 's' : ''})`,
      };
    }
  }

  return null;
}

interface FieldEval {
  score: number;
  isExact: boolean;
  isFuzzy: boolean;
  matchedTokens: string[];
  allCoreMatched: boolean;
}

function evaluateNameField(
  queryFullNorm: string,
  queryRawTokens: string[],
  queryCoreTokens: string[],
  targetFullNorm: string,
  targetCoreNorm: string,
  targetCoreTokens: string[],
  targetAllTokens: string[],
  wantsPrivate: boolean,
  wantsPublicOnly: boolean,
  companyIsPublic: boolean
): FieldEval | null {
  if (!targetFullNorm) return null;

  // Collapse adjacent split pairs ONLY when they match a real target token
  // e.g. "blue peak software" -> ["bluepeak", "software"], "health care" -> ["healthcare"]
  const qCorePool = queryCoreTokens.length > 0 ? queryCoreTokens : queryRawTokens;
  const qEffectivePool = collapseMatchedPairs(qCorePool, targetCoreTokens);

  // If user literally typed the full exact name (after expanding Pvt/Ltd & stripping parens)
  if (queryFullNorm === targetFullNorm) {
    let score = 950;
    if (wantsPrivate && !companyIsPublic) score += 8;
    if (wantsPublicOnly && companyIsPublic) score += 8;
    return {
      score,
      isExact: true,
      isFuzzy: false,
      matchedTokens: qCorePool,
      allCoreMatched: true,
    };
  }

  // Exact core name match (e.g. "manthan logistics" matches "Manthan Logistics Private Limited")
  const queryCoreNorm = qCorePool.join(' ');
  const isExactCore = queryCoreNorm.length > 0 && queryCoreNorm === targetCoreNorm;

  let matchedCount = 0;
  let exactCount = 0;
  let prefixCount = 0;
  let simSum = 0;
  const matchedHighlightTokens: string[] = [];

  for (const qt of qEffectivePool) {
    // Match against core tokens first, then full tokens if needed
    const hit =
      matchTokenAgainstList(qt, targetCoreTokens) ??
      matchTokenAgainstList(qt, targetAllTokens);
    if (hit) {
      matchedCount++;
      simSum += hit.similarity;
      if (hit.exact) exactCount++;
      if (hit.prefix) prefixCount++;
      matchedHighlightTokens.push(hit.matchedTargetToken);
      if (qt !== hit.matchedTargetToken) {
        matchedHighlightTokens.push(qt);
      }
    }
  }

  // Handle single joined token like "bluepeak" vs split target or vice versa
  if (matchedCount === 0 && qCorePool.length === 1) {
    const joinedTarget = targetCoreTokens.join('');
    if (qCorePool[0].length >= 5 && joinedTarget.startsWith(qCorePool[0])) {
      matchedCount = 1;
      simSum = 0.85;
      matchedHighlightTokens.push(...targetCoreTokens);
    }
  }

  // Strictly handle single-token / multi-token requirements to prevent noisy junk
  const needed = qEffectivePool.length;
  if (matchedCount === 0) return null;

  // For 1-2 tokens, require every core token to match.
  // For 3+ tokens, allow at most 1 missing token with a steep penalty (helps long queries).
  if (needed <= 2 && matchedCount < needed) return null;
  if (needed >= 3 && matchedCount < needed - 1) return null;

  const avgSim = simSum / needed;
  const allCoreMatched = matchedCount === needed;
  const isFuzzy = exactCount < needed && prefixCount + exactCount < needed;

  // Score calculation:
  // Exact full match: 950
  // Exact core match (all core tokens exact): 860 - 920
  // Prefix / exact subset match: 720 - 850
  // Fuzzy match (with typos): 480 - 710
  let score = 0;
  if (isExactCore) {
    score = 880;
  } else if (exactCount === needed) {
    score = 800 + Math.round((matchedCount / Math.max(targetCoreTokens.length, 1)) * 60);
  } else if (!isFuzzy) {
    score = Math.round(690 + avgSim * 120);
  } else {
    score = Math.round(450 + avgSim * 250);
  }

  if (!allCoreMatched) score -= 120;

  // Slightly favor shorter/closer target names (e.g., "Manthan Logistics Private Limited" over
  // "Manthan Logistics India Private Limited" when searching "Manthan Logistics").
  const extraTargetTokens = Math.max(0, targetCoreTokens.length - qCorePool.length);
  score -= extraTargetTokens * 8;

  // Favor matching entity-type intent if user explicitly typed "pvt" / "private" / "limited"
  if (wantsPrivate && !companyIsPublic) score += 16;
  if (wantsPrivate && companyIsPublic) score -= 24;
  if (wantsPublicOnly && companyIsPublic) score += 16;
  if (wantsPublicOnly && !companyIsPublic) score -= 16;

  // Slight boost if raw query is an exact contiguous substring (preserves phrase ordering)
  if (queryFullNorm.length >= 4 && targetFullNorm.includes(queryFullNorm)) {
    score += 22;
  }

  return {
    score,
    isExact: isExactCore,
    isFuzzy,
    matchedTokens: matchedHighlightTokens,
    allCoreMatched,
  };
}

function evaluateCompany(
  company: Company,
  queryRaw: string,
  queryCin: string,
  queryFullNorm: string,
  queryRawTokens: string[],
  queryCoreTokens: string[],
  wantsPrivate: boolean,
  wantsPublicOnly: boolean
): SearchResult | null {
  // 1. Check CIN first (highest precision for CAs & lawyers)
  const cinHit = evaluateCinMatch(queryCin, company);
  if (cinHit) {
    return {
      company,
      score: cinHit.score,
      matchKind: cinHit.matchKind,
      matchLabel: cinHit.matchLabel,
      matchedField: 'cin',
      matchedOnOldName: false,
      matchedTokens: [queryCin],
    };
  }

  // 2. If query is purely boilerplate (e.g. just "pvt ltd" or "india"), match by entity type / token
  if (queryCoreTokens.length === 0 && queryRawTokens.length > 0) {
    const hasMatch = queryRawTokens.every((t) => company.nameTokens.includes(t));
    const oldMatch =
      !hasMatch &&
      company.oldTokens.length > 0 &&
      queryRawTokens.every((t) => company.oldTokens.includes(t));
    if (hasMatch || oldMatch) {
      return {
        company,
        score: hasMatch ? 500 : 420,
        matchKind: hasMatch ? 'partial-name' : 'partial-old-name',
        matchLabel: hasMatch ? 'Name suffix match' : 'Former name match',
        matchedField: hasMatch ? 'name' : 'oldName',
        matchedOnOldName: oldMatch,
        matchedTokens: queryRawTokens,
      };
    }
    return null;
  }

  // 3. Evaluate current registered name
  const nameEval = evaluateNameField(
    queryFullNorm,
    queryRawTokens,
    queryCoreTokens,
    company.nameFullNorm,
    company.nameCoreNorm,
    company.nameCoreTokens,
    company.nameTokens,
    wantsPrivate,
    wantsPublicOnly,
    company.parsedCin.entityType === 'PLC'
  );

  // 4. Evaluate former name (old_name)
  const oldEval = company.oldName
    ? evaluateNameField(
        queryFullNorm,
        queryRawTokens,
        queryCoreTokens,
        company.oldFullNorm,
        company.oldCoreNorm,
        company.oldCoreTokens,
        company.oldTokens,
        wantsPrivate,
        wantsPublicOnly,
        company.parsedCin.entityType === 'PLC'
      )
    : null;

  // Prefer current name over former name when both match so active records stay on top!
  if (nameEval && (!oldEval || nameEval.score >= oldEval.score - 25)) {
    const matchKind: MatchKind = nameEval.isExact
      ? 'exact-name'
      : nameEval.isFuzzy
        ? 'fuzzy-name'
        : 'partial-name';
    const matchLabel = nameEval.isExact
      ? 'Exact name'
      : nameEval.isFuzzy
        ? 'Close spelling match'
        : 'Name match';
    return {
      company,
      score: nameEval.score,
      matchKind,
      matchLabel,
      matchedField: 'name',
      matchedOnOldName: false,
      matchedTokens: nameEval.matchedTokens,
    };
  }

  if (oldEval) {
    // Slightly below equivalent current-name matches so current owners appear first
    const adjustedScore = oldEval.score - 45;
    const matchKind: MatchKind = oldEval.isExact
      ? 'exact-old-name'
      : oldEval.isFuzzy
        ? 'fuzzy-old-name'
        : 'partial-old-name';
    const matchLabel = oldEval.isFuzzy
      ? 'Former name (spelling match)'
      : 'Former name match';
    return {
      company,
      score: adjustedScore,
      matchKind,
      matchLabel,
      matchedField: 'oldName',
      matchedOnOldName: true,
      matchedTokens: oldEval.matchedTokens,
    };
  }

  // Edge case: query matches a state name cleanly (e.g. "maharashtra")
  if (queryRaw.length >= 4 && company.state.toLowerCase() === queryRaw.toLowerCase()) {
    return {
      company,
      score: 400,
      matchKind: 'partial-name',
      matchLabel: `State: ${company.state}`,
      matchedField: 'none',
      matchedOnOldName: false,
      matchedTokens: [],
    };
  }

  return null;
}

function matchesFilters(company: Company, filters: SearchFilters): boolean {
  if (filters.state && company.state !== filters.state) return false;
  if (filters.status && company.status !== filters.status) return false;
  if (filters.entityType && company.parsedCin.entityType !== filters.entityType) return false;
  if (filters.onlyWithOldName && !company.oldName) return false;
  return true;
}

function sortResults(
  results: SearchResult[],
  sort: SortOption,
  isBrowsing: boolean
): SearchResult[] {
  return [...results].sort((a, b) => {
    switch (sort) {
      case 'name-asc':
        return a.company.name.localeCompare(b.company.name) || a.company.state.localeCompare(b.company.state);
      case 'capital-desc':
        return b.company.paidUpCapitalInr - a.company.paidUpCapitalInr || a.company.name.localeCompare(b.company.name);
      case 'capital-asc':
        return a.company.paidUpCapitalInr - b.company.paidUpCapitalInr || a.company.name.localeCompare(b.company.name);
      case 'incorporated-desc':
        return b.company.incorporated.localeCompare(a.company.incorporated);
      case 'incorporated-asc':
        return a.company.incorporated.localeCompare(b.company.incorporated);
      case 'relevance':
      default:
        if (!isBrowsing && b.score !== a.score) {
          return b.score - a.score;
        }
        // Tie-breaker: Active first, then alphabetical, then newest incorporation
        const sDiff = STATUS_PRIORITY[a.company.status] - STATUS_PRIORITY[b.company.status];
        if (sDiff !== 0) return sDiff;
        const nDiff = a.company.name.localeCompare(b.company.name);
        if (nDiff !== 0) return nDiff;
        return b.company.incorporated.localeCompare(a.company.incorporated);
    }
  });
}

function buildSuggestions(query: string, companies: Company[]): Suggestion[] {
  const cleanTokens = normalizeText(query)
    .split(' ')
    .filter(Boolean)
    .map(expandToken)
    .filter((t) => !BOILERPLATE_TOKENS.has(t) && t.length >= 3)
    .slice(0, 3);

  if (cleanTokens.length === 0) return [];

  // Score unique base brand+sector candidates with relaxed edit tolerance
  const seen = new Set<string>();
  const scored: { suggestion: Suggestion; score: number }[] = [];

  for (const c of companies) {
    const candidates: { text: string; tokens: string[]; kind: 'name' | 'oldName' }[] = [
      {
        text: c.name.replace(/\s*\(India\)|\s+India/gi, '').replace(/\s+(Private\s+)?Limited$/i, '').trim(),
        tokens: c.nameCoreTokens,
        kind: 'name',
      },
    ];
    if (c.oldName) {
      candidates.push({
        text: c.oldName.replace(/\s*\(India\)|\s+India/gi, '').replace(/\s+(Private\s+)?Limited|\s+Pvt\s+Ltd$/i, '').trim(),
        tokens: c.oldCoreTokens,
        kind: 'oldName',
      });
    }

    for (const cand of candidates) {
      const key = cand.text.toLowerCase();
      if (!key || seen.has(key)) continue;

      let bestSim = 0;
      let matched = 0;
      for (const qt of cleanTokens) {
        const qf = foldSpelling(qt);
        let tokBest = 0;
        for (const tt of cand.tokens) {
          const tf = foldSpelling(tt);
          const dist = Math.min(damerauLevenshtein(qt, tt), damerauLevenshtein(qf, tf));
          const maxLen = Math.max(qt.length, tt.length);
          const sim = 1 - dist / Math.max(maxLen, 1);
          if (tt.startsWith(qt.slice(0, 3)) && sim >= 0.45) {
            tokBest = Math.max(tokBest, sim + 0.08);
          } else if (dist <= 3 && sim >= 0.45) {
            tokBest = Math.max(tokBest, sim);
          }
        }
        if (tokBest >= 0.5) {
          matched++;
          bestSim += tokBest;
        }
      }

      if (matched > 0) {
        seen.add(key);
        const avg = bestSim / cleanTokens.length;
        scored.push({
          suggestion: {
            text: cand.text,
            label: cand.kind === 'oldName' ? `${cand.text} (former name)` : cand.text,
            kind: cand.kind,
          },
          score: avg + matched * 0.25,
        });
      }
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((s) => s.suggestion);
}

function buildFilterConflict(
  unfiltered: SearchResult[],
  filters: SearchFilters
): FilterConflictInfo | null {
  if (unfiltered.length === 0) return null;

  const hasAnyFilter =
    Boolean(filters.state) ||
    Boolean(filters.status) ||
    Boolean(filters.entityType) ||
    filters.onlyWithOldName;

  if (!hasAnyFilter) return null;

  const stateMap = new Map<string, number>();
  const statusMap = new Map<CompanyStatus, number>();
  let countWithoutState = 0;
  let countWithoutStatus = 0;
  let countWithoutEntityType = 0;
  let countWithoutOldNameOnly = 0;

  for (const r of unfiltered) {
    const c = r.company;
    stateMap.set(c.state, (stateMap.get(c.state) ?? 0) + 1);
    statusMap.set(c.status, (statusMap.get(c.status) ?? 0) + 1);

    if (matchesFilters(c, { ...filters, state: '' })) countWithoutState++;
    if (matchesFilters(c, { ...filters, status: '' })) countWithoutStatus++;
    if (matchesFilters(c, { ...filters, entityType: '' })) countWithoutEntityType++;
    if (matchesFilters(c, { ...filters, onlyWithOldName: false })) countWithoutOldNameOnly++;
  }

  return {
    unfilteredCount: unfiltered.length,
    countWithoutState,
    countWithoutStatus,
    countWithoutEntityType,
    countWithoutOldNameOnly,
    matchingStates: Array.from(stateMap.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    matchingStatuses: Array.from(statusMap.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count),
  };
}

/**
 * Main entry point: runs typo-tolerant search across company name, former name, and CIN,
 * applies filters with live facet counts, and computes smart recovery metadata when empty.
 */
export function searchCompanies(
  companies: Company[],
  rawQuery: string,
  filters: SearchFilters,
  sort: SortOption = 'relevance'
): SearchResponse {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const { effective: effectiveQuery, wasTruncated } = truncateQuery(rawQuery);
  const isBrowsing = effectiveQuery.length === 0;

  let unfilteredMatches: SearchResult[];

  if (isBrowsing) {
    unfilteredMatches = companies.map((company) => ({
      company,
      score: 100,
      matchKind: 'browse' as const,
      matchLabel: '',
      matchedField: 'none' as const,
      matchedOnOldName: false,
      matchedTokens: [],
    }));
  } else {
    const queryCin = effectiveQuery.replace(/[\s\-_]+/g, '').toUpperCase();
    const rawTokens = normalizeText(effectiveQuery)
      .split(' ')
      .filter(Boolean)
      .slice(0, MAX_TOKENS);
    const expandedTokens = rawTokens.map(expandToken);
    const queryFullNorm = expandedTokens.join(' ');
    const queryCoreTokens = expandedTokens.filter((t) => !BOILERPLATE_TOKENS.has(t));
    const wantsPrivate = expandedTokens.includes('private');
    const wantsPublicOnly = !wantsPrivate && expandedTokens.includes('limited');

    unfilteredMatches = [];
    for (const company of companies) {
      const hit = evaluateCompany(
        company,
        effectiveQuery,
        queryCin,
        queryFullNorm,
        expandedTokens,
        queryCoreTokens,
        wantsPrivate,
        wantsPublicOnly
      );
      if (hit) {
        unfilteredMatches.push(hit);
      }
    }
  }

  // Compute dynamic facet counts (cross-filtered so each facet shows honest counts)
  const stateCounts: Record<string, number> = {};
  const statusCounts: Record<string, number> = {};
  const entityTypeCounts: Record<string, number> = {};

  for (const r of unfilteredMatches) {
    const c = r.company;
    if (matchesFilters(c, { ...filters, state: '' })) {
      stateCounts[c.state] = (stateCounts[c.state] ?? 0) + 1;
    }
    if (matchesFilters(c, { ...filters, status: '' })) {
      statusCounts[c.status] = (statusCounts[c.status] ?? 0) + 1;
    }
    if (matchesFilters(c, { ...filters, entityType: '' })) {
      entityTypeCounts[c.parsedCin.entityType] =
        (entityTypeCounts[c.parsedCin.entityType] ?? 0) + 1;
    }
  }

  const filtered = unfilteredMatches.filter((r) => matchesFilters(r.company, filters));
  const sorted = sortResults(filtered, sort, isBrowsing);

  const filterConflict =
    sorted.length === 0 ? buildFilterConflict(unfilteredMatches, filters) : null;
  const suggestions =
    sorted.length === 0 && !filterConflict && !isBrowsing
      ? buildSuggestions(effectiveQuery, companies)
      : [];

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    results: sorted,
    effectiveQuery,
    originalQuery: rawQuery,
    wasTruncated,
    truncationLimit: MAX_QUERY_LENGTH,
    tookMs: Math.max(0.1, t1 - t0),
    filterConflict,
    suggestions,
    stateCounts,
    statusCounts,
    entityTypeCounts,
  };
}
