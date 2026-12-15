export interface RequiresCheckoutAuthParams {
    authLoading: boolean;
    isAuthenticated: boolean;
}

/**
 * Returns true when authentication has resolved and the shopper is not signed in.
 */
export function requiresCheckoutAuth(params: RequiresCheckoutAuthParams): boolean {
    if (params.authLoading || params.isAuthenticated) {
        return false;
    }
    return true;
}

/**
 * Returns the canonical relative checkout URL preserving active checkout mode.
 */
export function getCheckoutCallbackUrl(modeParam: string | null): string {
    const cleanMode = modeParam === 'buy_now' || modeParam === 'selected' ? modeParam : null;
    return cleanMode ? `/checkout?mode=${encodeURIComponent(cleanMode)}` : '/checkout';
}

/**
 * Builds an auth route URL that returns the shopper directly back to /checkout
 * (preserving valid ?mode=buy_now or ?mode=selected query params).
 */
export function buildCheckoutAuthUrl(type: 'sign-in' | 'sign-up', modeParam: string | null): string {
    const callbackUrl = getCheckoutCallbackUrl(modeParam);
    const basePath = type === 'sign-up' ? '/auth/sign-up' : '/auth/sign-in';
    return `${basePath}?callbackUrl=${encodeURIComponent(callbackUrl)}`;
}
