import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
    shouldShowGuestAuthReminder,
    buildCheckoutAuthUrl,
} from '../src/components/checkout/GuestCheckoutAuthReminder.tsx';

describe('Guest Checkout Auth Reminder Banner', () => {
    it('shows reminder only when user is unauthenticated guest, auth is loaded, and not dismissed', () => {
        assert.equal(
            shouldShowGuestAuthReminder({ authLoading: false, isAuthenticated: false, dismissed: false }),
            true
        );
        assert.equal(
            shouldShowGuestAuthReminder({ authLoading: true, isAuthenticated: false, dismissed: false }),
            false
        );
        assert.equal(
            shouldShowGuestAuthReminder({ authLoading: false, isAuthenticated: true, dismissed: false }),
            false
        );
        assert.equal(
            shouldShowGuestAuthReminder({ authLoading: false, isAuthenticated: false, dismissed: true }),
            false
        );
    });

    it('builds sign-in and sign-up URLs returning cleanly to checkout mode', () => {
        assert.equal(
            buildCheckoutAuthUrl('sign-in', null),
            '/auth/sign-in?callbackUrl=%2Fcheckout'
        );
        assert.equal(
            buildCheckoutAuthUrl('sign-up', null),
            '/auth/sign-up?callbackUrl=%2Fcheckout'
        );
        assert.equal(
            buildCheckoutAuthUrl('sign-in', 'buy_now'),
            '/auth/sign-in?callbackUrl=%2Fcheckout%3Fmode%3Dbuy_now'
        );
        assert.equal(
            buildCheckoutAuthUrl('sign-up', 'selected'),
            '/auth/sign-up?callbackUrl=%2Fcheckout%3Fmode%3Dselected'
        );
        assert.equal(
            buildCheckoutAuthUrl('sign-in', 'invalid_mode'),
            '/auth/sign-in?callbackUrl=%2Fcheckout'
        );
    });

    it('mounts non-blocking reminder banner on checkout page without blocking guest orders', () => {
        const checkoutSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/app/checkout/page.tsx'),
            'utf8'
        );
        const componentSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/components/checkout/GuestCheckoutAuthReminder.tsx'),
            'utf8'
        );

        assert.ok(checkoutSrc.includes('GuestCheckoutAuthReminder'));
        assert.ok(checkoutSrc.includes('shouldShowGuestAuthReminder('));
        assert.ok(checkoutSrc.includes('handleAuthReminderNavigate'));

        const reminderPos = checkoutSrc.indexOf('className="co-guest-reminder-wrap"');
        const layoutPos = checkoutSrc.indexOf('className="co-layout"');
        assert.ok(reminderPos > -1 && layoutPos > -1 && reminderPos < layoutPos, 'Reminder sits cleanly above .co-layout');

        // Guest checkout remains non-blocking
        assert.match(componentSrc, /Checking out as a guest/);
        assert.match(componentSrc, /Optional/);
        assert.match(componentSrc, /continue below to place your order as a guest/);
        assert.ok(checkoutSrc.includes('if (!user && !agreedToTerms)'), 'Guest checkout still allowed on terms agreement without auth requirement');
    });
});
