import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, KeyRound, Loader2, X } from 'lucide-react';
import {
  clearStoredLicense,
  getPolarConfig,
  validatePolarLicenseKey,
} from '../engine/license';
import { Translations } from '../i18n/translations';
import { LicenseState, Locale } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  t: Translations;
  license: LicenseState;
  setLicense: (next: LicenseState) => void;
}

export const LicenseModal: React.FC<Props> = ({
  open,
  onClose,
  locale,
  t,
  license,
  setLicense,
}) => {
  const [keyInput, setKeyInput] = useState(license.key ?? '');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const { checkoutUrl } = getPolarConfig();

  if (!open) return null;

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const res = await validatePolarLicenseKey(keyInput);
    setLoading(false);

    if (res.ok) {
      setLicense(res.state);
      setMessage({
        type: 'ok',
        text:
          locale === 'ko'
            ? 'Pro 평생 라이선스가 성공적으로 활성화되었습니다!'
            : 'Pro Lifetime license activated successfully!',
      });
    } else {
      const errMap: Record<string, string> =
        locale === 'ko'
          ? {
              EMPTY_KEY: '라이선스 키를 입력해 주세요.',
              POLAR_NOT_CONFIGURED:
                '결제 스토어(Polar.sh)가 아직 연결 중입니다. 곧 공식 스토어 링크가 오픈됩니다.',
              INVALID_KEY: '유효하지 않은 라이선스 키입니다. 오타를 확인해 주세요.',
              ACTIVATION_LIMIT_REACHED: '기기 활성화 한도(5대)에 도달했습니다. Polar 고객 포털에서 기존 기기를 해제해 주세요.',
              NETWORK_ERROR: '네트워크 오류: 인터넷 연결을 확인한 뒤 다시 시도해 주세요.',
            }
          : {
              EMPTY_KEY: 'Please enter a license key.',
              POLAR_NOT_CONFIGURED:
                'Polar.sh store Organization ID is not configured yet in this build.',
              INVALID_KEY: 'Invalid license key. Please double-check your key.',
              ACTIVATION_LIMIT_REACHED: 'Activation limit (5 devices) reached. Manage activations in your Polar customer portal.',
              NETWORK_ERROR: 'Network error while validating with Polar.sh. Please retry.',
            };
      setMessage({
        type: 'err',
        text: errMap[res.error ?? ''] ?? `Validation error (${res.error})`,
      });
    }
  };

  const handleDeactivate = () => {
    clearStoredLicense();
    setLicense({ isPro: false });
    setKeyInput('');
    setMessage(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">{t.modalTitle}</h3>
              <p className="text-xs text-slate-500">Polar.sh Merchant of Record</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-600">{t.modalSubtitle}</p>

        {license.isPro ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {t.proActive}
              </div>
              {license.customerEmail && (
                <p className="mt-1 text-emerald-800">Email: {license.customerEmail}</p>
              )}
              {license.key && (
                <p className="mt-1 font-mono text-[11px] text-emerald-700">
                  Key: {license.key.slice(0, 8)}••••••••
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleDeactivate}
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                {t.deactivateBtn}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {t.closeBtn}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleActivate(e)} className="mt-4 space-y-3">
            <input
              type="text"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder={t.licenseKeyPlaceholder}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-xs focus:border-emerald-500 focus:outline-none"
            />

            {message && (
              <p
                className={`rounded-xl px-3 py-2 text-xs font-medium ${
                  message.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {message.text}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {t.activateBtn}
            </button>

            {checkoutUrl && (
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                {t.buyProBtn}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
