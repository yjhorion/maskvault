import { CustomRule, DetectorId, VaultState } from '../types';
import { sha256Hex } from './crypto';
import { scrubTextInPlace } from './vault';

export const FREE_PDF_PAGE_LIMIT = 3;

export interface ParsedPdfDocument {
  id: string;
  fileName: string;
  fileSize: number;
  sha256: string;
  totalPages: number;
  pages: Array<{
    pageNumber: number;
    text: string;
  }>;
}

export interface ScrubPdfOutput {
  pages: Array<{
    pageNumber: number;
    originalText: string;
    scrubbedText: string;
  }>;
  fullScrubbedText: string;
  countsByDetector: Partial<Record<DetectorId, number>>;
  processedPages: number;
  totalPages: number;
  truncatedByFreeTier: boolean;
}

let pdfWorkerInitialized = false;

/** Lazily load pdfjs-dist with local bundled worker (zero external CDN requests) */
async function loadPdfJs() {
  const [pdfjs, workerUrlMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  if (!pdfWorkerInitialized) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrlMod.default;
    pdfWorkerInitialized = true;
  }
  return pdfjs;
}

/** Extract text from a PDF locally inside browser memory */
export async function parsePdfFile(file: File): Promise<ParsedPdfDocument> {
  const buffer = await file.arrayBuffer();
  const sha256 = await sha256Hex(buffer);
  const pdfjs = await loadPdfJs();

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });
  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;

  const pages: Array<{ pageNumber: number; text: string }> = [];
  for (let p = 1; p <= totalPages; p++) {
    const page = await pdfDoc.getPage(p);
    const content = await page.getTextContent();
    let pageText = '';
    let lastY: number | null = null;

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const str = item.str;
      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        pageText += '\n';
      } else if (pageText && !pageText.endsWith('\n') && !pageText.endsWith(' ') && str && !str.startsWith(' ')) {
        pageText += ' ';
      }
      pageText += str;
      if (y !== null) lastY = y;
    }

    pages.push({ pageNumber: p, text: pageText.trim() });
  }

  return {
    id: `${file.name}-${Date.now()}`,
    fileName: file.name,
    fileSize: file.size,
    sha256,
    totalPages,
    pages,
  };
}

/** Scrub extracted PDF pages using the shared deterministic session Vault */
export function scrubPdfDocumentInPlace(
  doc: ParsedPdfDocument,
  vault: VaultState,
  enabledDetectors: Record<DetectorId, boolean>,
  customRules: CustomRule[],
  isPro: boolean
): ScrubPdfOutput {
  const pageLimit = isPro ? doc.pages.length : Math.min(doc.pages.length, FREE_PDF_PAGE_LIMIT);
  const truncatedByFreeTier = !isPro && doc.pages.length > FREE_PDF_PAGE_LIMIT;
  const countsByDetector: Partial<Record<DetectorId, number>> = {};

  const scrubbedPages = doc.pages.slice(0, pageLimit).map((page) => {
    const res = scrubTextInPlace(page.text, vault, enabledDetectors, customRules);
    for (const [det, count] of Object.entries(res.countsByDetector)) {
      const id = det as DetectorId;
      countsByDetector[id] = (countsByDetector[id] ?? 0) + (count ?? 0);
    }
    return {
      pageNumber: page.pageNumber,
      originalText: page.text,
      scrubbedText: res.scrubbed,
    };
  });

  const fullScrubbedText = scrubbedPages
    .map((p) => `--- Page ${p.pageNumber} / ${doc.totalPages} ---\n${p.scrubbedText}`)
    .join('\n\n');

  return {
    pages: scrubbedPages,
    fullScrubbedText,
    countsByDetector,
    processedPages: scrubbedPages.length,
    totalPages: doc.totalPages,
    truncatedByFreeTier,
  };
}
