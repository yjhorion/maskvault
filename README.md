# MaskVault — 100% Offline Reversible PII & Secrets Scrubber for AI

![MaskVault Banner](./public/og-image.jpg)

**[Launch Live Web App → https://yjhorion.github.io/maskvault/](https://yjhorion.github.io/maskvault/)**

Scrub **Excel (`.xlsx`), CSV, JSON, PDF contracts/resumes, SQL, logs, and prompts** locally in your browser before pasting into ChatGPT, Claude, or Gemini — and restore original values in **1 click**.

**Zero server uploads. Zero third-party fonts. Zero analytics trackers.** Verifiable with DevTools Network tab + Offline Mode.

## Key Capabilities
- **100% Client-Side Privacy**: Everything runs in browser memory (`connect-src` CSP restricted solely to Polar.sh license validation when explicitly triggered).
- **Checksum-Validated Detectors (Low False Positives)**:
  - **Global**: Credit Cards (Luhn), IBAN (mod-97), US SSN (SSA rules), Emails, International Phones, IPv4.
  - **Developer Secrets**: OpenAI, Anthropic, AWS Access Keys, GitHub PATs, Stripe Keys, Slack Tokens, JWTs, PEM Private Keys, DB Connection URIs.
  - **Korean PIPA (개인정보보호법)**: 주민등록번호(체크섬/생년월일 검증), 사업자등록번호(국세청 체크섬), 한국 휴대폰/유선번호, 한국 은행 계좌번호.
- **Deterministic Cross-File Pseudonymization**: The same email/person receives the exact same token (`[EMAIL_001]`) across rows, sheets, and files so AI data analysis (`JOIN`, `GROUP BY`, pivot summaries) remains accurate.
- **Re-hydration Engine**: Paste AI responses or upload AI-processed `.xlsx`/`.csv`/`.json` files to restore original values locally (with Fuzzy LLM recovery for `[ email_01 ]` drift in Pro).
- **AES-256-GCM Encrypted `.mvault` Files (Pro)**: Save & reload mapping dictionaries offline with Web Crypto API (`PBKDF2` 250,000 iterations).
- **Compliance Redaction Audit Certificate (Pro)**: Export SHA-256 verified Markdown/JSON reports with zero raw PII.

## Local Development

```bash
npm install
npm test
npm run dev
```

## Zero-Backend Polar.sh Monetization Setup
1. Create a one-time digital product with **License Keys** enabled on [Polar.sh](https://polar.sh).
2. Copy `.env.example` to `.env` and set:
   - `VITE_POLAR_ORG_ID` (from Polar Settings → Identifiers)
   - `VITE_POLAR_CHECKOUT_URL` (your Polar Checkout Link)
3. Deploy the static build (`npm run build` → `dist/`) to **Vercel** or **Cloudflare Pages** ($0/month).
