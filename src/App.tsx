import React, { useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Globe,
  KeyRound,
  Shield,
  ShieldCheck,
  Sparkles,
  Vault,
} from 'lucide-react';
import { FileScrubberTab } from './components/FileScrubberTab';
import { LicenseModal } from './components/LicenseModal';
import { PricingTrustTab } from './components/PricingTrustTab';
import { TextScrubberTab } from './components/TextScrubberTab';
import { VaultRulesTab } from './components/VaultRulesTab';
import {
  SAMPLE_DEV_LOGS_TEXT,
  SAMPLE_GLOBAL_CONTRACT_TEXT,
  SAMPLE_KR_CRM_TEXT,
} from './data/samples';
import { getDefaultEnabledDetectors } from './engine/detectors';
import { loadStoredLicense } from './engine/license';
import { createEmptyVault } from './engine/vault';
import { TRANSLATIONS } from './i18n/translations';
import { AuditRecord, CustomRule, DetectorId, LicenseState, Locale, VaultState } from './types';

type TabId = 'text' | 'files' | 'vault' | 'pricing';

function detectInitialLocale(): Locale {
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('ko')) {
    return 'ko';
  }
  return 'en';
}

export const App: React.FC = () => {
  const [locale, setLocale] = useState<Locale>(detectInitialLocale);
  const [activeTab, setActiveTab] = useState<TabId>('text');
  const [vault, setVault] = useState<VaultState>(() => createEmptyVault());
  const [enabledDetectors, setEnabledDetectors] = useState<Record<DetectorId, boolean>>(
    getDefaultEnabledDetectors
  );
  const [customRules, setCustomRules] = useState<CustomRule[]>([]);
  const [auditRecords, setAuditRecords] = useState<AuditRecord[]>([]);
  const [sourceText, setSourceText] = useState<string>('');
  const [license, setLicense] = useState<LicenseState>(() => loadStoredLicense());
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);

  const t = TRANSLATIONS[locale];

  const loadSample = (sample: string) => {
    setActiveTab('text');
    setSourceText(sample);
  };

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'text', label: t.tabText, icon: <FileText className="h-4 w-4" /> },
    { id: 'files', label: t.tabFiles, icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: 'vault', label: t.tabVault, icon: <Vault className="h-4 w-4" /> },
    { id: 'pricing', label: t.tabPricing, icon: <Shield className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-400/40">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
              </div>
              <span className="text-base font-extrabold tracking-tight">{t.appName}</span>
            </div>

            <span
              title={t.offlineTooltip}
              className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 sm:inline-flex"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {t.offlineBadge}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <button
              type="button"
              onClick={() => setLocale((prev) => (prev === 'ko' ? 'en' : 'ko'))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
            >
              <Globe className="h-3.5 w-3.5 text-slate-400" />
              {locale === 'ko' ? 'EN' : '한국어'}
            </button>

            {/* License / Upgrade */}
            {license.isPro ? (
              <button
                type="button"
                onClick={() => setLicenseModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/40"
              >
                <KeyRound className="h-3.5 w-3.5" />
                {t.proActive}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setLicenseModalOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {t.enterKey}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('pricing')}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {t.upgradeCta}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Compact Hero Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <h1 className="max-w-3xl text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {t.heroTitle}
          </h1>
          <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm">
            {t.heroSubtitle}
          </p>

          {/* 1-Click Sample Bar */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">{t.sampleLabel}</span>
            <button
              type="button"
              onClick={() => loadSample(SAMPLE_KR_CRM_TEXT)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
            >
              <span className="mr-1 rounded bg-slate-200 px-1 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                KR
              </span>
              {t.sampleKrCrm}
            </button>
            <button
              type="button"
              onClick={() => loadSample(SAMPLE_DEV_LOGS_TEXT)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
            >
              🔑 {t.sampleDevLogs}
            </button>
            <button
              type="button"
              onClick={() => loadSample(SAMPLE_GLOBAL_CONTRACT_TEXT)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
            >
              🌐 {t.sampleGlobalContract}
            </button>
          </div>

          {/* Tabs */}
          <nav className="mt-5 flex flex-wrap gap-1.5">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                  {tab.id === 'vault' && Object.keys(vault.byToken).length > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        active ? 'bg-emerald-500 text-slate-950' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {Object.keys(vault.byToken).length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Main Workspace */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        {activeTab === 'text' && (
          <TextScrubberTab
            locale={locale}
            t={t}
            vault={vault}
            setVault={setVault}
            enabledDetectors={enabledDetectors}
            setEnabledDetectors={setEnabledDetectors}
            customRules={customRules}
            isPro={license.isPro}
            onOpenUpgrade={() => setActiveTab('pricing')}
            sourceText={sourceText}
            setSourceText={setSourceText}
          />
        )}

        {activeTab === 'files' && (
          <FileScrubberTab
            locale={locale}
            t={t}
            vault={vault}
            setVault={setVault}
            enabledDetectors={enabledDetectors}
            customRules={customRules}
            isPro={license.isPro}
            onOpenUpgrade={() => setActiveTab('pricing')}
            onAddAuditRecord={(rec) => setAuditRecords((prev) => [rec, ...prev])}
          />
        )}

        {activeTab === 'vault' && (
          <VaultRulesTab
            locale={locale}
            t={t}
            vault={vault}
            setVault={setVault}
            customRules={customRules}
            setCustomRules={setCustomRules}
            auditRecords={auditRecords}
            isPro={license.isPro}
            onOpenUpgrade={() => setActiveTab('pricing')}
          />
        )}

        {activeTab === 'pricing' && (
          <PricingTrustTab
            locale={locale}
            t={t}
            isPro={license.isPro}
            onOpenLicenseModal={() => setLicenseModalOpen(true)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-6xl px-4">
          <p className="font-semibold text-slate-700">
            MaskVault — 100% Client-Side Reversible PII &amp; Secrets Scrubber
          </p>
          <p className="mt-1">
            {locale === 'ko'
              ? '모든 데이터는 사용자 브라우저 메모리에서만 처리되며 외부 서버로 전송되지 않습니다.'
              : 'All processing runs exclusively inside your browser memory. Zero cookies, zero tracking, zero uploads.'}
          </p>
        </div>
      </footer>

      <LicenseModal
        open={licenseModalOpen}
        onClose={() => setLicenseModalOpen(false)}
        locale={locale}
        t={t}
        license={license}
        setLicense={setLicense}
      />
    </div>
  );
};
