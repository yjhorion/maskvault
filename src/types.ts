export type Locale = 'en' | 'ko';

export type DetectorId =
  | 'API_SECRET'
  | 'CREDIT_CARD'
  | 'KR_RRN'
  | 'KR_BIZ_NO'
  | 'KR_BANK'
  | 'US_SSN'
  | 'IBAN'
  | 'EMAIL'
  | 'KR_PHONE'
  | 'INTL_PHONE'
  | 'IP_ADDRESS'
  | 'CUSTOM';

export type SeverityGroup = 'secret' | 'financial' | 'identity' | 'contact' | 'custom';

export interface DetectorMeta {
  id: DetectorId;
  group: SeverityGroup;
  tokenPrefix: string;
  labelEn: string;
  labelKo: string;
  defaultEnabled: boolean;
  priority: number; // higher wins on overlapping matches
}

export interface CustomRule {
  id: string;
  label: string; // e.g. "CLIENT" -> [CLIENT_001]
  pattern: string;
  isRegex: boolean;
  caseSensitive: boolean;
  enabled: boolean;
}

export interface DetectedSpan {
  start: number;
  end: number;
  value: string;
  detectorId: DetectorId;
  tokenPrefix: string;
  priority: number;
}

export interface VaultEntry {
  token: string;
  original: string;
  detectorId: DetectorId;
  hits: number;
  createdAt: string;
}

export interface VaultState {
  /** original value -> VaultEntry */
  byOriginal: Record<string, VaultEntry>;
  /** token (e.g. [EMAIL_001]) -> original value */
  byToken: Record<string, string>;
  /** tokenPrefix -> counter */
  counters: Record<string, number>;
}

export interface ScrubResult {
  scrubbed: string;
  matches: Array<{
    original: string;
    token: string;
    detectorId: DetectorId;
    start: number;
    end: number;
  }>;
  countsByDetector: Partial<Record<DetectorId, number>>;
}

export interface RehydrateResult {
  restored: string;
  exactCount: number;
  fuzzyCount: number;
  unmatchedTokens: string[];
}

export type ColumnAction = 'auto' | 'force_mask' | 'skip';

export interface ParsedSheet {
  name: string;
  headers: string[];
  rows: string[][];
}

export interface ParsedDataset {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: 'xlsx' | 'csv' | 'tsv' | 'json';
  sha256: string;
  sheets: ParsedSheet[];
  rawJson?: unknown;
}

export interface ColumnConfig {
  action: ColumnAction;
  forcePrefix: string;
}

export interface LicenseState {
  isPro: boolean;
  key?: string;
  validatedAt?: string;
  customerEmail?: string;
  status?: string;
}

export interface AuditRecord {
  fileName: string;
  fileType: string;
  inputSha256: string;
  outputSha256: string;
  processedRows: number;
  totalRows: number;
  countsByDetector: Partial<Record<DetectorId, number>>;
  timestamp: string;
}
