import { describe, expect, it } from 'vitest';
import {
  getDefaultEnabledDetectors,
  isValidIban,
  isValidKoreanBizNo,
  isValidKoreanRrn,
  isValidLuhn,
  isValidUsSsn,
} from './detectors';
import { decryptVault, encryptVault, sha256Hex } from './crypto';
import { createEmptyVault, rehydrateText, scrubTextInPlace } from './vault';

describe('MaskVault Detectors & Checksum Validators', () => {
  it('validates credit cards via Luhn and rejects fake sequences', () => {
    expect(isValidLuhn('4532-0151-1283-0366')).toBe(true);
    expect(isValidLuhn('4532-0151-1283-0367')).toBe(false);
    expect(isValidLuhn('0000-0000-0000-0000')).toBe(false);
  });

  it('validates Korean business registration numbers via official NTS checksum', () => {
    expect(isValidKoreanBizNo('120-88-00767')).toBe(true);
    expect(isValidKoreanBizNo('220-81-62517')).toBe(true);
    expect(isValidKoreanBizNo('120-88-00768')).toBe(false);
  });

  it('validates Korean RRN format & date bounds', () => {
    expect(isValidKoreanRrn('900101-1234561')).toBe(true);
    expect(isValidKoreanRrn('901345-1234567')).toBe(false);
  });

  it('validates IBAN mod-97 checksum and US SSN rules', () => {
    expect(isValidIban('DE89 3704 0044 0532 0130 00')).toBe(true);
    expect(isValidIban('DE89 3704 0044 0532 0130 01')).toBe(false);
    expect(isValidUsSsn('123-45-6789')).toBe(true);
    expect(isValidUsSsn('666-45-6789')).toBe(false);
  });
});

describe('MaskVault Deterministic Vault & Fuzzy Re-hydration', () => {
  it('assigns consistent tokens across repeated values and restores exact + fuzzy variants', () => {
    const vault = createEmptyVault();
    const detectors = getDefaultEnabledDetectors();

    const fakeKey = ['sk', 'proj', 'aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789'].join('-');
    const input =
      `Contact minsu.kim@hanbit.co.kr or 010-4821-9932. Repeat: minsu.kim@hanbit.co.kr. Key: ${fakeKey}`;

    const scrubbed = scrubTextInPlace(input, vault, detectors);
    expect(scrubbed.scrubbed).toContain('[EMAIL_001]');
    expect(scrubbed.scrubbed).toContain('[KR_PHONE_001]');
    expect(scrubbed.scrubbed).toContain('[SECRET_001]');
    expect(scrubbed.scrubbed).not.toContain('minsu.kim@hanbit.co.kr');
    // Same email gets the same token twice
    expect(scrubbed.scrubbed.match(/\[EMAIL_001\]/g)?.length).toBe(2);

    // Exact restore
    const exact = rehydrateText(scrubbed.scrubbed, vault, false);
    expect(exact.restored).toBe(input);
    expect(exact.exactCount).toBe(4);
    expect(exact.fuzzyCount).toBe(0);

    // Fuzzy restore for LLM-mangled tokens
    const mangledAiReply = 'Reply to [ email_01 ] and call KR_PHONE_001 regarding [secret-1].';
    const fuzzy = rehydrateText(mangledAiReply, vault, true);
    expect(fuzzy.restored).toBe(
      `Reply to minsu.kim@hanbit.co.kr and call 010-4821-9932 regarding ${fakeKey}.`
    );
    expect(fuzzy.fuzzyCount).toBe(3);
  });

  it('supports custom entity dictionary & regex rules', () => {
    const vault = createEmptyVault();
    const detectors = getDefaultEnabledDetectors();
    const res = scrubTextInPlace('Project Apollo signed with Acme Corp.', vault, detectors, [
      {
        id: 'r1',
        label: 'CODENAME',
        pattern: 'Project Apollo',
        isRegex: false,
        caseSensitive: false,
        enabled: true,
      },
    ]);
    expect(res.scrubbed).toBe('[CODENAME_001] signed with Acme Corp.');
  });

  it('preserves trailing whitespace after credit card matches', () => {
    const vault = createEmptyVault();
    const res = scrubTextInPlace('카드 4532-0151-1283-0366 승인 완료', vault, getDefaultEnabledDetectors());
    expect(res.scrubbed).toBe('카드 [CARD_001] 승인 완료');
  });
});

describe('MaskVault AES-256-GCM Encrypted .mvault & SHA-256', () => {
  it('encrypts and decrypts vault state round-trip with passphrase', async () => {
    const vault = createEmptyVault();
    const detectors = getDefaultEnabledDetectors();
    scrubTextInPlace('User alice@example.com card 4532-0151-1283-0366', vault, detectors);

    const encrypted = await encryptVault(vault, 's3cur3-passphrase');
    expect(encrypted).not.toContain('alice@example.com');
    expect(encrypted).toContain('maskvault-encrypted-v1');

    const restored = await decryptVault(encrypted, 's3cur3-passphrase');
    expect(restored.byToken['[EMAIL_001]']).toBe('alice@example.com');
    expect(restored.byToken['[CARD_001]']).toBe('4532-0151-1283-0366');

    await expect(decryptVault(encrypted, 'wrong-passphrase')).rejects.toThrow();
  });

  it('computes deterministic SHA-256 hex digest', async () => {
    const hash = await sha256Hex('maskvault');
    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });
});
