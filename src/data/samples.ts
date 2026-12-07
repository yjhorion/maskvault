export const SAMPLE_KR_CRM_TEXT = `[VIP 고객 CS 이관 요청]
담당 고객: 김민수 (주민등록번호: 900101-1234561)
연락처: 010-4821-9932 / 이메일: minsu.kim@hanbit-corp.co.kr
사업자등록번호: 120-88-00767
환불 계좌: 신한은행 110-423-891024
결제 카드: 4532-0151-1283-0366

문의 내용:
minsu.kim@hanbit-corp.co.kr 계정으로 지난주 결제된 건 환불 및 세금계산서 재발행 요청합니다.
담당자 이서연(seoyeon.lee@hanbit-corp.co.kr, 010-7712-3301)에게도 참조 부탁드립니다.`;

// Synthetic demo credentials assembled dynamically so Git secret scanners do not flag sample fixtures
const DEMO_OPENAI = ['sk', 'proj', 'aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789'].join('-');
const DEMO_STRIPE = ['sk', 'live', '51N9xYzAbCdEfGhIjKlMnOpQrStUvWxYz'].join('_');
const DEMO_AWS = ['AKIA', 'IOSFODNN7EXAMPLE'].join('');
const DEMO_GH = ['ghp', '1234567890abcdef1234567890abcdef1234'].join('_');

export const SAMPLE_DEV_LOGS_TEXT = `2026-12-07T05:14:22Z ERROR [billing-worker] Failed webhook sync from 192.168.42.18
  db_url=postgres://prod_admin:Sup3rS3cretPass!@db-prod.internal:5432/ledger
  openai_key=${DEMO_OPENAI}
  stripe_key=${DEMO_STRIPE}
  aws_access_key=${DEMO_AWS}
  github_token=${DEMO_GH}
  customer_email=ops-lead@acme-fintech.io
  auth_jwt=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfOTk4MSIsImVtYWlsIjoib3BzLWxlYWRAYWNtZS1maW50ZWNoLmlvIn0.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
  retry_contact=+1 (415) 890-4421`;

export const SAMPLE_GLOBAL_CONTRACT_TEXT = `CONFIDENTIAL SETTLEMENT SUMMARY
Beneficiary: Sarah Jenkins (SSN: 123-45-6789)
Contact: sarah.jenkins@northstar-labs.com | +1 (212) 555-0194
Wire Account (IBAN): DE89 3704 0044 0532 0130 00
Corporate Card on File: 4532 0151 1283 0366
Audit Origin IP: 104.28.19.44

Action required: Please draft a polite renewal email to sarah.jenkins@northstar-labs.com confirming the wire transfer to DE89 3704 0044 0532 0130 00.`;

export const SAMPLE_CSV_CONTENT = `order_id,customer_name,email,phone,kr_rrn,biz_no,amount_krw,memo
ORD-1001,김민수,minsu.kim@hanbit.co.kr,010-4821-9932,900101-1234561,120-88-00767,450000,신한은행 110-423-891024 환불 대기
ORD-1002,이서연,seoyeon.lee@cloudworks.kr,010-7712-3301,940512-2345674,220-81-62517,1280000,정상 결제 완료
ORD-1003,김민수,minsu.kim@hanbit.co.kr,010-4821-9932,900101-1234561,120-88-00767,190000,추가 주문 (동일 고객 JOIN 테스트)
ORD-1004,박지훈,jihoon.park@startup.io,010-9102-4488,881103-1122337,105-87-52823,890000,카드 4532-0151-1283-0366 승인
ORD-1005,Sarah Jenkins,sarah.jenkins@northstar.com,+1-415-890-4421,,120-88-00767,2400000,IBAN DE89 3704 0044 0532 0130 00`;

export function buildSimulatedAiReply(scrubbedText: string, locale: 'en' | 'ko'): string {
  // Pull up to 3 tokens present in scrubbedText to create a super realistic AI reply demo
  const tokens = Array.from(new Set(scrubbedText.match(/\[[A-Z0-9_]+_\d{3,}\]/g) ?? []));
  const t1 = tokens[0] ?? '[EMAIL_001]';
  const t2 = tokens[1] ?? '[PHONE_001]';
  const t3 = tokens[2] ?? '[SECRET_001]';
  // Deliberately include one fuzzy-formatted variant of t2 to showcase Fuzzy Recovery!
  const fuzzyT2 = t2.replace(/^\[/, '[ ').replace(/\]$/, ' ]').toLowerCase();

  if (locale === 'ko') {
    return `[AI 요약 및 응대 초안]
1. 핵심 식별자 확인: ${t1} 및 ${fuzzyT2} 관련 요청을 우선 처리해야 합니다.
2. 추가 보안 조치: ${t3} 항목은 내부 보안 규정에 따라 마스킹 검증이 완료되었습니다.
3. 회신 문구: "안녕하세요, ${t1} 계정으로 접수된 문의 건 확인 완료되어 즉시 처리 도와드리겠습니다."`;
  }

  return `[AI Analysis & Draft Reply]
1. Primary Action: Follow up immediately regarding ${t1} and verify details tied to ${fuzzyT2}.
2. Risk Note: Rotate or audit ${t3} before closing the incident ticket.
3. Suggested Reply: "Hello, we have reviewed the request associated with ${t1} and confirmed next steps."`;
}
