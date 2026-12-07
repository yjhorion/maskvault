import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { SAMPLE_CSV_CONTENT } from '../data/samples';
import { sha256Hex } from '../engine/crypto';
import { DETECTOR_MAP } from '../engine/detectors';
import {
  buildExportBlob,
  downloadBlob,
  FREE_ROW_LIMIT,
  inspectSheetColumns,
  parseUploadedFile,
  rehydrateDataset,
  scrubDatasetInPlace,
  ScrubDatasetOutput,
} from '../engine/fileProcessor';
import {
  FREE_PDF_PAGE_LIMIT,
  ParsedPdfDocument,
  parsePdfFile,
  scrubPdfDocumentInPlace,
  ScrubPdfOutput,
} from '../engine/pdfProcessor';
import { cloneVault } from '../engine/vault';
import { Translations } from '../i18n/translations';
import {
  AuditRecord,
  ColumnAction,
  ColumnConfig,
  CustomRule,
  DetectorId,
  Locale,
  ParsedDataset,
  VaultState,
} from '../types';

interface Props {
  locale: Locale;
  t: Translations;
  vault: VaultState;
  setVault: React.Dispatch<React.SetStateAction<VaultState>>;
  enabledDetectors: Record<DetectorId, boolean>;
  customRules: CustomRule[];
  isPro: boolean;
  onOpenUpgrade: () => void;
  onAddAuditRecord: (record: AuditRecord) => void;
}

export const FileScrubberTab: React.FC<Props> = ({
  locale,
  t,
  vault,
  setVault,
  enabledDetectors,
  customRules,
  isPro,
  onOpenUpgrade,
  onAddAuditRecord,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rehydrateInputRef = useRef<HTMLInputElement | null>(null);

  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [pdfDoc, setPdfDoc] = useState<ParsedPdfDocument | null>(null);
  const [pdfScrubOutput, setPdfScrubOutput] = useState<ScrubPdfOutput | null>(null);
  const [parsingFile, setParsingFile] = useState(false);
  const [copiedPdf, setCopiedPdf] = useState(false);

  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [columnConfigs, setColumnConfigs] = useState<Record<string, ColumnConfig>>({});
  const [scrubOutput, setScrubOutput] = useState<ScrubDatasetOutput | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rehydrateStatus, setRehydrateStatus] = useState<string | null>(null);

  const activeSheet = dataset?.sheets[activeSheetIdx] ?? null;

  const columnInspection = useMemo(() => {
    if (!activeSheet) return [];
    return inspectSheetColumns(activeSheet, enabledDetectors, customRules);
  }, [activeSheet, enabledDetectors, customRules]);

  const loadFile = async (file: File) => {
    setErrorMsg(null);
    setScrubOutput(null);
    setPdfScrubOutput(null);
    setParsingFile(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      if (ext === 'pdf') {
        const parsedPdf = await parsePdfFile(file);
        setDataset(null);
        setPdfDoc(parsedPdf);
        // Auto-scrub immediately for instant gratification!
        const nextVault = cloneVault(vault);
        const result = scrubPdfDocumentInPlace(
          parsedPdf,
          nextVault,
          enabledDetectors,
          customRules,
          isPro
        );
        setVault(nextVault);
        setPdfScrubOutput(result);
        const outputSha256 = await sha256Hex(result.fullScrubbedText);
        onAddAuditRecord({
          fileName: parsedPdf.fileName,
          fileType: 'pdf',
          inputSha256: parsedPdf.sha256,
          outputSha256,
          processedRows: result.processedPages,
          totalRows: result.totalPages,
          countsByDetector: result.countsByDetector,
          timestamp: new Date().toISOString(),
        });
      } else {
        const parsed = await parseUploadedFile(file);
        setPdfDoc(null);
        setDataset(parsed);
        setActiveSheetIdx(0);
        setColumnConfigs({});
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to parse file.');
    } finally {
      setParsingFile(false);
    }
  };

  const handleLoadSampleCsv = async () => {
    const file = new File([SAMPLE_CSV_CONTENT], 'korea_vip_customers_sample.csv', {
      type: 'text/csv',
    });
    await loadFile(file);
  };

  const handleRescrubPdf = async () => {
    if (!pdfDoc) return;
    const nextVault = cloneVault(vault);
    const result = scrubPdfDocumentInPlace(
      pdfDoc,
      nextVault,
      enabledDetectors,
      customRules,
      isPro
    );
    setVault(nextVault);
    setPdfScrubOutput(result);
    const outputSha256 = await sha256Hex(result.fullScrubbedText);
    onAddAuditRecord({
      fileName: pdfDoc.fileName,
      fileType: 'pdf',
      inputSha256: pdfDoc.sha256,
      outputSha256,
      processedRows: result.processedPages,
      totalRows: result.totalPages,
      countsByDetector: result.countsByDetector,
      timestamp: new Date().toISOString(),
    });
  };

  const handleCopyPdfText = async () => {
    if (!pdfScrubOutput) return;
    const hint =
      locale === 'ko'
        ? '\n\n[지시사항: [EMAIL_001], [KR_RRN_001] 같은 토큰은 변형하지 말고 그대로 유지해 답변해 주세요.]'
        : '\n\n[Instruction: Keep all bracketed tokens like [EMAIL_001] intact verbatim in your reply.]';
    await navigator.clipboard.writeText(pdfScrubOutput.fullScrubbedText + hint);
    setCopiedPdf(true);
    setTimeout(() => setCopiedPdf(false), 1800);
  };

  const handleDownloadPdfText = (ext: 'txt' | 'md') => {
    if (!pdfDoc || !pdfScrubOutput) return;
    const baseName = pdfDoc.fileName.replace(/\.[^.]+$/, '');
    const blob = new Blob([pdfScrubOutput.fullScrubbedText], {
      type: ext === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8',
    });
    downloadBlob(blob, `${baseName}_scrubbed.${ext}`);
  };

  const updateColumnConfig = (
    sheetName: string,
    colIdx: number,
    action: ColumnAction,
    header: string
  ) => {
    const key = `${sheetName}::${colIdx}`;
    setColumnConfigs((prev) => ({
      ...prev,
      [key]: {
        action,
        forcePrefix:
          prev[key]?.forcePrefix || header.replace(/[^A-Za-z0-9]/g, '_').toUpperCase() || 'NAME',
      },
    }));
  };

  const handleScrubDataset = async () => {
    if (!dataset) return;
    const nextVault = cloneVault(vault);
    const result = scrubDatasetInPlace(
      dataset,
      nextVault,
      enabledDetectors,
      customRules,
      columnConfigs,
      isPro
    );
    setVault(nextVault);
    setScrubOutput(result);

    const serializedForHash = JSON.stringify(result.scrubbedSheets);
    const outputSha256 = await sha256Hex(serializedForHash);
    onAddAuditRecord({
      fileName: dataset.fileName,
      fileType: dataset.fileType,
      inputSha256: dataset.sha256,
      outputSha256,
      processedRows: result.processedRows,
      totalRows: result.totalRows,
      countsByDetector: result.countsByDetector,
      timestamp: new Date().toISOString(),
    });
  };

  const handleExport = (format: 'xlsx' | 'csv' | 'json') => {
    if (!dataset || !scrubOutput) return;
    const { blob, ext } = buildExportBlob(
      format,
      scrubOutput.scrubbedSheets,
      format === 'json' ? scrubOutput.scrubbedJson : undefined
    );
    const baseName = dataset.fileName.replace(/\.[^.]+$/, '');
    downloadBlob(blob, `${baseName}_scrubbed.${ext}`);
  };

  const handleRehydrateFile = async (file: File) => {
    setRehydrateStatus(null);
    try {
      const parsed = await parseUploadedFile(file);
      const { sheets, json, restoredCells } = rehydrateDataset(parsed, vault, isPro);
      const outFormat: 'xlsx' | 'csv' | 'json' =
        parsed.fileType === 'xlsx' ? 'xlsx' : parsed.fileType === 'json' ? 'json' : 'csv';
      const { blob, ext } = buildExportBlob(outFormat, sheets, json);
      const baseName = file.name.replace(/\.[^.]+$/, '');
      downloadBlob(blob, `${baseName}_restored.${ext}`);
      setRehydrateStatus(
        locale === 'ko'
          ? `완료! ${restoredCells}개 셀의 원본 값을 복원해 "${baseName}_restored.${ext}"로 다운로드했습니다.`
          : `Done! Restored ${restoredCells} cells and downloaded "${baseName}_restored.${ext}".`
      );
    } catch (err) {
      setRehydrateStatus(err instanceof Error ? err.message : 'Failed to re-hydrate file.');
    }
  };

  const totalRows = dataset?.sheets.reduce((sum, s) => sum + s.rows.length, 0) ?? 0;
  const exceedsFreeLimit =
    dataset !== null && (totalRows > FREE_ROW_LIMIT || dataset.sheets.length > 1);

  return (
    <div className="space-y-6">
      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) void loadFile(f);
        }}
        className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-8 text-center transition hover:border-emerald-400 hover:bg-emerald-50/20"
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 shadow-sm">
          {parsingFile ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <FileSpreadsheet className="h-6 w-6" />
          )}
        </div>
        <h2 className="text-base font-bold text-slate-900">{t.dropzoneTitle}</h2>
        <p className="mt-1 max-w-xl text-xs text-slate-500">{t.dropzoneSubtitle}</p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={parsingFile}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {locale === 'ko'
              ? '파일 선택 (.xlsx, .csv, .json, .pdf)'
              : 'Choose File (.xlsx, .csv, .json, .pdf)'}
          </button>
          <button
            type="button"
            disabled={parsingFile}
            onClick={() => void handleLoadSampleCsv()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {t.loadSampleCsv}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv,.tsv,.json,.pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void loadFile(f);
              e.target.value = '';
            }}
          />
        </div>

        {errorMsg && <p className="mt-3 text-xs font-medium text-rose-600">{errorMsg}</p>}
      </div>

      {/* Loaded PDF Workspace */}
      {pdfDoc && pdfScrubOutput && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-rose-500" />
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {pdfDoc.fileName}
                  </span>
                  <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 uppercase">
                    PDF · {pdfDoc.totalPages} {locale === 'ko' ? '페이지' : 'pages'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {locale === 'ko'
                    ? `로컬 텍스트 추출 및 가명처리 완료 (${pdfScrubOutput.processedPages}/${pdfDoc.totalPages} 페이지) · SHA-256: `
                    : `Local PDF text extracted & scrubbed (${pdfScrubOutput.processedPages}/${pdfDoc.totalPages} pages) · SHA-256: `}
                  <code className="text-[11px]">{pdfDoc.sha256.slice(0, 16)}…</code>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleRescrubPdf()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  {locale === 'ko' ? '재스캔' : 'Re-scrub'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyPdfText()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  {copiedPdf ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedPdf
                    ? t.copied
                    : locale === 'ko'
                      ? '안전 PDF 텍스트 복사 (+AI 지시문)'
                      : 'Copy Safe PDF Text (+AI Hint)'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPdfText('txt')}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5 text-sky-600" />
                  .txt
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPdfText('md')}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5 text-violet-600" />
                  .md
                </button>
              </div>
            </div>

            {!isPro && pdfScrubOutput.truncatedByFreeTier && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    {locale === 'ko'
                      ? `무료 버전은 PDF 최대 ${FREE_PDF_PAGE_LIMIT}페이지까지 추출·가명처리됩니다. 전체 ${pdfDoc.totalPages}페이지 처리는 Pro 평생 라이선스($19)로 해제하세요.`
                      : `Free tier processes up to ${FREE_PDF_PAGE_LIMIT} PDF pages. Unlock Pro Lifetime ($19) to scrub all ${pdfDoc.totalPages} pages locally.`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700"
                >
                  <Lock className="h-3 w-3" />
                  {t.upgradeCta}
                </button>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
              {Object.entries(pdfScrubOutput.countsByDetector).length === 0 ? (
                <span className="text-slate-500">{t.noPiiFound}</span>
              ) : (
                Object.entries(pdfScrubOutput.countsByDetector).map(([det, count]) => (
                  <span
                    key={det}
                    className="rounded-md bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900"
                  >
                    {DETECTOR_MAP[det as DetectorId]?.tokenPrefix ?? det}: {count}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
            <h3 className="mb-2 text-xs font-bold tracking-wide text-slate-700 uppercase">
              {locale === 'ko'
                ? '가명처리된 안전 PDF 텍스트 (복사 후 ChatGPT·Claude에 붙여넣고, 답변은 "텍스트·프롬프트" 탭에서 1클릭 복원)'
                : 'Scrubbed Safe PDF Text (Paste into ChatGPT/Claude, then restore AI reply in the "Text & Prompt" tab)'}
            </h3>
            <textarea
              readOnly
              value={pdfScrubOutput.fullScrubbedText}
              rows={14}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-800 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Loaded Spreadsheet / JSON Dataset Workspace */}
      {dataset && activeSheet && (
        <div className="space-y-4">
          {/* File Meta & Free Tier Notice */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {dataset.fileName}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 uppercase">
                    {dataset.fileType}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {t.sheetsDetected}: <strong>{dataset.sheets.length}</strong> · {t.rowsDetected}:{' '}
                  <strong>{totalRows.toLocaleString()}</strong> · SHA-256:{' '}
                  <code className="text-[11px]">{dataset.sha256.slice(0, 16)}…</code>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleScrubDataset()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {t.scrubFileBtn}
                </button>

                {scrubOutput && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleExport('xlsx')}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5 text-emerald-600" />
                      {t.exportXlsx}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('csv')}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5 text-sky-600" />
                      {t.exportCsv}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('json')}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5 text-violet-600" />
                      {t.exportJson}
                    </button>
                  </>
                )}
              </div>
            </div>

            {!isPro && exceedsFreeLimit && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>{t.freeLimitBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700"
                >
                  <Lock className="h-3 w-3" />
                  {t.upgradeCta}
                </button>
              </div>
            )}

            {/* Sheet Tabs */}
            {dataset.sheets.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                {dataset.sheets.map((s, idx) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setActiveSheetIdx(idx)}
                    className={`rounded-lg px-3 py-1 text-xs font-medium ${
                      idx === activeSheetIdx
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {s.name} ({s.rows.length})
                    {!isPro && idx > 0 && ' 🔒'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Column Inspector */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="mb-3 text-xs font-bold tracking-wide text-slate-700 uppercase">
              {t.columnInspectorTitle}
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {columnInspection.map((col, idx) => {
                const key = `${activeSheet.name}::${idx}`;
                const cfg = columnConfigs[key]?.action ?? 'auto';
                return (
                  <div
                    key={`${col.header}-${idx}`}
                    className={`rounded-xl border p-3 text-xs ${
                      cfg === 'force_mask'
                        ? 'border-violet-300 bg-violet-50/40'
                        : col.totalHits > 0
                          ? 'border-emerald-200 bg-emerald-50/30'
                          : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-mono font-bold text-slate-900" title={col.header}>
                        {col.header}
                      </span>
                      {col.totalHits > 0 && (
                        <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {col.totalHits}
                        </span>
                      )}
                    </div>

                    <select
                      value={cfg}
                      onChange={(e) =>
                        updateColumnConfig(
                          activeSheet.name,
                          idx,
                          e.target.value as ColumnAction,
                          col.header
                        )
                      }
                      className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="auto">{t.colActionAuto}</option>
                      <option value="force_mask">{t.colActionForce}</option>
                      <option value="skip">{t.colActionSkip}</option>
                    </select>

                    {col.looksLikeNameColumn && cfg === 'auto' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateColumnConfig(activeSheet.name, idx, 'force_mask', 'PERSON')
                        }
                        className="mt-1.5 w-full rounded-md bg-violet-100 px-2 py-1 text-left text-[10px] font-semibold text-violet-800 hover:bg-violet-200"
                      >
                        💡 {t.nameColHint}
                      </button>
                    )}

                    {col.totalHits > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {Object.keys(col.sampleHits).map((det) => (
                          <span
                            key={det}
                            className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"
                          >
                            {DETECTOR_MAP[det as DetectorId]?.tokenPrefix ?? det}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Preview Tables */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                {scrubOutput ? t.previewAfter : t.previewBefore}
              </h3>
              {scrubOutput && (
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {Object.entries(scrubOutput.countsByDetector).map(([det, count]) => (
                    <span
                      key={det}
                      className="rounded-md bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900"
                    >
                      {DETECTOR_MAP[det as DetectorId]?.tokenPrefix ?? det}: {count}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left font-mono text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-3 py-2 text-[11px] font-semibold text-slate-400">#</th>
                    {(scrubOutput?.scrubbedSheets[activeSheetIdx] ?? activeSheet).headers.map(
                      (h, i) => (
                        <th key={`${h}-${i}`} className="px-3 py-2 font-semibold text-slate-700">
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(scrubOutput?.scrubbedSheets[activeSheetIdx] ?? activeSheet).rows
                    .slice(0, 25)
                    .map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50">
                        <td className="px-3 py-1.5 text-slate-400">{rIdx + 1}</td>
                        {row.map((cell, cIdx) => {
                          const hasToken = /\[[A-Z0-9_]+_\d{3,}\]/.test(cell);
                          return (
                            <td
                              key={cIdx}
                              className={`max-w-[260px] truncate px-3 py-1.5 ${
                                hasToken
                                  ? 'bg-emerald-50/70 font-semibold text-emerald-800'
                                  : 'text-slate-700'
                              }`}
                              title={cell}
                            >
                              {cell}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Re-hydrate AI Output File */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <RotateCcw className="h-4 w-4 text-emerald-600" />
              {t.fileRehydrateTitle}
            </h3>
            <p className="mt-1 text-xs text-slate-500">{t.fileRehydrateDesc}</p>
          </div>
          <div>
            <button
              type="button"
              disabled={Object.keys(vault.byToken).length === 0}
              onClick={() => rehydrateInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-40"
            >
              <Upload className="h-3.5 w-3.5" />
              {t.fileRehydrateBtn}
            </button>
            <input
              ref={rehydrateInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.tsv,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleRehydrateFile(f);
                e.target.value = '';
              }}
            />
          </div>
        </div>
        {rehydrateStatus && (
          <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            {rehydrateStatus}
          </p>
        )}
      </div>
    </div>
  );
};
