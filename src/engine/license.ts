import { LicenseState } from '../types';

const STORAGE_KEY = 'maskvault_license_v1';

export function getPolarConfig() {
  return {
    orgId: (import.meta.env.VITE_POLAR_ORG_ID as string | undefined)?.trim() ?? '',
    checkoutUrl: (import.meta.env.VITE_POLAR_CHECKOUT_URL as string | undefined)?.trim() ?? '',
    isSandbox: (import.meta.env.VITE_POLAR_SANDBOX as string | undefined) === 'true',
  };
}

export function loadStoredLicense(): LicenseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { isPro: false };
    const parsed = JSON.parse(raw) as LicenseState;
    if (parsed && typeof parsed.isPro === 'boolean') {
      return parsed;
    }
  } catch {
    // Ignore storage access errors
  }
  return { isPro: false };
}

export function saveStoredLicense(state: LicenseState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function clearStoredLicense(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export interface ValidationOutcome {
  ok: boolean;
  state: LicenseState;
  error?: string;
}

/**
 * Validate a Polar.sh License Key directly from the browser using Polar's
 * CORS-enabled, unauthenticated Customer Portal endpoint.
 * Zero backend required; zero network calls unless user explicitly clicks Activate.
 */
export async function validatePolarLicenseKey(licenseKey: string): Promise<ValidationOutcome> {
  const trimmedKey = licenseKey.trim();
  if (!trimmedKey) {
    return { ok: false, state: { isPro: false }, error: 'EMPTY_KEY' };
  }

  const { orgId, isSandbox } = getPolarConfig();
  if (!orgId) {
    return {
      ok: false,
      state: { isPro: false },
      error: 'POLAR_NOT_CONFIGURED',
    };
  }

  const endpoint = isSandbox
    ? 'https://sandbox-api.polar.sh/v1/customer-portal/license-keys/validate'
    : 'https://api.polar.sh/v1/customer-portal/license-keys/validate';

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: trimmedKey,
        organization_id: orgId,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        state: { isPro: false },
        error: response.status === 404 ? 'INVALID_KEY' : `HTTP_${response.status}`,
      };
    }

    const data = (await response.json()) as {
      status?: string;
      customer?: { email?: string };
    };

    if (data.status === 'granted') {
      const next: LicenseState = {
        isPro: true,
        key: trimmedKey,
        validatedAt: new Date().toISOString(),
        customerEmail: data.customer?.email,
        status: data.status,
      };
      saveStoredLicense(next);
      return { ok: true, state: next };
    }

    return {
      ok: false,
      state: { isPro: false },
      error: `STATUS_${data.status ?? 'REVOKED'}`,
    };
  } catch {
    return {
      ok: false,
      state: { isPro: false },
      error: 'NETWORK_ERROR',
    };
  }
}
