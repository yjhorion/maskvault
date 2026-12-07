import { CustomRule, DetectorId, RehydrateResult, ScrubResult, VaultState } from '../types';
import { detectSpans } from './detectors';

export function createEmptyVault(): VaultState {
  return {
    byOriginal: {},
    byToken: {},
    counters: {},
  };
}

export function cloneVault(vault: VaultState): VaultState {
  return {
    byOriginal: Object.fromEntries(
      Object.entries(vault.byOriginal).map(([k, v]) => [k, { ...v }])
    ),
    byToken: { ...vault.byToken },
    counters: { ...vault.counters },
  };
}

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

/** Get or allocate a deterministic pseudonym token for an original sensitive value */
export function getOrCreateToken(
  vault: VaultState,
  original: string,
  detectorId: DetectorId,
  tokenPrefix: string
): string {
  const existing = vault.byOriginal[original];
  if (existing) {
    existing.hits += 1;
    return existing.token;
  }

  const nextNum = (vault.counters[tokenPrefix] ?? 0) + 1;
  vault.counters[tokenPrefix] = nextNum;
  const token = `[${tokenPrefix}_${pad3(nextNum)}]`;

  vault.byOriginal[original] = {
    token,
    original,
    detectorId,
    hits: 1,
    createdAt: new Date().toISOString(),
  };
  vault.byToken[token] = original;
  return token;
}

/** Scrub free text, mutating the provided vault in place so tokens stay consistent across calls */
export function scrubTextInPlace(
  text: string,
  vault: VaultState,
  enabledDetectors: Record<DetectorId, boolean>,
  customRules: CustomRule[] = []
): ScrubResult {
  const spans = detectSpans(text, enabledDetectors, customRules);
  if (spans.length === 0) {
    return { scrubbed: text, matches: [], countsByDetector: {} };
  }

  let output = '';
  let cursor = 0;
  const matches: ScrubResult['matches'] = [];
  const countsByDetector: Partial<Record<DetectorId, number>> = {};

  for (const span of spans) {
    output += text.slice(cursor, span.start);
    const token = getOrCreateToken(vault, span.value, span.detectorId, span.tokenPrefix);
    output += token;
    matches.push({
      original: span.value,
      token,
      detectorId: span.detectorId,
      start: span.start,
      end: span.end,
    });
    countsByDetector[span.detectorId] = (countsByDetector[span.detectorId] ?? 0) + 1;
    cursor = span.end;
  }

  output += text.slice(cursor);
  return { scrubbed: output, matches, countsByDetector };
}

/** Force-mask an entire non-empty cell value (e.g. "Customer Name" column) */
export function forceMaskValueInPlace(
  value: string,
  vault: VaultState,
  prefix: string
): string {
  const trimmed = value.trim();
  if (!trimmed) return value;
  // Already a token
  if (/^\[[A-Z0-9_]+_\d{3,}\]$/.test(trimmed)) return value;
  const cleanPrefix =
    prefix
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'FIELD';
  const token = getOrCreateToken(vault, trimmed, 'CUSTOM', cleanPrefix);
  return value.replace(trimmed, token);
}

/**
 * Re-hydrate AI output back to original values.
 * Exact mode restores `[EMAIL_001]` verbatim.
 * Fuzzy mode (Pro) also catches LLM-mangled variants like `[ email_001 ]`, `[EMAIL-001]`, or bare `EMAIL_001`.
 */
export function rehydrateText(
  text: string,
  vault: VaultState,
  enableFuzzy: boolean
): RehydrateResult {
  if (!text || Object.keys(vault.byToken).length === 0) {
    return { restored: text, exactCount: 0, fuzzyCount: 0, unmatchedTokens: [] };
  }

  let exactCount = 0;
  let fuzzyCount = 0;
  const unmatchedSet = new Set<string>();

  // Build normalized lookup map: "EMAIL_001" -> original
  const normalizedMap = new Map<string, string>();
  for (const [token, original] of Object.entries(vault.byToken)) {
    const inner = token.slice(1, -1).toUpperCase();
    normalizedMap.set(inner, original);
    // Also map without leading zeros e.g. EMAIL_1 -> original for fuzzy recovery
    const noZero = inner.replace(/_0+(\d+)$/, '_$1');
    if (!normalizedMap.has(noZero)) {
      normalizedMap.set(noZero, original);
    }
  }

  // Pass 1: Exact bracketed tokens `[PREFIX_001]`
  let result = text.replace(/\[[A-Z0-9_]+_\d{3,}\]/g, (full) => {
    const orig = vault.byToken[full];
    if (orig !== undefined) {
      exactCount += 1;
      return orig;
    }
    unmatchedSet.add(full);
    return full;
  });

  // Pass 2 (Pro): Fuzzy recovery for LLM-altered spacing, casing, hyphens, or dropped brackets
  if (enableFuzzy) {
    // Variant A: Bracketed with spaces / lowercase / hyphens, e.g. `[ email_01 ]`, `[KR-RRN-001]`
    result = result.replace(/\[\s*([A-Za-z][A-Za-z0-9_-]{1,24}?)[ _-]+0*(\d{1,5})\s*\]/g, (full, pfx, num) => {
      const normPfx = String(pfx).toUpperCase().replace(/-/g, '_');
      const padded = `${normPfx}_${pad3(Number(num))}`;
      const stripped = `${normPfx}_${Number(num)}`;
      const orig = normalizedMap.get(padded) ?? normalizedMap.get(stripped);
      if (orig !== undefined) {
        fuzzyCount += 1;
        return orig;
      }
      return full;
    });

    // Variant B: Unbracketed bare tokens like `EMAIL_001` or `KR_RRN_001`
    result = result.replace(/\b([A-Z][A-Z0-9_]{1,20})_0*(\d{1,5})\b/g, (full, pfx, num) => {
      const normPfx = String(pfx).toUpperCase();
      const padded = `${normPfx}_${pad3(Number(num))}`;
      const stripped = `${normPfx}_${Number(num)}`;
      const orig = normalizedMap.get(padded) ?? normalizedMap.get(stripped);
      if (orig !== undefined) {
        fuzzyCount += 1;
        return orig;
      }
      return full;
    });
  }

  return {
    restored: result,
    exactCount,
    fuzzyCount,
    unmatchedTokens: Array.from(unmatchedSet),
  };
}

/** Recursively scrub all string values inside a JSON payload */
export function scrubJsonValueInPlace(
  node: unknown,
  vault: VaultState,
  enabledDetectors: Record<DetectorId, boolean>,
  customRules: CustomRule[],
  countsAcc: Partial<Record<DetectorId, number>>
): unknown {
  if (typeof node === 'string') {
    const res = scrubTextInPlace(node, vault, enabledDetectors, customRules);
    for (const [k, v] of Object.entries(res.countsByDetector)) {
      const id = k as DetectorId;
      countsAcc[id] = (countsAcc[id] ?? 0) + (v ?? 0);
    }
    return res.scrubbed;
  }
  if (Array.isArray(node)) {
    return node.map((item) =>
      scrubJsonValueInPlace(item, vault, enabledDetectors, customRules, countsAcc)
    );
  }
  if (node && typeof node === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      out[k] = scrubJsonValueInPlace(v, vault, enabledDetectors, customRules, countsAcc);
    }
    return out;
  }
  return node;
}

/** Recursively rehydrate JSON values */
export function rehydrateJsonValue(
  node: unknown,
  vault: VaultState,
  enableFuzzy: boolean
): unknown {
  if (typeof node === 'string') {
    return rehydrateText(node, vault, enableFuzzy).restored;
  }
  if (Array.isArray(node)) {
    return node.map((item) => rehydrateJsonValue(item, vault, enableFuzzy));
  }
  if (node && typeof node === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      out[k] = rehydrateJsonValue(v, vault, enableFuzzy);
    }
    return out;
  }
  return node;
}
