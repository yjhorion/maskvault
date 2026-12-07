import React from 'react';
import { Check, ExternalLink, KeyRound, ShieldCheck, WifiOff } from 'lucide-react';
import { getPolarConfig } from '../engine/license';
import { Translations } from '../i18n/translations';
import { Locale } from '../types';

interface Props {
  locale: Locale;
  t: Translations;
  isPro: boolean;
  onOpenLicenseModal: () => void;
}

export const PricingTrustTab: React.FC<Props> = ({
  locale,
  t,
  isPro,
  onOpenLicenseModal,
}) => {
  const { checkoutUrl } = getPolarConfig();

  const freeFeatures =
    locale === 'ko'
      ? [
          '텍스트·프롬프트·코드·로그 무제한 가명처리',
          'ChatGPT / Claude 답변 정확한 원클릭 복원',
          '한국(주민번호·사업자·계좌·전화) & 글로벌(카드 Luhn·IBAN·SSN·API 키) 내장 감지기 전체',
          'Excel(.xlsx) / CSV / JSON 최대 250행(1시트) & PDF 3페이지 워터마크 없는 내보내기',
          '커스텀 개체/정규식 규칙 3개 무료 체험',
          '회원가입 불필요 · 외부 전송 0바이트',
        ]
      : [
          'Unlimited text, prompt, SQL, and developer log scrubbing',
          'Exact 1-click re-hydration of ChatGPT / Claude / Gemini replies',
          'All built-in Global (Luhn Cards, IBAN, SSN, API Secrets) & Korean PIPA detectors',
          'Excel (.xlsx) / CSV / JSON up to 250 rows (1 sheet) & PDF documents up to 3 pages',
          'Up to 3 custom entity / regex rules',
          'No signup required · 0 bytes uploaded',
        ];

  const proFeatures =
    locale === 'ko'
      ? [
          '무료 버전의 모든 기능 포함',
          '무제한 행 수 & 다중 시트 Excel(.xlsx) · 대용량 CSV/JSON · 무제한 페이지 PDF 문서 가명처리',
          '다중 파일 간 동일 인물 일관 토큰 유지 (AI 분석 시 JOIN·집계 정확도 보존)',
          'AES-256-GCM 암호화 .mvault 파일 저장/불러오기 (며칠 뒤에도 결과 복원)',
          '퍼지 AI 복원 엔진 (LLM이 [ email_01 ]처럼 변형한 토큰도 자동 원복)',
          '무제한 커스텀 개체 사전 & 정규식 룰팩 (고객사명·프로젝트 코드명 일괄 보호)',
          '개인정보보호법(PIPA)·GDPR 가명처리 감사 리포트 (.md/.json, SHA-256 포함)',
          '월 구독 없는 평생 1회 결제 · 추후 v1.x 업데이트 무료 포함',
        ]
      : [
          'Everything in Free Forever',
          'Unlimited rows, multi-sheet Excel (.xlsx), large CSV/JSON & unlimited-page PDF documents',
          'Consistent cross-sheet & cross-file pseudonymization (preserves SQL/Excel JOINs)',
          'AES-256-GCM encrypted .mvault export/import (resume re-hydration days later)',
          'Fuzzy LLM Re-hydration Engine (recovers [ email_01 ] / EMAIL_001 drift)',
          'Unlimited Custom Entity Dictionaries & Regex Rule Packs',
          'PIPA / GDPR Compliance Redaction Audit Certificate (.md & .json with SHA-256)',
          'Single one-time lifetime payment · All v1.x updates included',
        ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {t.pricingHeading}
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{t.pricingSubheading}</p>
      </div>

      {/* Pricing Cards */}
      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
        {/* Free */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <h3 className="text-base font-bold text-slate-900">{t.freeTierTitle}</h3>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-slate-900">{t.freeTierPrice}</span>
              <span className="text-xs text-slate-500">/ forever</span>
            </div>
            <ul className="mt-6 space-y-2.5 text-xs text-slate-600">
              {freeFeatures.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 rounded-xl bg-slate-100 py-2.5 text-center text-xs font-semibold text-slate-600">
            {locale === 'ko' ? '현재 바로 사용 가능 (가입 불필요)' : 'Active Right Now — No Account Needed'}
          </div>
        </div>

        {/* Pro Lifetime */}
        <div className="relative flex flex-col justify-between rounded-2xl border-2 border-emerald-500 bg-slate-900 p-6 text-white shadow-lg">
          <div className="absolute -top-3 right-5 rounded-full bg-emerald-500 px-3 py-0.5 text-[11px] font-extrabold text-slate-950 uppercase">
            {locale === 'ko' ? '런칭 특가 35% 할인' : 'Launch Early Bird · Save $10'}
          </div>

          <div>
            <h3 className="text-base font-bold text-emerald-400">{t.proTierTitle}</h3>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-white">{t.proTierPrice}</span>
              <span className="text-sm text-slate-400 line-through">$29</span>
              <span className="text-xs text-emerald-300">
                {locale === 'ko' ? '평생 1회 결제' : 'one-time lifetime'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">{t.proTierSub}</p>

            <ul className="mt-6 space-y-2.5 text-xs text-slate-200">
              {proFeatures.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 space-y-2">
            {isPro ? (
              <div className="rounded-xl bg-emerald-500/20 py-2.5 text-center text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/40">
                ✓ {t.proActive}
              </div>
            ) : (
              <>
                {checkoutUrl ? (
                  <a
                    href={checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-3 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400"
                  >
                    {t.buyProBtn}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenLicenseModal}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-3 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400"
                  >
                    {t.buyProBtn}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenLicenseModal}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {locale === 'ko' ? '이미 라이선스 키가 있으신가요?' : 'Already have a license key?'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Zero-Trust Verification Proof */}
      <div className="mx-auto max-w-4xl rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <WifiOff className="h-5 w-5 text-emerald-600" />
          {t.verifyTitle}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {[t.verifyStep1, t.verifyStep2, t.verifyStep3].map((step, idx) => (
            <div key={idx} className="rounded-xl border border-emerald-200/70 bg-white p-4 text-xs text-slate-700">
              <span className="mb-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
                {idx + 1}
              </span>
              <p className="leading-relaxed">{step}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-600">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>
            {locale === 'ko'
              ? 'MaskVault는 외부 웹폰트나 트래킹 스크립트조차 로드하지 않습니다. 라이선스 키 활성화 버튼을 직접 누를 때만 Polar.sh 공식 검증 API와 통신합니다.'
              : 'MaskVault does not even load third-party web fonts or analytics trackers. The only optional network request happens when you explicitly click Activate License.'}
          </span>
        </div>
      </div>
    </div>
  );
};
