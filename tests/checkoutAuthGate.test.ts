import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
    requiresCheckoutAuth,
    buildCheckoutAuthUrl,
} from '../src/lib/checkoutAuthGate.ts';

describe('Mandatory Checkout Authentication Gate', () => {
    it('requires sign-in only when auth finished loading and shopper is unauthenticated', () => {
        assert.equal(requiresCheckoutAuth({ authLoading: false, isAuthenticated: false }), true);
        assert.equal(requiresCheckoutAuth({ authLoading: true, isAuthenticated: false }), false);
        assert.equal(requiresCheckoutAuth({ authLoading: false, isAuthenticated: true }), false);
        assert.equal(requiresCheckoutAuth({ authLoading: true, isAuthenticated: true }), false);
    });

    it('builds Clerk sign-in and sign-up URLs returning directly to active checkout mode', () => {
        assert.equal(buildCheckoutAuthUrl('sign-in', null), '/auth/sign-in?callbackUrl=%2Fcheckout');
        assert.equal(buildCheckoutAuthUrl('sign-up', null), '/auth/sign-up?callbackUrl=%2Fcheckout');
        assert.equal(
            buildCheckoutAuthUrl('sign-in', 'buy_now'),
            '/auth/sign-in?callbackUrl=%2Fcheckout%3Fmode%3Dbuy_now'
        );
        assert.equal(
            buildCheckoutAuthUrl('sign-up', 'selected'),
            '/auth/sign-up?callbackUrl=%2Fcheckout%3Fmode%3Dselected'
        );
        assert.equal(buildCheckoutAuthUrl('sign-in', 'invalid_mode'), '/auth/sign-in?callbackUrl=%2Fcheckout');
    });

    it('redirects unauthenticated /checkout requests server-side in proxy middleware while keeping outcome pages accessible', () => {
        const proxySrc = fs.readFileSync(path.join(process.cwd(), 'src/proxy.ts'), 'utf8');

        assert.ok(proxySrc.includes("req.nextUrl.pathname === '/checkout'"));
        assert.ok(proxySrc.includes("new URL('/auth/sign-in', req.url)"));
        assert.ok(proxySrc.includes("signInUrl.searchParams.set('callbackUrl', callbackPath)"));
        assert.ok(proxySrc.includes('NextResponse.redirect(signInUrl)'));
    });

    it('gates CheckoutPage client-side and in handlePay with zero guest order bypass', () => {
        const checkoutSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/checkout/page.tsx'),
            'utf8'
        );

        assert.ok(checkoutSrc.includes('requiresCheckoutAuth'));
        assert.ok(checkoutSrc.includes("buildCheckoutAuthUrl('sign-in', modeParam)"));
        assert.ok(checkoutSrc.includes('if (authLoading || !user || !isHydrated || !sessionHydrated)'));
        assert.ok(checkoutSrc.includes('const handlePay = async () => {\r\n        if (!user) {') || checkoutSrc.includes('const handlePay = async () => {\n        if (!user) {'));
        assert.ok(!checkoutSrc.includes('GuestCheckoutAuthReminder'));
    });

    it('rejects unauthenticated requests with 401 on COD and online payment initiation APIs', () => {
        const codSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/api/payment/cod/route.ts'),
            'utf8'
        );
        const initSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/api/payment/init/route.ts'),
            'utf8'
        );

        for (const src of [codSrc, initSrc]) {
            assert.ok(src.includes('if (!sessionUserId)'));
            assert.ok(src.includes('status: 401'));
            assert.ok(!src.includes("sessionUserId || 'guest'"));
        }
    });
});
