export const CLARITY_ID_PATTERN = /^[a-zA-Z0-9_-]{4,32}$/;

declare global {
    interface Window {
        clarity?: (...args: unknown[]) => void;
    }
}

/**
 * Validates and normalizes a Microsoft Clarity project ID.
 * Rejects blank, malformed, or potentially unsafe values.
 */
export function normalizeClarityProjectId(raw?: string | null): string | null {
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!CLARITY_ID_PATTERN.test(trimmed)) return null;
    return trimmed;
}

/**
 * Builds the official Microsoft Clarity async bootstrap script snippet.
 */
export function buildClarityBootstrapScript(projectId: string): string {
    const cleanId = normalizeClarityProjectId(projectId);
    if (!cleanId) return '';
    return `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", ${JSON.stringify(cleanId)});`;
}

/**
 * Maps a storefront pathname to a coarse route section tag for Clarity filtering.
 */
export function getClarityRouteSection(pathname: string): string {
    const path = pathname || '/';
    if (path === '/') return 'home';
    if (path.startsWith('/shop')) return 'shop';
    if (path.startsWith('/product')) return 'product';
    if (path.startsWith('/cart')) return 'cart';
    if (path.startsWith('/checkout/cod-confirmed') || path.startsWith('/checkout/success')) {
        return 'order_confirmed';
    }
    if (path.startsWith('/checkout')) return 'checkout';
    if (path.startsWith('/track')) return 'track';
    if (path.startsWith('/account') || path.startsWith('/profile')) return 'account';
    if (path.startsWith('/auth')) return 'auth';
    return 'other';
}

function getClarityFn(): ((...args: unknown[]) => void) | null {
    if (typeof window === 'undefined' || typeof window.clarity !== 'function') {
        return null;
    }
    return window.clarity;
}

/**
 * Associates the current Clarity session with an opaque customer ID (no email/phone PII).
 */
export function identifyClarityUser(customId: string, friendlyName?: string, pageId?: string): void {
    const clarity = getClarityFn();
    const cleanId = customId.trim();
    if (!clarity || !cleanId) return;
    clarity('identify', cleanId, undefined, pageId, friendlyName);
}

/**
 * Attaches a custom key/value tag to the current Clarity session.
 */
export function setClarityTag(key: string, value: string | string[]): void {
    const clarity = getClarityFn();
    if (!clarity || !key.trim()) return;
    clarity('set', key, value);
}

/**
 * Emits a custom storefront funnel event to Microsoft Clarity.
 */
export function trackClarityEvent(eventName: string): void {
    const clarity = getClarityFn();
    if (!clarity || !eventName.trim()) return;
    clarity('event', eventName);
}

/**
 * Marks the current session for prioritized Clarity recording retention.
 */
export function upgradeClaritySession(reason: string): void {
    const clarity = getClarityFn();
    if (!clarity || !reason.trim()) return;
    clarity('upgrade', reason);
}
