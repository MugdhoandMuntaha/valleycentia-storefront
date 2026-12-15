import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
    POST_ORDER_POPUP_DELAY_MS,
    shouldShowPostOrderGuestModal,
    buildPostOrderAuthUrl,
} from '../src/components/checkout/PostOrderGuestAuthModal.tsx';

describe('Guest Checkout & Post-Order Reward / Track Popup', () => {
    it('shows popup only when order exists, auth finished loading, shopper is a guest, and popup is not dismissed', () => {
        assert.equal(
            shouldShowPostOrderGuestModal({
                authLoading: false,
                isAuthenticated: false,
                dismissed: false,
                hasOrder: true,
            }),
            true
        );
        assert.equal(
            shouldShowPostOrderGuestModal({
                authLoading: true,
                isAuthenticated: false,
                dismissed: false,
                hasOrder: true,
            }),
            false
        );
        assert.equal(
            shouldShowPostOrderGuestModal({
                authLoading: false,
                isAuthenticated: true,
                dismissed: false,
                hasOrder: true,
            }),
            false
        );
        assert.equal(
            shouldShowPostOrderGuestModal({
                authLoading: false,
                isAuthenticated: false,
                dismissed: true,
                hasOrder: true,
            }),
            false
        );
        assert.equal(
            shouldShowPostOrderGuestModal({
                authLoading: false,
                isAuthenticated: false,
                dismissed: false,
                hasOrder: false,
            }),
            false
        );
    });

    it('builds sign-up and log-in URLs pointing to order tracking or account orders', () => {
        assert.equal(
            buildPostOrderAuthUrl('sign-up', 'VC-1512-123456'),
            '/auth/sign-up?callbackUrl=%2Ftrack%3Forder%3DVC-1512-123456'
        );
        assert.equal(
            buildPostOrderAuthUrl('sign-in', 'VC-1512-123456'),
            '/auth/sign-in?callbackUrl=%2Ftrack%3Forder%3DVC-1512-123456'
        );
        assert.equal(
            buildPostOrderAuthUrl('sign-up', null),
            '/auth/sign-up?callbackUrl=%2Faccount%2Forders'
        );
        assert.equal(
            buildPostOrderAuthUrl('sign-in', ''),
            '/auth/sign-in?callbackUrl=%2Faccount%2Forders'
        );
    });

    it('allows guest checkout in /checkout, /api/payment/cod, and /api/payment/init with no auth block', () => {
        const checkoutSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/checkout/page.tsx'),
            'utf8'
        );
        const codSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/api/payment/cod/route.ts'),
            'utf8'
        );
        const initSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/api/payment/init/route.ts'),
            'utf8'
        );

        assert.ok(!checkoutSrc.includes('CheckoutAuthModal'));
        assert.ok(!checkoutSrc.includes('co-blur-shell--active'));
        assert.ok(checkoutSrc.includes('if (!user && !agreedToTerms)'));

        for (const src of [codSrc, initSrc]) {
            assert.ok(src.includes("userId: sessionUserId || 'guest'"));
            assert.ok(!src.includes('if (!sessionUserId)'));
        }
    });

    it('renders PostOrderGuestAuthModal on both COD confirmation and online payment success pages', () => {
        const modalSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/components/checkout/PostOrderGuestAuthModal.tsx'),
            'utf8'
        );
        const codConfirmedSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/checkout/cod-confirmed/page.tsx'),
            'utf8'
        );
        const successSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/checkout/success/page.tsx'),
            'utf8'
        );

        assert.match(modalSrc, /claim your reward/i);
        assert.match(modalSrc, /track your order/i);
        assert.ok(modalSrc.includes('Sign Up'));
        assert.ok(modalSrc.includes('Log In'));
        assert.ok(modalSrc.includes('aria-label="Close popup"'));
        assert.ok(modalSrc.includes('<AuthLegalNotice'));
        assert.ok(modalSrc.includes('useBodyScrollLock(isVisible)'));

        assert.ok(codConfirmedSrc.includes('<PostOrderGuestAuthModal'));
        assert.ok(codConfirmedSrc.includes('shouldShowPostOrderGuestModal('));
        assert.ok(!codConfirmedSrc.includes('OrderRewardsBox'));

        assert.ok(successSrc.includes('<PostOrderGuestAuthModal'));
        assert.ok(successSrc.includes('shouldShowPostOrderGuestModal('));
    });

    it('delays popup by 3 seconds and uses smooth minimal framer-motion animation', () => {
        const modalSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/components/checkout/PostOrderGuestAuthModal.tsx'),
            'utf8'
        );

        assert.equal(POST_ORDER_POPUP_DELAY_MS, 3000);
        assert.ok(modalSrc.includes('POST_ORDER_POPUP_DELAY_MS'));
        assert.ok(modalSrc.includes('window.setTimeout'));
        assert.ok(modalSrc.includes('window.clearTimeout'));
        assert.ok(modalSrc.includes('AnimatePresence'));
        assert.ok(modalSrc.includes('motion.div'));
        assert.ok(modalSrc.includes('useReducedMotion'));
        assert.ok(modalSrc.includes('initial='));
        assert.ok(modalSrc.includes('animate='));
        assert.ok(modalSrc.includes('exit='));
        assert.ok(modalSrc.includes('transition='));
    });
});
