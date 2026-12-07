import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  AuditRecord,
  ColumnConfig,
  CustomRule,
  DetectorId,
  ParsedDataset,
  ParsedSheet,
  VaultState,
} from '../types';
import { sha256Hex } from './crypto';
import { detectSpans, DETECTOR_MAP } from './detectors';
import {
  forceMaskValueInPlace,
  rehydrateJsonValue,
  rehydrateText,
  scrubJsonValueInPlace,
  scrubTextInPlace,
} from './vault';

export const FREE_ROW_LIMIT = 250;
export const FREE_CUSTOM_RULE_LIMIT = 3;

export async function parseUploadedFile(file: File): Promise<ParsedDataset> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const buffer = await file.arrayBuffer();
  const hash = await sha256Hex(buffer);

  if (ext === 'xlsx' || ext === 'xls') {
    const workbook = XLSX.read(buffer, {
      type: 'array',
      cellFormula: false,
      cellHTML: false,
    });
    const sheets: ParsedSheet[] = workbook.SheetNames.map((name) => {
      const sheet = workbook.Sheets[name];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: '',
        raw: false,
      });
      if (matrix.length === 0) {
        return { name, headers: [], rows: [] };
      }
      const headers = (matrix[0] ?? []).map((cell, idx) =>
        String(cell ?? '').trim() || `Column_${idx + 1}`
      );
      const rows = matrix.slice(1).map((row) =>
        headers.map((_, i) => String((row as unknown[])?.[i] ?? ''))
      );
      return { name, headers, rows };
    });

    return {
      id: `${file.name}-${Date.now()}`,
      fileName: file.name,
      fileSize: file.size,
      fileType: 'xlsx',
      sha256: hash,
      sheets,
    };
  }

  const text = new TextDecoder('utf-8').decode(buffer);

  if (ext === 'json') {
    const parsed = JSON.parse(text) as unknown;
    // If array of flat objects, also expose as a previewable table sheet
    let sheet: ParsedSheet = {
      name: 'JSON',
      headers: ['Key / Path', 'Value'],
      rows: [[file.name, JSON.stringify(parsed, null, 2).slice(0, 500)]],
    };

    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object' && parsed[0] !== null) {
      const keySet = new Set<string>();
      for (const item of parsed.slice(0, 100)) {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          Object.keys(item as Record<string, unknown>).forEach((k) => keySet.add(k));
        }
      }
      const headers = Array.from(keySet);
      const rows = parsed.map((item) => {
        const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return headers.map((h) => {
          const v = obj[h];
          if (v === undefined || v === null) return '';
          return typeof v === 'object' ? JSON.stringify(v) : String(v);
        });
      });
      sheet = { name: 'Records', headers, rows };
    }

    return {
      id: `${file.name}-${Date.now()}`,
      fileName: file.name,
      fileSize: file.size,
      fileType: 'json',
      sha256: hash,
      sheets: [sheet],
      rawJson: parsed,
    };
  }

  // CSV / TSV
  const result = Papa.parse<string[]>(text, {
    skipEmptyLines: true,
  });
  const matrix = result.data;
  const headers = (matrix[0] ?? []).map((cell, idx) => String(cell ?? '').trim() || `Column_${idx + 1}`);
  const rows = matrix.slice(1).map((row) => headers.map((_, i) => String(row[i] ?? '')));

  return {
    id: `${file.name}-${Date.now()}`,
    fileName: file.name,
    fileSize: file.size,
    fileType: ext === 'tsv' ? 'tsv' : 'csv',
    sha256: hash,
    sheets: [{ name: 'Sheet1', headers, rows }],
  };
}

/** Sample up to first 100 rows per column to summarize detected PII types */
export function inspectSheetColumns(
  sheet: ParsedSheet,
  enabledDetectors: Record<DetectorId, boolean>,
  customRules: CustomRule[]
): Array<{
  header: string;
  sampleHits: Partial<Record<DetectorId, number>>;
  totalHits: number;
  looksLikeNameColumn: boolean;
}> {
  const sampleRows = sheet.rows.slice(0, 100);
  return sheet.headers.map((header, colIdx) => {
    const sampleHits: Partial<Record<DetectorId, number>> = {};
    let totalHits = 0;
    for (const row of sampleRows) {
      const cell = row[colIdx] ?? '';
      if (!cell) continue;
      const spans = detectSpans(cell, enabledDetectors, customRules);
      for (const s of spans) {
        sampleHits[s.detectorId] = (sampleHits[s.detectorId] ?? 0) + 1;
        totalHits += 1;
      }
    }
    const looksLikeNameColumn =
      /(?:^|_|\s)(?:name|full_?name|customer|client|employee|patient|owner|성명|이름|고객명|담당자|대표자|회원명|수취인)(?:$|_|\s)/i.test(
        header
      );
    return { header, sampleHits, totalHits, looksLikeNameColumn };
  });
}

export interface ScrubDatasetOutput {
  scrubbedSheets: ParsedSheet[];
  scrubbedJson?: unknown;
  countsByDetector: Partial<Record<DetectorId, number>>;
  processedRows: number;
  totalRows: number;
  truncatedByFreeTier: boolean;
}

export function scrubDatasetInPlace(
  dataset: ParsedDataset,
  vault: VaultState,
  enabledDetectors: Record<DetectorId, boolean>,
  customRules: CustomRule[],
  columnConfigs: Record<string, ColumnConfig>,
  isPro: boolean
): ScrubDatasetOutput {
  const countsByDetector: Partial<Record<DetectorId, number>> = {};
  const totalRows = dataset.sheets.reduce((sum, s) => sum + s.rows.length, 0);

  if (dataset.fileType === 'json' && dataset.rawJson !== undefined) {
    let sourceJson = dataset.rawJson;
    let truncated = false;
    let processedRows = totalRows;

    if (!isPro && Array.isArray(sourceJson) && sourceJson.length > FREE_ROW_LIMIT) {
      sourceJson = sourceJson.slice(0, FREE_ROW_LIMIT);
      processedRows = FREE_ROW_LIMIT;
      truncated = true;
    }

    const scrubbedJson = scrubJsonValueInPlace(
      sourceJson,
      vault,
      enabledDetectors,
      customRules,
      countsByDetector
    );

    const scrubbedSheets = dataset.sheets.map((sheet, sIdx) => {
      if (!isPro && sIdx > 0) return { ...sheet, rows: [] };
      const limit = isPro ? sheet.rows.length : Math.min(sheet.rows.length, FREE_ROW_LIMIT);
      const rows = sheet.rows.slice(0, limit).map((row) =>
        row.map((cell, cIdx) => {
          const key = `${sheet.name}::${cIdx}`;
          const cfg = columnConfigs[key];
          if (cfg?.action === 'skip') return cell;
          if (cfg?.action === 'force_mask') {
            countsByDetector.CUSTOM = (countsByDetector.CUSTOM ?? 0) + (cell.trim() ? 1 : 0);
            return forceMaskValueInPlace(cell, vault, cfg.forcePrefix || sheet.headers[cIdx] || 'FIELD');
          }
          return scrubTextInPlace(cell, vault, enabledDetectors, customRules).scrubbed;
        })
      );
      return { ...sheet, rows };
    });

    return {
      scrubbedSheets,
      scrubbedJson,
      countsByDetector,
      processedRows,
      totalRows,
      truncatedByFreeTier: truncated,
    };
  }

  let processedRows = 0;
  let truncatedByFreeTier = false;
  const sheetsToProcess = isPro ? dataset.sheets : dataset.sheets.slice(0, 1);
  if (!isPro && dataset.sheets.length > 1) {
    truncatedByFreeTier = true;
  }

  const scrubbedSheets: ParsedSheet[] = sheetsToProcess.map((sheet) => {
    const rowLimit = isPro ? sheet.rows.length : Math.min(sheet.rows.length, FREE_ROW_LIMIT);
    if (!isPro && sheet.rows.length > FREE_ROW_LIMIT) {
      truncatedByFreeTier = true;
    }

    const scrubbedRows = sheet.rows.slice(0, rowLimit).map((row) => {
      processedRows += 1;
      return row.map((cell, cIdx) => {
        const key = `${sheet.name}::${cIdx}`;
        const cfg = columnConfigs[key];
        if (cfg?.action === 'skip') return cell;
        if (cfg?.action === 'force_mask') {
          if (cell.trim()) {
            countsByDetector.CUSTOM = (countsByDetector.CUSTOM ?? 0) + 1;
          }
          return forceMaskValueInPlace(cell, vault, cfg.forcePrefix || sheet.headers[cIdx] || 'FIELD');
        }
        const res = scrubTextInPlace(cell, vault, enabledDetectors, customRules);
        for (const [det, count] of Object.entries(res.countsByDetector)) {
          const id = det as DetectorId;
          countsAccAdd(countsByDetector, id, count ?? 0);
        }
        return res.scrubbed;
      });
    });

    return {
      name: sheet.name,
      headers: sheet.headers,
      rows: scrubbedRows,
    };
  });

  return {
    scrubbedSheets,
    countsByDetector,
    processedRows,
    totalRows,
    truncatedByFreeTier,
  };
}

function countsAccAdd(
  acc: Partial<Record<DetectorId, number>>,
  id: DetectorId,
  delta: number
) {
  acc[id] = (acc[id] ?? 0) + delta;
}

export function rehydrateDataset(
  dataset: ParsedDataset,
  vault: VaultState,
  enableFuzzy: boolean
): { sheets: ParsedSheet[]; json?: unknown; restoredCells: number } {
  let restoredCells = 0;
  const sheets = dataset.sheets.map((sheet) => ({
    ...sheet,
    rows: sheet.rows.map((row) =>
      row.map((cell) => {
        const res = rehydrateText(cell, vault, enableFuzzy);
        if (res.exactCount + res.fuzzyCount > 0) {
          restoredCells += 1;
        }
        return res.restored;
      })
    ),
  }));

  const json =
    dataset.fileType === 'json' && dataset.rawJson !== undefined
      ? rehydrateJsonValue(dataset.rawJson, vault, enableFuzzy)
      : undefined;

  return { sheets, json, restoredCells };
}

export function buildExportBlob(
  format: 'xlsx' | 'csv' | 'json',
  sheets: ParsedSheet[],
  jsonPayload?: unknown
): { blob: Blob; ext: string } {
  if (format === 'json') {
    const content =
      jsonPayload !== undefined
        ? JSON.stringify(jsonPayload, null, 2)
        : JSON.stringify(
            (sheets[0]?.rows ?? []).map((row) => {
              const obj: Record<string, string> = {};
              sheets[0].headers.forEach((h, i) => {
                obj[h] = row[i] ?? '';
              });
              return obj;
            }),
            null,
            2
          );
    return {
      blob: new Blob([content], { type: 'application/json;charset=utf-8' }),
      ext: 'json',
    };
  }

  if (format === 'csv') {
    const first = sheets[0] ?? { headers: [], rows: [] };
    const csv = Papa.unparse({ fields: first.headers, data: first.rows });
    // Add UTF-8 BOM so Korean opens cleanly in Microsoft Excel
    return {
      blob: new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }),
      ext: 'csv',
    };
  }

  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const aoa = [sheet.headers, ...sheet.rows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31) || 'Sheet1');
  }
  const arrayOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return {
    blob: new Blob([arrayOut], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    ext: 'xlsx',
  };
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function generateComplianceAuditMarkdown(records: AuditRecord[]): string {
  const now = new Date().toISOString();
  const totalItems = records.reduce(
    (sum, r) =>
      sum + Object.values(r.countsByDetector).reduce((s, n) => s + (n ?? 0), 0),
    0
  );

  const lines: string[] = [
    '# MaskVault Compliance Redaction Audit Certificate',
    '',
    `- **Generated At (UTC)**: ${now}`,
    `- **Processing Environment**: 100% Local Browser Client-Side (Zero Server Upload)`,
    `- **Files / Sessions Audited**: ${records.length}`,
    `- **Total Sensitive Values Masked**: ${totalItems}`,
    `- **Raw PII Contained in This Report**: NONE (0 values)`,
    '',
    '---',
    '',
    '## Session & File Summary',
    '',
  ];

  records.forEach((rec, idx) => {
    lines.push(`### ${idx + 1}. \`${rec.fileName}\` (${rec.fileType.toUpperCase()})`);
    lines.push(`- **Timestamp**: ${rec.timestamp}`);
    lines.push(`- **Rows Processed**: ${rec.processedRows} / ${rec.totalRows}`);
    lines.push(`- **Input SHA-256**: \`${rec.inputSha256}\``);
    lines.push(`- **Output SHA-256**: \`${rec.outputSha256}\``);
    lines.push('');
    lines.push('| Category | Masked Count |');
    lines.push('| :--- | ---: |');
    const entries = Object.entries(rec.countsByDetector).filter(([, c]) => (c ?? 0) > 0);
    if (entries.length === 0) {
      lines.push('| (No sensitive items detected) | 0 |');
    } else {
      for (const [det, count] of entries) {
        const meta = DETECTOR_MAP[det as DetectorId];
        lines.push(`| ${meta?.labelEn ?? det} (\`${det}\`) | ${count} |`);
      }
    }
    lines.push('');
  });

  lines.push('---');
  lines.push('*Certified locally by MaskVault. Verify zero-upload compliance via Browser DevTools Network inspection.*');
  return lines.join('\n');
}
