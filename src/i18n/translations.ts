import { Locale } from '../types';

export interface Translations {
  appName: string;
  offlineBadge: string;
  offlineTooltip: string;
  proActive: string;
  freePlan: string;
  upgradeCta: string;
  enterKey: string;
  heroTitle: string;
  heroSubtitle: string;
  sampleLabel: string;
  sampleKrCrm: string;
  sampleDevLogs: string;
  sampleGlobalContract: string;
  tabText: string;
  tabFiles: string;
  tabVault: string;
  tabPricing: string;

  // Text Scrubber
  inputTitle: string;
  inputPlaceholder: string;
  outputTitle: string;
  outputPlaceholder: string;
  scrubButton: string;
  autoScrubLabel: string;
  copyPrompt: string;
  copyPromptWithHint: string;
  copied: string;
  clearText: string;
  detectedSummary: string;
  noPiiFound: string;
  rehydrateTitle: string;
  rehydrateDesc: string;
  rehydrateInputPlaceholder: string;
  rehydrateOutputPlaceholder: string;
  rehydrateButton: string;
  simulateAiReply: string;
  fuzzyModeLabel: string;
  fuzzyProTag: string;
  restoredBadge: string;
  detectorsTitle: string;

  // File Scrubber
  dropzoneTitle: string;
  dropzoneSubtitle: string;
  loadSampleCsv: string;
  sheetsDetected: string;
  rowsDetected: string;
  freeLimitBanner: string;
  columnInspectorTitle: string;
  colActionAuto: string;
  colActionForce: string;
  colActionSkip: string;
  nameColHint: string;
  scrubFileBtn: string;
  exportXlsx: string;
  exportCsv: string;
  exportJson: string;
  previewBefore: string;
  previewAfter: string;
  fileRehydrateTitle: string;
  fileRehydrateDesc: string;
  fileRehydrateBtn: string;

  // Vault & Rules
  vaultEntriesTitle: string;
  vaultEmpty: string;
  vaultSearchPlaceholder: string;
  clearVaultBtn: string;
  encryptedVaultTitle: string;
  encryptedVaultDesc: string;
  passphrasePlaceholder: string;
  exportMvaultBtn: string;
  importMvaultBtn: string;
  customRulesTitle: string;
  customRulesDesc: string;
  ruleLabelPlaceholder: string;
  rulePatternPlaceholder: string;
  ruleRegexToggle: string;
  addRuleBtn: string;
  auditReportTitle: string;
  auditReportDesc: string;
  downloadAuditMd: string;
  downloadAuditJson: string;
  noAuditYet: string;

  // Pricing & Trust
  pricingHeading: string;
  pricingSubheading: string;
  freeTierTitle: string;
  freeTierPrice: string;
  proTierTitle: string;
  proTierPrice: string;
  proTierSub: string;
  buyProBtn: string;
  verifyTitle: string;
  verifyStep1: string;
  verifyStep2: string;
  verifyStep3: string;

  // License Modal
  modalTitle: string;
  modalSubtitle: string;
  licenseKeyPlaceholder: string;
  activateBtn: string;
  deactivateBtn: string;
  closeBtn: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    appName: 'MaskVault',
    offlineBadge: '0 Bytes Sent · 100% Local',
    offlineTooltip: 'All scrubbing, Excel parsing, and AES-256 encryption run exclusively inside your browser memory.',
    proActive: 'Pro Lifetime',
    freePlan: 'Free',
    upgradeCta: 'Unlock Pro · $19',
    enterKey: 'License Key',
    heroTitle: 'Scrub PII & Secrets Before ChatGPT / Claude — Restore in 1 Click.',
    heroSubtitle:
      '100% client-side reversible anonymizer for Excel (.xlsx), CSV, JSON, SQL, and prompts. Consistent cross-file tokens keep AI data analysis accurate with zero server uploads.',
    sampleLabel: 'Try 1-click sample:',
    sampleKrCrm: 'Korean CRM + PIPA',
    sampleDevLogs: 'Dev Logs + API Keys',
    sampleGlobalContract: 'Client Contract + Financial',
    tabText: 'Text & Prompt',
    tabFiles: 'Excel / CSV / JSON',
    tabVault: 'Vault & Custom Rules',
    tabPricing: 'Pricing & Zero-Trust',

    inputTitle: '1. Sensitive Original Text / Prompt',
    inputPlaceholder: 'Paste customer emails, contracts, SQL dumps, production logs, API keys, or Korean/Global PII here...',
    outputTitle: '2. Safe Anonymized Output (Ready for AI)',
    outputPlaceholder: 'Masked output with consistent tokens like [EMAIL_001] appears here automatically...',
    scrubButton: 'Scrub & Tokenize',
    autoScrubLabel: 'Live scrub',
    copyPrompt: 'Copy Safe Text',
    copyPromptWithHint: 'Copy + AI Preserve Hint',
    copied: 'Copied!',
    clearText: 'Clear',
    detectedSummary: 'Detected & masked:',
    noPiiFound: 'No sensitive entities detected yet.',
    rehydrateTitle: '3. Re-hydrate AI Response (Restore Original Values)',
    rehydrateDesc:
      'Paste the response from ChatGPT, Claude, or Gemini below. MaskVault swaps placeholders back to real values locally.',
    rehydrateInputPlaceholder: 'Paste AI reply containing [EMAIL_001], [KR_RRN_001], [SECRET_001]...',
    rehydrateOutputPlaceholder: 'Restored text with original real values appears here...',
    rehydrateButton: 'Restore Originals',
    simulateAiReply: 'Simulate AI Reply',
    fuzzyModeLabel: 'Fuzzy LLM recovery ([ email_01 ] / EMAIL_001)',
    fuzzyProTag: 'PRO',
    restoredBadge: 'Restored',
    detectorsTitle: 'Active Local Detectors',

    dropzoneTitle: 'Drop Excel (.xlsx/.xls), CSV, TSV, or JSON files here',
    dropzoneSubtitle: 'Processed 100% in browser memory. Same person/email gets the exact same token across sheets & files.',
    loadSampleCsv: 'Load Sample Customer Spreadsheet (CSV)',
    sheetsDetected: 'Sheets',
    rowsDetected: 'Rows',
    freeLimitBanner:
      'Free tier exports up to 250 rows & 1 sheet cleanly with zero watermark. Unlock Pro Lifetime ($19) for unlimited rows, multi-sheet Excel, and multi-file cross-joins.',
    columnInspectorTitle: 'Column Controls (Tip: Force-mask Name columns)',
    colActionAuto: 'Auto-detect PII',
    colActionForce: 'Mask Entire Column',
    colActionSkip: 'Skip Column',
    nameColHint: 'Looks like a Name column — consider "Mask Entire Column"',
    scrubFileBtn: 'Scrub Dataset Locally',
    exportXlsx: 'Download .xlsx',
    exportCsv: 'Download .csv',
    exportJson: 'Download .json',
    previewBefore: 'Original Preview (Top 25 rows)',
    previewAfter: 'Scrubbed Safe Preview (Top 25 rows)',
    fileRehydrateTitle: 'Re-hydrate an AI-Processed File (.xlsx / .csv / .json)',
    fileRehydrateDesc: 'Upload the CSV/Excel/JSON returned by ChatGPT Code Interpreter or Claude to restore all original tokens locally.',
    fileRehydrateBtn: 'Upload AI Output File to Restore',

    vaultEntriesTitle: 'Active Session Vault Mapping',
    vaultEmpty: 'No tokens generated yet. Scrub text or a spreadsheet to populate the local mapping vault.',
    vaultSearchPlaceholder: 'Search token or original value...',
    clearVaultBtn: 'Reset Vault',
    encryptedVaultTitle: 'AES-256-GCM Encrypted .mvault File',
    encryptedVaultDesc:
      'Save your token map encrypted with your own passphrase (PBKDF2 250k) so you can close the browser and restore AI outputs days later.',
    passphrasePlaceholder: 'Enter passphrase (min 4 chars)...',
    exportMvaultBtn: 'Export Encrypted .mvault',
    importMvaultBtn: 'Import .mvault',
    customRulesTitle: 'Custom Entity Dictionary & Regex Rules',
    customRulesDesc:
      'Mask internal project codenames, client company names, employee names, or proprietary ID formats.',
    ruleLabelPlaceholder: 'Token label (e.g. CLIENT)',
    rulePatternPlaceholder: 'Term or regex (e.g. Project Apollo)',
    ruleRegexToggle: 'Regex',
    addRuleBtn: 'Add Rule',
    auditReportTitle: 'Compliance Redaction Audit Certificate',
    auditReportDesc:
      'Download a PIPA/GDPR-ready audit report containing file SHA-256 hashes and masked counts per category (contains ZERO raw PII).',
    downloadAuditMd: 'Download Audit (.md)',
    downloadAuditJson: 'Download Audit (.json)',
    noAuditYet: 'Scrub a dataset first to generate a verifiable SHA-256 redaction audit record.',

    pricingHeading: 'One-Time Payment. Zero Subscriptions. Zero Servers.',
    pricingSubheading:
      'Enterprise DLP costs $50,000/yr. Desktop PII scrubbers charge $249/yr. MaskVault runs locally in your browser for a single one-time lifetime license.',
    freeTierTitle: 'Free Forever',
    freeTierPrice: '$0',
    proTierTitle: 'Pro Lifetime (Launch Early Bird)',
    proTierPrice: '$19',
    proTierSub: 'One-time payment (Reg. $29) · Instant License Key via Polar.sh',
    buyProBtn: 'Get Pro Lifetime — $19',
    verifyTitle: 'Verify Zero-Upload Privacy Yourself in 10 Seconds',
    verifyStep1: 'Open Browser DevTools (F12) → Network tab and clear logs.',
    verifyStep2: 'Turn off Wi-Fi or enable Offline mode in DevTools.',
    verifyStep3: 'Drop an Excel/CSV file or paste secrets and scrub — observe 0 network requests.',

    modalTitle: 'Activate MaskVault Pro Lifetime',
    modalSubtitle: 'Enter your Polar.sh license key. Validated directly via Polar public API; your data stays 100% offline.',
    licenseKeyPlaceholder: 'MV-XXXX-XXXX-XXXX...',
    activateBtn: 'Activate License',
    deactivateBtn: 'Remove License',
    closeBtn: 'Close',
  },
  ko: {
    appName: 'MaskVault',
    offlineBadge: '외부 전송 0바이트 · 100% 로컬',
    offlineTooltip: '모든 가명처리, 엑셀 파싱, AES-256 암호화가 브라우저 메모리 안에서만 실행됩니다.',
    proActive: 'Pro 평생 라이선스',
    freePlan: '무료 버전',
    upgradeCta: 'Pro 평생 구매 · $19',
    enterKey: '라이선스 키',
    heroTitle: 'ChatGPT·Claude에 넣기 전 100% 로컬 가명처리, AI 답변은 원클릭 복원.',
    heroSubtitle:
      '엑셀(.xlsx)·CSV·JSON·SQL·텍스트의 개인정보(주민번호·사업자번호·계좌·전화·이메일)와 API 키를 서버 전송 없이 브라우저에서 마스킹합니다. 동일 인물·값에 일관된 토큰을 부여해 AI 데이터 분석 정확도를 그대로 유지합니다.',
    sampleLabel: '원클릭 샘플 체험:',
    sampleKrCrm: '한국 고객 CRM + 개인정보',
    sampleDevLogs: '개발 서버 로그 + API 키',
    sampleGlobalContract: '영문 계약서 + 금융정보',
    tabText: '텍스트 · 프롬프트',
    tabFiles: '엑셀 · CSV · JSON',
    tabVault: '볼트 · 커스텀 규칙',
    tabPricing: '요금 · 보안 검증',

    inputTitle: '1. 민감 원본 텍스트 / 프롬프트',
    inputPlaceholder: '고객 이메일, 주민등록번호, 사업자번호, 계약서, SQL 덤프, 프로덕션 로그, API 키 등을 붙여넣으세요...',
    outputTitle: '2. 안전한 가명처리 결과 (AI 붙여넣기용)',
    outputPlaceholder: '[EMAIL_001], [KR_RRN_001] 형태로 일관 마스킹된 안전한 텍스트가 자동 생성됩니다...',
    scrubButton: '로컬 가명처리',
    autoScrubLabel: '실시간 자동 처리',
    copyPrompt: '안전 텍스트 복사',
    copyPromptWithHint: '복사 + AI 토큰 유지 지시문 포함',
    copied: '복사됨!',
    clearText: '초기화',
    detectedSummary: '감지 및 마스킹 완료:',
    noPiiFound: '아직 감지된 민감 정보가 없습니다.',
    rehydrateTitle: '3. AI 답변 원복 (원본 값 자동 복원)',
    rehydrateDesc:
      'ChatGPT, Claude, Gemini의 답변을 아래에 붙여넣으면 브라우저가 토큰을 실제 원본 값으로 즉시 복원합니다.',
    rehydrateInputPlaceholder: '[EMAIL_001], [KR_RRN_001] 등이 포함된 AI 답변을 붙여넣으세요...',
    rehydrateOutputPlaceholder: '원본 개인정보가 복원된 최종 결과가 여기에 표시됩니다...',
    rehydrateButton: '원본 값 복원하기',
    simulateAiReply: 'AI 답변 시뮬레이션',
    fuzzyModeLabel: '퍼지 AI 복원 ([ email_01 ] / EMAIL_001 변형도 복원)',
    fuzzyProTag: 'PRO',
    restoredBadge: '복원 완료',
    detectorsTitle: '활성 로컬 감지기 (체크섬 검증 내장)',

    dropzoneTitle: '엑셀(.xlsx/.xls), CSV, TSV, JSON 파일을 여기에 드래그하세요',
    dropzoneSubtitle: '서버 업로드 없이 브라우저에서 즉시 처리됩니다. 시트·파일이 달라도 같은 값은 같은 토큰으로 유지됩니다.',
    loadSampleCsv: '샘플 한국 고객 엑셀/CSV 불러오기',
    sheetsDetected: '시트',
    rowsDetected: '행',
    freeLimitBanner:
      '무료 버전은 250행 · 단일 시트까지 워터마크 없이 내보낼 수 있습니다. 무제한 행, 다중 시트 엑셀, 다중 파일 일관 마스킹은 Pro 평생 라이선스($19)로 해제됩니다.',
    columnInspectorTitle: '컬럼별 처리 설정 (팁: 고객명·성명 컬럼은 전체 마스킹 권장)',
    colActionAuto: '자동 PII 감지',
    colActionForce: '컬럼 전체 마스킹',
    colActionSkip: '건너뛰기',
    nameColHint: '이름/고객명 컬럼으로 보입니다 — "컬럼 전체 마스킹"을 권장합니다',
    scrubFileBtn: '데이터셋 로컬 가명처리',
    exportXlsx: '.xlsx 다운로드',
    exportCsv: '.csv 다운로드',
    exportJson: '.json 다운로드',
    previewBefore: '원본 미리보기 (상위 25행)',
    previewAfter: '가명처리 결과 미리보기 (상위 25행)',
    fileRehydrateTitle: 'AI가 가공한 파일 원복 (.xlsx / .csv / .json)',
    fileRehydrateDesc: 'ChatGPT 코드 인터프리터나 Claude가 돌려준 결과 파일을 올리면 토큰을 원본 값으로 일괄 복원합니다.',
    fileRehydrateBtn: 'AI 결과 파일 올려서 원복하기',

    vaultEntriesTitle: '현재 세션 매핑 볼트',
    vaultEmpty: '아직 생성된 토큰이 없습니다. 텍스트나 엑셀을 가명처리하면 매핑 테이블이 생성됩니다.',
    vaultSearchPlaceholder: '토큰 또는 원본 값 검색...',
    clearVaultBtn: '볼트 초기화',
    encryptedVaultTitle: 'AES-256-GCM 암호화 .mvault 파일',
    encryptedVaultDesc:
      '매핑 사전을 본인 비밀번호(PBKDF2 25만 회)로 암호화해 PC에 저장해 두고, 며칠 뒤 브라우저를 다시 열어 AI 결과를 복원할 수 있습니다.',
    passphrasePlaceholder: '암호화 비밀번호 입력 (4자 이상)...',
    exportMvaultBtn: '암호화 .mvault 저장',
    importMvaultBtn: '.mvault 불러오기',
    customRulesTitle: '커스텀 개체 사전 & 정규식 규칙',
    customRulesDesc: '사내 프로젝트 코드명, 고객사명, 임직원 이름, 내부 사번 형식 등을 원하는 토큰으로 일괄 마스킹합니다.',
    ruleLabelPlaceholder: '토큰명 (예: CLIENT)',
    rulePatternPlaceholder: '단어 또는 정규식 (예: 프로젝트 아폴로)',
    ruleRegexToggle: '정규식',
    addRuleBtn: '규칙 추가',
    auditReportTitle: '개인정보보호법(PIPA) · GDPR 가명처리 감사 리포트',
    auditReportDesc:
      '원본 개인정보는 단 1건도 포함하지 않고, 파일 SHA-256 해시와 항목별 마스킹 건수만 기록한 증빙 리포트를 다운로드합니다.',
    downloadAuditMd: '감사 리포트 (.md)',
    downloadAuditJson: '감사 리포트 (.json)',
    noAuditYet: '데이터셋을 먼저 가명처리하면 SHA-256 해시가 포함된 감사 기록이 자동 생성됩니다.',

    pricingHeading: '월 구독 없는 평생 1회 결제. 서버 전송 0바이트.',
    pricingSubheading:
      '엔터프라이즈 DLP는 연 5,000만 원+, 오프라인 데스크톱 PII 툴도 연 $249 구독제입니다. MaskVault는 브라우저 로컬 실행으로 단 한 번의 평생 라이선스만 받습니다.',
    freeTierTitle: '무료 버전 (평생 무료)',
    freeTierPrice: '$0',
    proTierTitle: 'Pro 평생 라이선스 (런칭 얼리버드)',
    proTierPrice: '$19',
    proTierSub: '일회성 결제 (정가 $29) · Polar.sh 즉시 라이선스 키 발급 & 영수증 지원',
    buyProBtn: 'Pro 평생 라이선스 구매 — $19',
    verifyTitle: '외부 전송 0바이트를 10초 만에 직접 검증하세요',
    verifyStep1: '브라우저 개발자 도구(F12) → Network(네트워크) 탭을 열고 기록을 비우세요.',
    verifyStep2: 'Wi-Fi를 끄거나 DevTools에서 Offline(오프라인) 모드를 켜세요.',
    verifyStep3: '엑셀/CSV 파일이나 텍스트를 가명처리해 보세요 — 네트워크 요청 0건이 확인됩니다.',

    modalTitle: 'MaskVault Pro 평생 라이선스 활성화',
    modalSubtitle: 'Polar.sh에서 발급받은 라이선스 키를 입력하세요. 키 확인 외 모든 작업은 100% 오프라인으로 동작합니다.',
    licenseKeyPlaceholder: 'MV-XXXX-XXXX-XXXX...',
    activateBtn: '라이선스 활성화',
    deactivateBtn: '라이선스 해제',
    closeBtn: '닫기',
  },
};
