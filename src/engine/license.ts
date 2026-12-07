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
 * Activate & validate a Polar.sh License Key directly from the browser using Polar's
 * CORS-enabled, unauthenticated Customer Portal endpoints.
 * Supports both activation-limited keys (activate -> activation_id) and unlimited keys (validate).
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

  const base = isSandbox
    ? 'https://sandbox-api.polar.sh/v1/customer-portal/license-keys'
    : 'https://api.polar.sh/v1/customer-portal/license-keys';

  try {
    // Step 1: Attempt activation (required when activation limit is set on Polar product)
    const activateResp = await fetch(`${base}/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: trimmedKey,
        organization_id: orgId,
        label: `MaskVault Browser (${navigator.platform || 'Web'})`,
      }),
    });

    if (activateResp.ok) {
      const actData = (await activateResp.json()) as {
        id?: string;
        license_key?: { status?: string; customer?: { email?: string } };
      };
      const status = actData.license_key?.status ?? 'granted';
      if (status === 'granted') {
        const next: LicenseState = {
          isPro: true,
          key: trimmedKey,
          validatedAt: new Date().toISOString(),
          customerEmail: actData.license_key?.customer?.email,
          status: actData.id ? `granted:${actData.id}` : 'granted',
        };
        saveStoredLicense(next);
        return { ok: true, state: next };
      }
      return { ok: false, state: { isPro: false }, error: `STATUS_${status}` };
    }

    // If activation limit is reached (403) or key not found (404), surface clear error
    if (activateResp.status === 404) {
      return { ok: false, state: { isPro: false }, error: 'INVALID_KEY' };
    }
    if (activateResp.status === 403) {
      return { ok: false, state: { isPro: false }, error: 'ACTIVATION_LIMIT_REACHED' };
    }

    // Step 2: Fallback to plain validate (for keys with no activation limit)
    const validateResp = await fetch(`${base}/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: trimmedKey,
        organization_id: orgId,
      }),
    });

    if (!validateResp.ok) {
      return {
        ok: false,
        state: { isPro: false },
        error: validateResp.status === 404 ? 'INVALID_KEY' : `HTTP_${validateResp.status}`,
      };
    }

    const data = (await validateResp.json()) as {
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
