import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
    buildClarityBootstrapScript,
    getClarityRouteSection,
    normalizeClarityProjectId,
} from '../src/lib/clarity.ts';

describe('Microsoft Clarity Customer Footprint Integration', () => {
    it('normalizes valid Clarity project IDs and rejects blank or unsafe values', () => {
        assert.equal(normalizeClarityProjectId('o9x8y7z6ab'), 'o9x8y7z6ab');
        assert.equal(normalizeClarityProjectId('  abc_123-XYZ  '), 'abc_123-XYZ');

        assert.equal(normalizeClarityProjectId(undefined), null);
        assert.equal(normalizeClarityProjectId(null), null);
        assert.equal(normalizeClarityProjectId(''), null);
        assert.equal(normalizeClarityProjectId('   '), null);
        assert.equal(normalizeClarityProjectId('ab'), null);
        assert.equal(normalizeClarityProjectId('abc"<script>'), null);
    });

    it('builds an async Clarity loader script only for valid project IDs', () => {
        const script = buildClarityBootstrapScript('o9x8y7z6ab');
        assert.ok(script.includes('https://www.clarity.ms/tag/'));
        assert.ok(script.includes('"o9x8y7z6ab"'));

        assert.equal(buildClarityBootstrapScript(''), '');
        assert.equal(buildClarityBootstrapScript('bad<id>'), '');
    });

    it('maps storefront routes cleanly for Clarity session tagging', () => {
        assert.equal(getClarityRouteSection('/'), 'home');
        assert.equal(getClarityRouteSection('/shop?category=serums'), 'shop');
        assert.equal(getClarityRouteSection('/product/centella-oil'), 'product');
        assert.equal(getClarityRouteSection('/cart'), 'cart');
        assert.equal(getClarityRouteSection('/checkout'), 'checkout');
        assert.equal(getClarityRouteSection('/checkout/cod-confirmed'), 'order_confirmed');
        assert.equal(getClarityRouteSection('/checkout/success'), 'order_confirmed');
        assert.equal(getClarityRouteSection('/track?order=VC-123'), 'track');
        assert.equal(getClarityRouteSection('/account/orders'), 'account');
        assert.equal(getClarityRouteSection('/auth/sign-in'), 'auth');
        assert.equal(getClarityRouteSection('/about'), 'other');
    });

    it('wires MicrosoftClarity into storefront LayoutShell, CartContext, and .env.example without PII', () => {
        const componentSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/components/analytics/MicrosoftClarity.tsx'),
            'utf8'
        );
        const layoutSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/components/LayoutShell.tsx'),
            'utf8'
        );
        const cartSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/lib/CartContext.tsx'),
            'utf8'
        );
        const envExampleSrc = fs.readFileSync(
            path.join(process.cwd(), '.env.example'),
            'utf8'
        );

        assert.ok(componentSrc.includes('NEXT_PUBLIC_CLARITY_PROJECT_ID'));
        assert.ok(componentSrc.includes('strategy="afterInteractive"'));
        assert.ok(componentSrc.includes('if (!projectId) return null;'));
        assert.ok(componentSrc.includes("trackClarityEvent('checkout_started')"));
        assert.ok(componentSrc.includes("trackClarityEvent('order_confirmed')"));
        assert.ok(!componentSrc.includes('user.email'));
        assert.ok(!componentSrc.includes('phone'));

        // Mounted once in storefront shell, outside isAdmin branch
        const clarityMatches = layoutSrc.match(/<MicrosoftClarity\s*\/>/g) || [];
        assert.equal(clarityMatches.length, 1);

        assert.ok(cartSrc.includes("trackClarityEvent('add_to_cart')"));
        assert.ok(envExampleSrc.includes('NEXT_PUBLIC_CLARITY_PROJECT_ID='));
    });
});
