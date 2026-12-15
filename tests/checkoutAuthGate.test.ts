import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
    requiresCheckoutAuth,
    getCheckoutCallbackUrl,
    buildCheckoutAuthUrl,
} from '../src/lib/checkoutAuthGate.ts';

describe('Blurred Checkout Auth Modal Gate', () => {
    it('requires checkout auth modal only when auth finished loading and shopper is unauthenticated', () => {
        assert.equal(requiresCheckoutAuth({ authLoading: false, isAuthenticated: false }), true);
        assert.equal(requiresCheckoutAuth({ authLoading: true, isAuthenticated: false }), false);
        assert.equal(requiresCheckoutAuth({ authLoading: false, isAuthenticated: true }), false);
        assert.equal(requiresCheckoutAuth({ authLoading: true, isAuthenticated: true }), false);
    });

    it('preserves canonical checkout callback URL across buy_now, selected, and default modes', () => {
        assert.equal(getCheckoutCallbackUrl(null), '/checkout');
        assert.equal(getCheckoutCallbackUrl('buy_now'), '/checkout?mode=buy_now');
        assert.equal(getCheckoutCallbackUrl('selected'), '/checkout?mode=selected');
        assert.equal(getCheckoutCallbackUrl('invalid_mode'), '/checkout');

        assert.equal(buildCheckoutAuthUrl('sign-in', null), '/auth/sign-in?callbackUrl=%2Fcheckout');
        assert.equal(buildCheckoutAuthUrl('sign-up', 'buy_now'), '/auth/sign-up?callbackUrl=%2Fcheckout%3Fmode%3Dbuy_now');
    });

    it('renders CheckoutAuthModal with Clerk SignIn (hash routing), backdrop blur, scroll lock, and close cross button', () => {
        const modalSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/components/checkout/CheckoutAuthModal.tsx'),
            'utf8'
        );

        assert.ok(modalSrc.includes('<SignIn'));
        assert.ok(modalSrc.includes('routing="hash"'));
        assert.ok(modalSrc.includes('useBodyScrollLock(isOpen)'));
        assert.ok(modalSrc.includes("backdropFilter: 'blur(8px)'"));
        assert.ok(modalSrc.includes('aria-label="Close sign in popup"'));
        assert.ok(modalSrc.includes('onCancel'));
        assert.ok(!modalSrc.includes('setAuthView'));
        assert.ok(!modalSrc.includes('Back to Cart'));
    });

    it('blurs background checkout UI behind CheckoutAuthModal and blocks unauthenticated handlePay', () => {
        const checkoutSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/checkout/page.tsx'),
            'utf8'
        );

        assert.ok(checkoutSrc.includes('const isAuthModalOpen = requiresCheckoutAuth('));
        assert.ok(checkoutSrc.includes('co-blur-shell--active'));
        assert.ok(checkoutSrc.includes('filter: blur(6px)'));
        assert.ok(checkoutSrc.includes('pointer-events: none'));
        assert.ok(checkoutSrc.includes('<CheckoutAuthModal'));
        assert.ok(checkoutSrc.includes('const handlePay = async () => {\r\n        if (!user) {') || checkoutSrc.includes('const handlePay = async () => {\n        if (!user) {'));
        assert.ok(!checkoutSrc.includes('if (authLoading || !user || !isHydrated || !sessionHydrated)'));
    });

    it('lets /checkout render in proxy middleware while COD and online payment APIs strictly enforce HTTP 401 for guests', () => {
        const proxySrc = fs.readFileSync(path.join(process.cwd(), 'src/proxy.ts'), 'utf8');
        const codSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/api/payment/cod/route.ts'),
            'utf8'
        );
        const initSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/api/payment/init/route.ts'),
            'utf8'
        );

        assert.ok(!proxySrc.includes("req.nextUrl.pathname === '/checkout'"));
        for (const src of [codSrc, initSrc]) {
            assert.ok(src.includes('if (!sessionUserId)'));
            assert.ok(src.includes('status: 401'));
            assert.ok(!src.includes("sessionUserId || 'guest'"));
        }
    });

    it('renders Terms and Conditions & Privacy Policy agreement links on Sign Up, Sign In, and Checkout popup', () => {
        const noticeSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/components/auth/AuthLegalNotice.tsx'),
            'utf8'
        );
        const signUpSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/auth/sign-up/[[...sign-up]]/page.tsx'),
            'utf8'
        );
        const signInSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/auth/sign-in/[[...sign-in]]/page.tsx'),
            'utf8'
        );
        const modalSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/components/checkout/CheckoutAuthModal.tsx'),
            'utf8'
        );

        assert.ok(noticeSrc.includes('By continuing you are agreeing to our'));
        assert.ok(noticeSrc.includes('href="/terms"'));
        assert.ok(noticeSrc.includes('Terms and Conditions'));
        assert.ok(noticeSrc.includes('href="/privacy"'));
        assert.ok(noticeSrc.includes('Privacy Policy'));

        assert.ok(signUpSrc.includes('<AuthLegalNotice'));
        assert.ok(signInSrc.includes('<AuthLegalNotice'));
        assert.ok(modalSrc.includes('<AuthLegalNotice'));
    });
});
