import { describe, expect, it } from 'vitest';
import { getDefaultEnabledDetectors } from './detectors';
import {
  FREE_ROW_LIMIT,
  generateComplianceAuditMarkdown,
  inspectSheetColumns,
  rehydrateDataset,
  scrubDatasetInPlace,
} from './fileProcessor';
import { FREE_PDF_PAGE_LIMIT, scrubPdfDocumentInPlace } from './pdfProcessor';
import { createEmptyVault } from './vault';
import { ParsedDataset } from '../types';

describe('MaskVault File Processor (Excel/CSV/JSON & Free/Pro Gates)', () => {
  it('maintains consistent tokens across rows and force-masks Name columns', () => {
    const dataset: ParsedDataset = {
      id: 'd1',
      fileName: 'customers.csv',
      fileSize: 200,
      fileType: 'csv',
      sha256: 'a'.repeat(64),
      sheets: [
        {
          name: 'Sheet1',
          headers: ['customer_name', 'email', 'memo'],
          rows: [
            ['김민수', 'minsu@hanbit.co.kr', '카드 4532-0151-1283-0366'],
            ['김민수', 'minsu@hanbit.co.kr', '재구매'],
            ['이서연', 'seoyeon@hanbit.co.kr', '문의'],
          ],
        },
      ],
    };

    const inspection = inspectSheetColumns(dataset.sheets[0], getDefaultEnabledDetectors(), []);
    expect(inspection[0].looksLikeNameColumn).toBe(true);
    expect(inspection[1].sampleHits.EMAIL).toBe(3);

    const vault = createEmptyVault();
    const out = scrubDatasetInPlace(
      dataset,
      vault,
      getDefaultEnabledDetectors(),
      [],
      { 'Sheet1::0': { action: 'force_mask', forcePrefix: 'PERSON' } },
      false
    );

    expect(out.scrubbedSheets[0].rows[0][0]).toBe('[PERSON_001]');
    expect(out.scrubbedSheets[0].rows[1][0]).toBe('[PERSON_001]'); // consistent across rows!
    expect(out.scrubbedSheets[0].rows[2][0]).toBe('[PERSON_002]');
    expect(out.scrubbedSheets[0].rows[0][1]).toBe('[EMAIL_001]');
    expect(out.scrubbedSheets[0].rows[1][1]).toBe('[EMAIL_001]');
    expect(out.scrubbedSheets[0].rows[0][2]).toBe('카드 [CARD_001]');

    // Round-trip file re-hydration
    const rehydrated = rehydrateDataset(
      { ...dataset, sheets: out.scrubbedSheets },
      vault,
      false
    );
    expect(rehydrated.sheets[0].rows[0]).toEqual([
      '김민수',
      'minsu@hanbit.co.kr',
      '카드 4532-0151-1283-0366',
    ]);
  });

  it('enforces FREE_ROW_LIMIT for Free users and lifts limit for Pro users', () => {
    const rows = Array.from({ length: FREE_ROW_LIMIT + 50 }, (_, i) => [
      `user${i}@example.com`,
    ]);
    const dataset: ParsedDataset = {
      id: 'big',
      fileName: 'big.xlsx',
      fileSize: 5000,
      fileType: 'xlsx',
      sha256: 'b'.repeat(64),
      sheets: [
        { name: 'Sheet1', headers: ['email'], rows },
        { name: 'Sheet2', headers: ['email'], rows: [['extra@example.com']] },
      ],
    };

    const freeOut = scrubDatasetInPlace(
      dataset,
      createEmptyVault(),
      getDefaultEnabledDetectors(),
      [],
      {},
      false
    );
    expect(freeOut.truncatedByFreeTier).toBe(true);
    expect(freeOut.processedRows).toBe(FREE_ROW_LIMIT);
    expect(freeOut.scrubbedSheets).toHaveLength(1);

    const proOut = scrubDatasetInPlace(
      dataset,
      createEmptyVault(),
      getDefaultEnabledDetectors(),
      [],
      {},
      true
    );
    expect(proOut.truncatedByFreeTier).toBe(false);
    expect(proOut.processedRows).toBe(FREE_ROW_LIMIT + 51);
    expect(proOut.scrubbedSheets).toHaveLength(2);
  });

  it('generates compliance audit markdown with zero raw PII', () => {
    const md = generateComplianceAuditMarkdown([
      {
        fileName: 'hr_export.xlsx',
        fileType: 'xlsx',
        inputSha256: '1'.repeat(64),
        outputSha256: '2'.repeat(64),
        processedRows: 120,
        totalRows: 120,
        countsByDetector: { EMAIL: 120, KR_RRN: 120 },
        timestamp: '2026-12-07T06:00:00Z',
      },
    ]);
    expect(md).toContain('MaskVault Compliance Redaction Audit Certificate');
    expect(md).toContain('hr_export.xlsx');
    expect(md).toContain('Raw PII Contained in This Report**: NONE');
  });

  it('scrubs PDF pages consistently and enforces FREE_PDF_PAGE_LIMIT for Free vs Pro', () => {
    const doc = {
      id: 'pdf1',
      fileName: 'contract.pdf',
      fileSize: 12000,
      sha256: 'c'.repeat(64),
      totalPages: 5,
      pages: [
        { pageNumber: 1, text: 'Signed by minsu@hanbit.co.kr (010-4821-9932)' },
        { pageNumber: 2, text: 'Repeat notice to minsu@hanbit.co.kr' },
        { pageNumber: 3, text: 'Biz ID: 120-88-00767' },
        { pageNumber: 4, text: 'Annex card 4532-0151-1283-0366' },
        { pageNumber: 5, text: 'Final IBAN DE89 3704 0044 0532 0130 00' },
      ],
    };

    const freeVault = createEmptyVault();
    const freeRes = scrubPdfDocumentInPlace(
      doc,
      freeVault,
      getDefaultEnabledDetectors(),
      [],
      false
    );
    expect(freeRes.truncatedByFreeTier).toBe(true);
    expect(freeRes.processedPages).toBe(FREE_PDF_PAGE_LIMIT);
    expect(freeRes.pages[0].scrubbedText).toContain('[EMAIL_001]');
    expect(freeRes.pages[1].scrubbedText).toContain('[EMAIL_001]'); // consistent across pages!

    const proRes = scrubPdfDocumentInPlace(
      doc,
      createEmptyVault(),
      getDefaultEnabledDetectors(),
      [],
      true
    );
    expect(proRes.truncatedByFreeTier).toBe(false);
    expect(proRes.processedPages).toBe(5);
    expect(proRes.fullScrubbedText).toContain('[CARD_001]');
    expect(proRes.fullScrubbedText).toContain('[IBAN_001]');
  });
});
