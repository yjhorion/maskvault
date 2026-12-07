import { CustomRule, DetectedSpan, DetectorId, DetectorMeta } from '../types';

export const DETECTOR_CATALOG: DetectorMeta[] = [
  {
    id: 'API_SECRET',
    group: 'secret',
    tokenPrefix: 'SECRET',
    labelEn: 'API Keys, JWT & Secrets',
    labelKo: 'API 키 · JWT · 시크릿',
    defaultEnabled: true,
    priority: 100,
  },
  {
    id: 'CREDIT_CARD',
    group: 'financial',
    tokenPrefix: 'CARD',
    labelEn: 'Credit Cards (Luhn)',
    labelKo: '신용카드 번호 (Luhn 검증)',
    defaultEnabled: true,
    priority: 95,
  },
  {
    id: 'KR_RRN',
    group: 'identity',
    tokenPrefix: 'KR_RRN',
    labelEn: 'Korean Resident ID (주민번호)',
    labelKo: '한국 주민·외국인등록번호',
    defaultEnabled: true,
    priority: 92,
  },
  {
    id: 'KR_BIZ_NO',
    group: 'identity',
    tokenPrefix: 'KR_BIZ',
    labelEn: 'Korean Business ID (사업자번호)',
    labelKo: '한국 사업자등록번호 (체크섬)',
    defaultEnabled: true,
    priority: 88,
  },
  {
    id: 'US_SSN',
    group: 'identity',
    tokenPrefix: 'SSN',
    labelEn: 'US SSN',
    labelKo: '미국 사회보장번호 (SSN)',
    defaultEnabled: true,
    priority: 86,
  },
  {
    id: 'IBAN',
    group: 'financial',
    tokenPrefix: 'IBAN',
    labelEn: 'IBAN Bank Account',
    labelKo: '국제 은행 계좌 (IBAN)',
    defaultEnabled: true,
    priority: 85,
  },
  {
    id: 'KR_BANK',
    group: 'financial',
    tokenPrefix: 'KR_BANK',
    labelEn: 'Korean Bank Account',
    labelKo: '한국 은행 계좌번호',
    defaultEnabled: true,
    priority: 82,
  },
  {
    id: 'EMAIL',
    group: 'contact',
    tokenPrefix: 'EMAIL',
    labelEn: 'Email Addresses',
    labelKo: '이메일 주소',
    defaultEnabled: true,
    priority: 80,
  },
  {
    id: 'KR_PHONE',
    group: 'contact',
    tokenPrefix: 'PHONE',
    labelEn: 'Korean Phone Numbers',
    labelKo: '한국 전화·휴대폰 번호',
    defaultEnabled: true,
    priority: 75,
  },
  {
    id: 'INTL_PHONE',
    group: 'contact',
    tokenPrefix: 'PHONE',
    labelEn: 'International Phone Numbers',
    labelKo: '해외 전화번호 (US/EU/E.164)',
    defaultEnabled: true,
    priority: 70,
  },
  {
    id: 'IP_ADDRESS',
    group: 'contact',
    tokenPrefix: 'IP',
    labelEn: 'IPv4 Addresses',
    labelKo: 'IPv4 주소',
    defaultEnabled: true,
    priority: 65,
  },
];

export const DETECTOR_MAP: Record<DetectorId, DetectorMeta> = DETECTOR_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {
    CUSTOM: {
      id: 'CUSTOM',
      group: 'custom',
      tokenPrefix: 'CUSTOM',
      labelEn: 'Custom Entity / Rule',
      labelKo: '커스텀 규칙',
      defaultEnabled: true,
      priority: 110,
    },
  } as Record<DetectorId, DetectorMeta>
);

export function getDefaultEnabledDetectors(): Record<DetectorId, boolean> {
  const map: Record<DetectorId, boolean> = {
    API_SECRET: true,
    CREDIT_CARD: true,
    KR_RRN: true,
    KR_BIZ_NO: true,
    KR_BANK: true,
    US_SSN: true,
    IBAN: true,
    EMAIL: true,
    KR_PHONE: true,
    INTL_PHONE: true,
    IP_ADDRESS: true,
    CUSTOM: true,
  };
  return map;
}

/** Luhn checksum validator for credit cards */
export function isValidLuhn(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  if (/^(\d)\1+$/.test(digits)) return false; // reject 0000000000000000
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/** Validate Korean Resident / Foreigner Registration Number (YYMMDD-[1-8]XXXXXX) */
export function isValidKoreanRrn(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 13) return false;
  const month = Number(digits.slice(2, 4));
  const day = Number(digits.slice(4, 6));
  const genderDigit = Number(digits[6]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  if (genderDigit < 1 || genderDigit > 8) return false;

  // Classic modulo-11 checksum (valid for pre-Oct 2020)
  const weights = [2, 3, 4, 5, 6, 7, 8, 9, 2, 3, 4, 5];
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(digits[i]) * weights[i];
  }
  const check = (11 - (sum % 11)) % 10;
  const foreignerCheck = (check + 2) % 10;
  const lastDigit = Number(digits[12]);

  if (genderDigit <= 4 && lastDigit === check) return true;
  if (genderDigit >= 5 && lastDigit === foreignerCheck) return true;

  // Post-Oct 2020 RRNs use random last 6 digits without checksum, typically formatted with hyphen
  // Accept hyphenated 6-7 format with valid YYMMDD and gender digit 3,4,7,8 (2000s+) or explicitly hyphenated RRN
  if (raw.includes('-')) {
    return true;
  }
  return false;
}

/** Validate Korean Business Registration Number (XXX-XX-XXXXX) via official NTS weights */
export function isValidKoreanBizNo(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 10) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * weights[i];
  }
  sum += Math.floor((Number(digits[8]) * 5) / 10);
  const check = (10 - (sum % 10)) % 10;
  return check === Number(digits[9]);
}

/** Validate IBAN via official ISO 13616 mod-97 */
export function isValidIban(raw: string): boolean {
  const cleaned = raw.replace(/\s+/g, '').toUpperCase();
  if (cleaned.length < 15 || cleaned.length > 34) return false;
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(cleaned)) return false;
  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);
  let numeric = '';
  for (const ch of rearranged) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      numeric += String(code - 55);
    } else {
      numeric += ch;
    }
  }
  let remainder = 0;
  for (let i = 0; i < numeric.length; i++) {
    remainder = (remainder * 10 + Number(numeric[i])) % 97;
  }
  return remainder === 1;
}

/** Validate US SSN rules (cannot start with 000, 666, or 9XX; middle/last cannot be all zeros) */
export function isValidUsSsn(raw: string): boolean {
  const match = raw.match(/^(\d{3})-(\d{2})-(\d{4})$/);
  if (!match) return false;
  const area = Number(match[1]);
  const group = Number(match[2]);
  const serial = Number(match[3]);
  if (area === 0 || area === 666 || area >= 900) return false;
  if (group === 0 || serial === 0) return false;
  return true;
}

/** Validate IPv4 octets 0-255 */
export function isValidIpv4(raw: string): boolean {
  const parts = raw.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    if (p.length > 1 && p.startsWith('0')) return false;
    const n = Number(p);
    return Number.isInteger(n) && n >= 0 && n <= 255;
  });
}

interface PatternSpec {
  id: DetectorId;
  regex: RegExp;
  validate?: (match: string) => boolean;
}

const BUILTIN_PATTERNS: PatternSpec[] = [
  // Developer Secrets & Credentials
  {
    id: 'API_SECRET',
    regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
  },
  {
    id: 'API_SECRET',
    regex: /\b(?:sk-proj-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{24,}|sk_(?:live|test)_[A-Za-z0-9]{16,}|rk_(?:live|test)_[A-Za-z0-9]{16,}|pk_(?:live|test)_[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}|gho_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|xox[baprs]-[A-Za-z0-9-]{16,}|AIza[0-9A-Za-z\-_]{35}|polar_oat_[A-Za-z0-9_-]{20,})\b/g,
  },
  {
    id: 'API_SECRET',
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  },
  {
    id: 'API_SECRET',
    regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^\s'"<>]+:[^\s'"<>@]+@[^\s'"<>]+/gi,
  },

  // Credit Cards (13-19 digits with optional spaces or hyphens, validated via Luhn)
  {
    id: 'CREDIT_CARD',
    regex: /(?<![0-9A-Za-z])(?:\d[ -]?){13,19}(?![0-9A-Za-z])/g,
    validate: (m) => {
      const trimmed = m.trim();
      // Must look like card groupings or continuous 13-19 digits
      if (!/^\d{4}([ -]\d{4}){2,3}([ -]\d{1,3})?$|^\d{4}[ -]\d{6}[ -]\d{5}$|^\d{13,19}$/.test(trimmed)) {
        return false;
      }
      return isValidLuhn(trimmed);
    },
  },

  // Korean Resident / Foreigner Registration Number
  {
    id: 'KR_RRN',
    regex: /(?<!\d)\d{6}-[1-8]\d{6}(?!\d)/g,
    validate: isValidKoreanRrn,
  },

  // Korean Business Registration Number (XXX-XX-XXXXX)
  {
    id: 'KR_BIZ_NO',
    regex: /(?<!\d)\d{3}-\d{2}-\d{5}(?!\d)/g,
    validate: isValidKoreanBizNo,
  },

  // US SSN (XXX-XX-XXXX)
  {
    id: 'US_SSN',
    regex: /(?<!\d)\d{3}-\d{2}-\d{4}(?!\d)/g,
    validate: isValidUsSsn,
  },

  // IBAN
  {
    id: 'IBAN',
    regex: /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,7}(?:[ ]?[A-Z0-9]{1,4})?\b/g,
    validate: isValidIban,
  },

  // Korean Bank Accounts (context-triggered near Korean bank names or labeled 계좌)
  {
    id: 'KR_BANK',
    regex: /(?:(?:국민|KB|신한|우리|하나|농협|NH|카카오뱅크|토스뱅크|기업|IBK|SC제일|씨티|수협|우체국|새마을|케이뱅크|대구|부산|경남|광주|전북|제주)\s*(?:은행)?\s*[:：]?\s*)(?:\d{2,6}-\d{2,6}-\d{2,7}(?:-\d{1,3})?|\d{10,14})/g,
  },
  {
    id: 'KR_BANK',
    regex: /(?<!\d)(?:\d{3}-\d{2,4}-\d{4,6}-\d{2}|\d{3,4}-\d{3,4}-\d{4,6})(?!\d)/g,
    validate: (m) => {
      const digits = m.replace(/\D/g, '');
      // Avoid matching phone numbers (010/02/031...)
      if (/^(?:01[016789]|02|0[3-6][1-5]|070|080)/.test(digits)) return false;
      return digits.length >= 11 && digits.length <= 15;
    },
  },

  // Email
  {
    id: 'EMAIL',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },

  // Korean Phone Numbers
  {
    id: 'KR_PHONE',
    regex: /(?<!\d)(?:(?:\+82[- ]?10|01[016789])[- .]?\d{3,4}[- .]?\d{4}|(?:02|0[3-6][1-5]|070)[- .]\d{3,4}[- .]\d{4})(?!\d)/g,
  },

  // International Phone Numbers (US/CA/EU/E.164)
  {
    id: 'INTL_PHONE',
    regex: /(?<![0-9A-Za-z])(?:\+(?!82)[1-9]\d{0,2}[- .]?(?:\(\d{1,4}\)|\d{1,4})[- .]?\d{3,4}[- .]?\d{3,4}|\(\d{3}\)[- .]?\d{3}[- .]\d{4})(?!\d)/g,
    validate: (m) => {
      const digits = m.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 15;
    },
  },

  // IPv4 Address
  {
    id: 'IP_ADDRESS',
    regex: /(?<!\d)(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}(?!\d)/g,
    validate: isValidIpv4,
  },
];

function escapeRegexLiteral(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizePrefix(label: string): string {
  const cleaned = label
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'CUSTOM';
}

/** Detect all non-overlapping sensitive spans in a string */
export function detectSpans(
  text: string,
  enabledDetectors: Record<DetectorId, boolean>,
  customRules: CustomRule[] = []
): DetectedSpan[] {
  if (!text) return [];
  const candidates: DetectedSpan[] = [];

  // 1. Custom Rules (highest priority: 110)
  if (enabledDetectors.CUSTOM !== false) {
    for (const rule of customRules) {
      if (!rule.enabled || !rule.pattern.trim()) continue;
      try {
        const flags = rule.caseSensitive ? 'g' : 'gi';
        const rx = rule.isRegex
          ? new RegExp(rule.pattern, flags)
          : new RegExp(escapeRegexLiteral(rule.pattern.trim()), flags);
        const prefix = sanitizePrefix(rule.label);
        let match: RegExpExecArray | null;
        let guard = 0;
        while ((match = rx.exec(text)) !== null && guard < 10000) {
          guard++;
          if (match[0].length === 0) {
            rx.lastIndex++;
            continue;
          }
          candidates.push({
            start: match.index,
            end: match.index + match[0].length,
            value: match[0],
            detectorId: 'CUSTOM',
            tokenPrefix: prefix,
            priority: 110,
          });
        }
      } catch {
        // Ignore invalid user regex gracefully
      }
    }
  }

  // 2. Built-in detectors
  for (const spec of BUILTIN_PATTERNS) {
    if (!enabledDetectors[spec.id]) continue;
    const meta = DETECTOR_MAP[spec.id];
    const rx = new RegExp(spec.regex.source, spec.regex.flags);
    let match: RegExpExecArray | null;
    while ((match = rx.exec(text)) !== null) {
      const value = match[0];
      if (!value) {
        rx.lastIndex++;
        continue;
      }
      // Avoid double-masking already generated MaskVault tokens like [EMAIL_001]
      if (/^\[[A-Z0-9_]+_\d{3,}\]$/.test(value)) continue;
      if (spec.validate && !spec.validate(value)) continue;
      candidates.push({
        start: match.index,
        end: match.index + value.length,
        value,
        detectorId: spec.id,
        tokenPrefix: meta.tokenPrefix,
        priority: meta.priority,
      });
    }
  }

  if (candidates.length === 0) return [];

  // Resolve overlaps: higher priority wins, then longer span wins, then earlier start wins
  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: DetectedSpan[] = [];
  for (const cand of candidates) {
    const overlaps = accepted.some((acc) => cand.start < acc.end && cand.end > acc.start);
    if (!overlaps) {
      accepted.push(cand);
    }
  }

  // Return in ascending positional order
  accepted.sort((a, b) => a.start - b.start);
  return accepted;
}
