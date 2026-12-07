import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileCheck2,
  KeyRound,
  Lock,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { decryptVault, encryptVault } from '../engine/crypto';
import {
  downloadBlob,
  FREE_CUSTOM_RULE_LIMIT,
  generateComplianceAuditMarkdown,
} from '../engine/fileProcessor';
import { createEmptyVault } from '../engine/vault';
import { Translations } from '../i18n/translations';
import { AuditRecord, CustomRule, Locale, VaultState } from '../types';

interface Props {
  locale: Locale;
  t: Translations;
  vault: VaultState;
  setVault: React.Dispatch<React.SetStateAction<VaultState>>;
  customRules: CustomRule[];
  setCustomRules: React.Dispatch<React.SetStateAction<CustomRule[]>>;
  auditRecords: AuditRecord[];
  isPro: boolean;
  onOpenUpgrade: () => void;
}

export const VaultRulesTab: React.FC<Props> = ({
  locale,
  t,
  vault,
  setVault,
  customRules,
  setCustomRules,
  auditRecords,
  isPro,
  onOpenUpgrade,
}) => {
  const mvaultInputRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [vaultStatus, setVaultStatus] = useState<string | null>(null);

  const [newLabel, setNewLabel] = useState('CLIENT');
  const [newPattern, setNewPattern] = useState('');
  const [newIsRegex, setNewIsRegex] = useState(false);

  const entries = useMemo(() => {
    const all = Object.values(vault.byOriginal);
    if (!search.trim()) return all;
    const q = search.toLowerCase();
    return all.filter(
      (e) => e.token.toLowerCase().includes(q) || e.original.toLowerCase().includes(q)
    );
  }, [vault, search]);

  const handleExportMvault = async () => {
    if (!isPro) {
      onOpenUpgrade();
      return;
    }
    setVaultStatus(null);
    try {
      const encrypted = await encryptVault(vault, passphrase);
      const blob = new Blob([encrypted], { type: 'application/json' });
      const stamp = new Date().toISOString().slice(0, 10);
      downloadBlob(blob, `maskvault_session_${stamp}.mvault`);
      setVaultStatus(
        locale === 'ko'
          ? 'AES-256-GCM으로 암호화된 .mvault 파일을 저장했습니다.'
          : 'Exported AES-256-GCM encrypted .mvault file.'
      );
    } catch (err) {
      setVaultStatus(err instanceof Error ? err.message : 'Encryption failed.');
    }
  };

  const handleImportMvault = async (file: File) => {
    if (!isPro) {
      onOpenUpgrade();
      return;
    }
    setVaultStatus(null);
    try {
      const text = await file.text();
      const restored = await decryptVault(text, passphrase);
      setVault(restored);
      setVaultStatus(
        locale === 'ko'
          ? `복호화 성공! ${Object.keys(restored.byToken).length}개 토큰을 볼트에 복원했습니다.`
          : `Decrypted! Loaded ${Object.keys(restored.byToken).length} tokens into active vault.`
      );
    } catch {
      setVaultStatus(
        locale === 'ko'
          ? '복호화 실패: 비밀번호가 틀렸거나 손상된 .mvault 파일입니다.'
          : 'Decryption failed: incorrect passphrase or invalid .mvault file.'
      );
    }
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPattern.trim()) return;
    if (!isPro && customRules.length >= FREE_CUSTOM_RULE_LIMIT) {
      onOpenUpgrade();
      return;
    }
    setCustomRules((prev) => [
      ...prev,
      {
        id: `rule-${Date.now()}`,
        label: newLabel.trim() || 'CUSTOM',
        pattern: newPattern.trim(),
        isRegex: newIsRegex,
        caseSensitive: false,
        enabled: true,
      },
    ]);
    setNewPattern('');
  };

  const handleDownloadAudit = (format: 'md' | 'json') => {
    if (!isPro) {
      onOpenUpgrade();
      return;
    }
    if (auditRecords.length === 0) return;
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'md') {
      const md = generateComplianceAuditMarkdown(auditRecords);
      downloadBlob(new Blob([md], { type: 'text/markdown;charset=utf-8' }), `maskvault_audit_${stamp}.md`);
    } else {
      downloadBlob(
        new Blob([JSON.stringify({ generatedAt: new Date().toISOString(), records: auditRecords }, null, 2)], {
          type: 'application/json;charset=utf-8',
        }),
        `maskvault_audit_${stamp}.json`
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Encrypted .mvault & Audit Certificate */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* AES-256-GCM .mvault */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <KeyRound className="h-4 w-4 text-emerald-600" />
                {t.encryptedVaultTitle}
              </h3>
              <p className="mt-1 text-xs text-slate-500">{t.encryptedVaultDesc}</p>
            </div>
            {!isPro && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                <Lock className="h-2.5 w-2.5" /> PRO
              </span>
            )}
          </div>

          <div className="mt-4 space-y-2.5">
            <input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder={t.passphrasePlaceholder}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleExportMvault()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5 text-emerald-400" />
                {t.exportMvaultBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isPro) {
                    onOpenUpgrade();
                    return;
                  }
                  mvaultInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {t.importMvaultBtn}
              </button>
              <input
                ref={mvaultInputRef}
                type="file"
                accept=".mvault,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleImportMvault(f);
                  e.target.value = '';
                }}
              />
            </div>
            {vaultStatus && <p className="text-xs font-medium text-emerald-700">{vaultStatus}</p>}
          </div>
        </div>

        {/* Compliance Redaction Audit Report */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <FileCheck2 className="h-4 w-4 text-emerald-600" />
                {t.auditReportTitle}
              </h3>
              <p className="mt-1 text-xs text-slate-500">{t.auditReportDesc}</p>
            </div>
            {!isPro && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                <Lock className="h-2.5 w-2.5" /> PRO
              </span>
            )}
          </div>

          <div className="mt-4">
            {auditRecords.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">{t.noAuditYet}</p>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-700">
                  {locale === 'ko'
                    ? `감사 대상 파일 ${auditRecords.length}건 기록됨 (원본 PII 0건 포함)`
                    : `${auditRecords.length} file session(s) ready for compliance export (0 raw PII included)`}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadAudit('md')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t.downloadAuditMd}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadAudit('json')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t.downloadAuditJson}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Custom Rules */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">{t.customRulesTitle}</h3>
            <p className="text-xs text-slate-500">{t.customRulesDesc}</p>
          </div>
          {!isPro && (
            <span className="text-xs text-slate-500">
              {customRules.length} / {FREE_CUSTOM_RULE_LIMIT} free rules
            </span>
          )}
        </div>

        <form onSubmit={handleAddRule} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder={t.ruleLabelPlaceholder}
            className="w-36 rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs uppercase focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="text"
            value={newPattern}
            onChange={(e) => setNewPattern(e.target.value)}
            placeholder={t.rulePatternPlaceholder}
            className="min-w-[220px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
          />
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={newIsRegex}
              onChange={(e) => setNewIsRegex(e.target.checked)}
            />
            {t.ruleRegexToggle}
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.addRuleBtn}
          </button>
        </form>

        {customRules.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {customRules.map((rule) => (
              <div
                key={rule.id}
                className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs text-violet-900"
              >
                <span className="font-mono font-bold">[{rule.label}]</span>
                <span>{rule.pattern}</span>
                {rule.isRegex && (
                  <span className="rounded bg-violet-200 px-1 text-[10px] font-bold">REGEX</span>
                )}
                <button
                  type="button"
                  onClick={() => setCustomRules((prev) => prev.filter((r) => r.id !== rule.id))}
                  className="text-violet-500 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Vault Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900">
            {t.vaultEntriesTitle} ({entries.length})
          </h3>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.vaultSearchPlaceholder}
                className="rounded-xl border border-slate-200 py-1.5 pr-3 pl-8 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setVault(createEmptyVault())}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t.clearVaultBtn}
            </button>
          </div>
        </div>

        {entries.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">
            {t.vaultEmpty}
          </p>
        ) : (
          <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left font-mono text-xs">
              <thead className="sticky top-0 bg-slate-50">
                <tr>
                  <th className="px-3 py-2 font-semibold text-slate-600">Token</th>
                  <th className="px-3 py-2 font-semibold text-slate-600">Original Value (Local Only)</th>
                  <th className="px-3 py-2 font-semibold text-slate-600">Type</th>
                  <th className="px-3 py-2 text-right font-semibold text-slate-600">Hits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {entries.map((entry) => (
                  <tr key={entry.token} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-bold text-emerald-700">{entry.token}</td>
                    <td className="max-w-[360px] truncate px-3 py-2 text-slate-800" title={entry.original}>
                      {entry.original}
                    </td>
                    <td className="px-3 py-2 text-slate-500">{entry.detectorId}</td>
                    <td className="px-3 py-2 text-right text-slate-600">{entry.hits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
