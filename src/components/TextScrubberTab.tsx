import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  Copy,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { DETECTOR_CATALOG, DETECTOR_MAP } from '../engine/detectors';
import { cloneVault, rehydrateText, scrubTextInPlace } from '../engine/vault';
import { buildSimulatedAiReply } from '../data/samples';
import { Translations } from '../i18n/translations';
import { CustomRule, DetectorId, Locale, VaultState } from '../types';

interface Props {
  locale: Locale;
  t: Translations;
  vault: VaultState;
  setVault: React.Dispatch<React.SetStateAction<VaultState>>;
  enabledDetectors: Record<DetectorId, boolean>;
  setEnabledDetectors: React.Dispatch<React.SetStateAction<Record<DetectorId, boolean>>>;
  customRules: CustomRule[];
  isPro: boolean;
  onOpenUpgrade: () => void;
  sourceText: string;
  setSourceText: (v: string) => void;
}

const GROUP_BADGE: Record<string, string> = {
  secret: 'bg-rose-50 text-rose-700 border-rose-200',
  financial: 'bg-amber-50 text-amber-800 border-amber-200',
  identity: 'bg-orange-50 text-orange-800 border-orange-200',
  contact: 'bg-sky-50 text-sky-800 border-sky-200',
  custom: 'bg-violet-50 text-violet-800 border-violet-200',
};

export const TextScrubberTab: React.FC<Props> = ({
  locale,
  t,
  vault,
  setVault,
  enabledDetectors,
  setEnabledDetectors,
  customRules,
  isPro,
  onOpenUpgrade,
  sourceText,
  setSourceText,
}) => {
  const [scrubbedText, setScrubbedText] = useState('');
  const [lastCounts, setLastCounts] = useState<Partial<Record<DetectorId, number>>>({});
  const [copiedMode, setCopiedMode] = useState<'plain' | 'hint' | 'restored' | null>(null);

  const [aiReplyInput, setAiReplyInput] = useState('');
  const [fuzzyEnabled, setFuzzyEnabled] = useState(false);

  const handleScrub = (textToScrub = sourceText) => {
    const nextVault = cloneVault(vault);
    const res = scrubTextInPlace(textToScrub, nextVault, enabledDetectors, customRules);
    setVault(nextVault);
    setScrubbedText(res.scrubbed);
    setLastCounts(res.countsByDetector);
  };

  // Auto-recompute scrubbed preview when sourceText or detectors change if user already has input
  React.useEffect(() => {
    if (!sourceText.trim()) {
      setScrubbedText('');
      setLastCounts({});
      return;
    }
    const nextVault = cloneVault(vault);
    const res = scrubTextInPlace(sourceText, nextVault, enabledDetectors, customRules);
    setScrubbedText(res.scrubbed);
    setLastCounts(res.countsByDetector);
    // Sync newly discovered tokens into the live vault so Re-hydrate works immediately
    if (Object.keys(nextVault.byToken).length !== Object.keys(vault.byToken).length) {
      setVault(nextVault);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceText, enabledDetectors, customRules]);

  const rehydrateResult = useMemo(() => {
    if (!aiReplyInput.trim()) {
      return { restored: '', exactCount: 0, fuzzyCount: 0, unmatchedTokens: [] };
    }
    return rehydrateText(aiReplyInput, vault, isPro && fuzzyEnabled);
  }, [aiReplyInput, vault, isPro, fuzzyEnabled]);

  const fuzzyPreviewCount = useMemo(() => {
    if (!aiReplyInput.trim() || isPro) return 0;
    const withFuzzy = rehydrateText(aiReplyInput, vault, true);
    return withFuzzy.fuzzyCount;
  }, [aiReplyInput, vault, isPro]);

  const totalMasked = Object.values(lastCounts).reduce((s, n) => s + (n ?? 0), 0);

  const copyToClipboard = async (text: string, mode: 'plain' | 'hint' | 'restored') => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(null), 1800);
  };

  const handleCopyWithHint = () => {
    const hint =
      locale === 'ko'
        ? '\n\n[지시사항: 대괄호로 감싸진 [EMAIL_001], [PHONE_001] 같은 플레이스홀더 토큰은 변형하지 말고 그대로 유지해 답변해 주세요.]'
        : '\n\n[Instruction: Keep all bracketed placeholder tokens like [EMAIL_001] or [PHONE_001] intact verbatim in your response.]';
    void copyToClipboard(scrubbedText + hint, 'hint');
  };

  const handleSimulateReply = () => {
    const base = scrubbedText || sourceText;
    if (!base.trim()) return;
    setAiReplyInput(buildSimulatedAiReply(base, locale));
  };

  const toggleDetector = (id: DetectorId) => {
    setEnabledDetectors((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Detector Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-600 uppercase">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            {t.detectorsTitle}
          </div>
          <span className="text-xs text-slate-500">
            {Object.values(vault.byToken).length}{' '}
            {locale === 'ko' ? '개 토큰 볼트 저장됨' : 'unique tokens in session vault'}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DETECTOR_CATALOG.map((det) => {
            const active = enabledDetectors[det.id];
            const hitCount = lastCounts[det.id] ?? 0;
            return (
              <button
                key={det.id}
                type="button"
                onClick={() => toggleDetector(det.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? GROUP_BADGE[det.group]
                    : 'border-slate-200 bg-slate-50 text-slate-400 line-through'
                }`}
              >
                <span>{locale === 'ko' ? det.labelKo : det.labelEn}</span>
                {hitCount > 0 && (
                  <span className="rounded-full bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {hitCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Scrub Area */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Input */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-800">{t.inputTitle}</h2>
            <div className="flex items-center gap-2">
              {sourceText && (
                <button
                  type="button"
                  onClick={() => {
                    setSourceText('');
                    setScrubbedText('');
                    setLastCounts({});
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.clearText}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleScrub()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                {t.scrubButton}
              </button>
            </div>
          </div>
          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder={t.inputPlaceholder}
            rows={11}
            className="w-full flex-1 resize-y rounded-b-2xl bg-white p-4 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
        </div>

        {/* Right: Scrubbed Output */}
        <div className="flex flex-col rounded-2xl border border-emerald-200/80 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/40 px-4 py-3 rounded-t-2xl">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-800">{t.outputTitle}</h2>
              {totalMasked > 0 && (
                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                  {totalMasked} {locale === 'ko' ? '건 보호됨' : 'masked'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!scrubbedText}
                onClick={() => void copyToClipboard(scrubbedText, 'plain')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              >
                {copiedMode === 'plain' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedMode === 'plain' ? t.copied : t.copyPrompt}
              </button>
              <button
                type="button"
                disabled={!scrubbedText}
                onClick={handleCopyWithHint}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-40"
              >
                {copiedMode === 'hint' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {copiedMode === 'hint' ? t.copied : t.copyPromptWithHint}
              </button>
            </div>
          </div>

          <textarea
            readOnly
            value={scrubbedText}
            placeholder={t.outputPlaceholder}
            rows={11}
            className="w-full flex-1 resize-y rounded-b-2xl bg-slate-50/50 p-4 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />

          {/* Summary footer */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">
            {totalMasked === 0 ? (
              <span>{t.noPiiFound}</span>
            ) : (
              <>
                <span className="font-medium text-slate-600">{t.detectedSummary}</span>
                {Object.entries(lastCounts).map(([detId, count]) => {
                  const meta = DETECTOR_MAP[detId as DetectorId];
                  return (
                    <span
                      key={detId}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                        GROUP_BADGE[meta?.group ?? 'custom']
                      }`}
                    >
                      {locale === 'ko' ? meta?.labelKo : meta?.labelEn}: {count}
                    </span>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Step 3: Re-hydrate AI Reply */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ArrowRightLeft className="h-4 w-4 text-emerald-600" />
              {t.rehydrateTitle}
            </h3>
            <p className="mt-1 text-xs text-slate-500">{t.rehydrateDesc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!scrubbedText}
              onClick={handleSimulateReply}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.simulateAiReply}
            </button>

            <label
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                isPro
                  ? 'border-slate-200 bg-white text-slate-700'
                  : 'border-amber-200 bg-amber-50/70 text-amber-900'
              }`}
              onClick={(e) => {
                if (!isPro) {
                  e.preventDefault();
                  onOpenUpgrade();
                }
              }}
            >
              <input
                type="checkbox"
                checked={isPro && fuzzyEnabled}
                onChange={(e) => setFuzzyEnabled(e.target.checked)}
                disabled={!isPro}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>{t.fuzzyModeLabel}</span>
              {!isPro && (
                <span className="inline-flex items-center gap-0.5 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  <Lock className="h-2.5 w-2.5" />
                  {t.fuzzyProTag}
                </span>
              )}
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <textarea
              value={aiReplyInput}
              onChange={(e) => setAiReplyInput(e.target.value)}
              placeholder={t.rehydrateInputPlaceholder}
              rows={6}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col">
            <div className="relative flex-1">
              <textarea
                readOnly
                value={rehydrateResult.restored}
                placeholder={t.rehydrateOutputPlaceholder}
                rows={6}
                className="w-full rounded-xl border border-emerald-200 bg-emerald-50/30 p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {rehydrateResult.restored && (
                <button
                  type="button"
                  onClick={() => void copyToClipboard(rehydrateResult.restored, 'restored')}
                  className="absolute right-2.5 bottom-3 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
                >
                  {copiedMode === 'restored' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedMode === 'restored' ? t.copied : 'Copy'}
                </button>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-slate-600">
                <RotateCcw className="h-3.5 w-3.5 text-emerald-600" />
                <span>
                  {t.restoredBadge}:{' '}
                  <strong className="text-slate-900">
                    {rehydrateResult.exactCount + rehydrateResult.fuzzyCount}
                  </strong>{' '}
                  ({rehydrateResult.exactCount} exact
                  {rehydrateResult.fuzzyCount > 0 ? `, +${rehydrateResult.fuzzyCount} fuzzy` : ''})
                </span>
              </div>

              {!isPro && fuzzyPreviewCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-200"
                >
                  <Lock className="h-3 w-3" />
                  {locale === 'ko'
                    ? `AI가 변형한 토큰 ${fuzzyPreviewCount}건 감지 — Pro 퍼지 복원으로 즉시 복구`
                    : `${fuzzyPreviewCount} LLM-mangled token(s) detected — Unlock Fuzzy Pro`}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
