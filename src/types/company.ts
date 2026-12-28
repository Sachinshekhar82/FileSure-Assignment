export type CompanyStatus =
  | 'Active'
  | 'Amalgamated'
  | 'Strike Off'
  | 'Under Liquidation';

export type EntityType = 'PTC' | 'PLC';

export interface ParsedCin {
  raw: string;
  listingStatus: string; // U = Unlisted, L = Listed
  nicCode: string; // 5-digit industry code
  stateCode: string; // 2-letter RoC/state code
  incorporationYear: string; // 4-digit year
  entityType: EntityType; // PTC = Private, PLC = Public
  entityTypeLabel: 'Private Limited' | 'Public Limited';
  sequenceNumber: string; // 6-digit registration number
  isValid: boolean;
}

export interface Company {
  cin: string;
  name: string;
  oldName: string;
  state: string;
  incorporated: string; // ISO YYYY-MM-DD
  incorporationYear: number;
  status: CompanyStatus;
  paidUpCapitalInr: number;
  parsedCin: ParsedCin;
  // Precomputed normalized search fields
  nameFullNorm: string;
  nameCoreNorm: string;
  nameTokens: string[];
  nameCoreTokens: string[];
  oldFullNorm: string;
  oldCoreNorm: string;
  oldTokens: string[];
  oldCoreTokens: string[];
  cinNorm: string;
  // Precomputed disambiguation stats
  exactNameCount: number;
  sameNameStateCount: number;
  twinGroupCount: number;
  twinGroupKey: string;
}

export type MatchKind =
  | 'browse'
  | 'exact-cin'
  | 'partial-cin'
  | 'fuzzy-cin'
  | 'exact-name'
  | 'partial-name'
  | 'fuzzy-name'
  | 'exact-old-name'
  | 'partial-old-name'
  | 'fuzzy-old-name';

export interface MatchRange {
  start: number;
  end: number;
}

export interface SearchResult {
  company: Company;
  score: number;
  matchKind: MatchKind;
  matchLabel: string;
  matchedField: 'name' | 'oldName' | 'cin' | 'none';
  matchedOnOldName: boolean;
  /** Distinct tokens from the query that matched (for subtle UI highlighting) */
  matchedTokens: string[];
}

export type SortOption =
  | 'relevance'
  | 'name-asc'
  | 'capital-desc'
  | 'capital-asc'
  | 'incorporated-desc'
  | 'incorporated-asc';

export interface SearchFilters {
  state: string; // '' means all
  status: CompanyStatus | '';
  entityType: EntityType | '';
  onlyWithOldName: boolean;
}

export interface Suggestion {
  text: string;
  label: string;
  kind: 'name' | 'oldName';
}

export interface FilterConflictInfo {
  unfilteredCount: number;
  /** Counts of matching companies if each single filter were cleared */
  countWithoutState: number;
  countWithoutStatus: number;
  countWithoutEntityType: number;
  countWithoutOldNameOnly: number;
  /** Top states/statuses where unfiltered matches live */
  matchingStates: { value: string; count: number }[];
  matchingStatuses: { value: CompanyStatus; count: number }[];
}

export interface SearchResponse {
  results: SearchResult[];
  effectiveQuery: string;
  originalQuery: string;
  wasTruncated: boolean;
  truncationLimit: number;
  tookMs: number;
  filterConflict: FilterConflictInfo | null;
  suggestions: Suggestion[];
  /** Live counts for facet dropdowns/pills under the current query */
  stateCounts: Record<string, number>;
  statusCounts: Record<string, number>;
  entityTypeCounts: Record<string, number>;
}
