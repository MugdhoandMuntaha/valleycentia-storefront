import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
    isProductOutOfStock,
    isVariantOutOfStock,
} from '../src/lib/stockUtils.ts';

describe('Out-of-Stock Detection, Cache Revalidation & UI Buttons', () => {
    it('detects out-of-stock products accurately across inStock flag, base stock, and variant sizes', () => {
        assert.equal(isProductOutOfStock({ inStock: false, stockQuantity: 10 }), true);
        assert.equal(isProductOutOfStock({ inStock: true, stockQuantity: 0 }), true);
        assert.equal(
            isProductOutOfStock({
                inStock: true,
                stockQuantity: 5,
                sizes: [{ stockQuantity: 0, active: true }],
            }),
            true
        );
        assert.equal(
            isProductOutOfStock({
                inStock: true,
                sizes: [
                    { stockQuantity: 0, active: true },
                    { stockQuantity: 3, active: true },
                ],
            }),
            false
        );
        assert.equal(isProductOutOfStock({ inStock: true, stockQuantity: 4 }), false);
    });

    it('detects selected variant out-of-stock state accurately', () => {
        const productWithMixedVariants = {
            inStock: true,
            sizes: [
                { stockQuantity: 0, active: true },
                { stockQuantity: 5, active: true },
            ],
        };

        assert.equal(
            isVariantOutOfStock(productWithMixedVariants, productWithMixedVariants.sizes[0]),
            true
        );
        assert.equal(
            isVariantOutOfStock(productWithMixedVariants, productWithMixedVariants.sizes[1]),
            false
        );
        assert.equal(
            isVariantOutOfStock({ inStock: false, stockQuantity: 0 }, { stockQuantity: 5 }),
            true
        );
    });

    it('revalidates storefront caches on stock decrement/restore and computes effectiveStock in fetchProductBySlug', () => {
        const stockServiceSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/lib/db/stock.service.ts'),
            'utf8'
        );
        const productQueriesSrc = fs.readFileSync(
            path.join(process.cwd(), 'src/lib/db/queries/product.queries.ts'),
            'utf8'
        );

        assert.ok(stockServiceSrc.includes('revalidateProductStockCaches'));
        assert.ok(stockServiceSrc.includes("for (const tag of ['products', 'sections', 'homepage'])"));
        assert.ok(stockServiceSrc.includes('revalidatePathFn(`/product/${slug}`)'));

        assert.ok(productQueriesSrc.includes('const activeSizesForStock ='));
        assert.ok(productQueriesSrc.includes('const effectiveInStock = Boolean(product.inStock) && effectiveStock > 0;'));
    });

    it('renders explicit disabled OUT OF STOCK buttons across cards, quick-add modal, PDP, sticky bar, and cart', () => {
        const cardSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/ProductCard.tsx'), 'utf8');
        const modalSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/product/SizeSelectionModal.tsx'), 'utf8');
        const pdpSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/product/[slug]/page.tsx'), 'utf8');
        const stickySrc = fs.readFileSync(path.join(process.cwd(), 'src/components/product/StickyActionBar.tsx'), 'utf8');
        const cartSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/cart/page.tsx'), 'utf8');

        assert.ok(cardSrc.includes('isProductOutOfStock(item)'));
        assert.ok(cardSrc.includes('isVariantOutOfStock(item, selectedSize)'));
        assert.ok(cardSrc.includes('OUT OF STOCK'));

        assert.ok(modalSrc.includes('isVariantOutOfStock(product, selectedSize)'));
        assert.ok(modalSrc.includes('This size is out of stock'));

        assert.ok(pdpSrc.includes("'OUT OF STOCK' : 'OUT OF STOCK (THIS SIZE)'"));
        assert.ok(stickySrc.includes("'OUT OF STOCK' : 'OUT OF STOCK (THIS SIZE)'"));

        assert.ok(cartSrc.includes('hasOutOfStockSelected'));
        assert.ok(cartSrc.includes('Remove Out of Stock Items to Checkout'));
        assert.ok(cartSrc.includes('OUT OF STOCK'));
    });
});
