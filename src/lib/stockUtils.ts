export interface StockCheckSize {
    stockQuantity?: number | null;
    active?: boolean;
    isActive?: boolean;
}

export interface StockCheckProduct {
    inStock?: boolean;
    stockQuantity?: number | null;
    sizes?: StockCheckSize[] | null;
}

/**
 * Returns true if the entire product (or every active size variant) is out of stock.
 */
export function isProductOutOfStock(product: StockCheckProduct | null | undefined): boolean {
    if (!product) return true;
    if (product.inStock === false) return true;

    if (Array.isArray(product.sizes) && product.sizes.length > 0) {
        const activeSizes = product.sizes.filter(
            (s) => s && s.active !== false && s.isActive !== false
        );
        if (activeSizes.length > 0) {
            return activeSizes.every(
                (s) => typeof s.stockQuantity === 'number' && s.stockQuantity <= 0
            );
        }
    }

    if (typeof product.stockQuantity === 'number') {
        return product.stockQuantity <= 0;
    }

    return false;
}

/**
 * Returns true if either the product or the currently selected size variant is out of stock.
 */
export function isVariantOutOfStock(
    product: StockCheckProduct | null | undefined,
    selectedSize?: StockCheckSize | null
): boolean {
    if (!product || product.inStock === false) return true;

    if (selectedSize) {
        if (typeof selectedSize.stockQuantity === 'number') {
            return selectedSize.stockQuantity <= 0;
        }
        return isProductOutOfStock(product);
    }

    return isProductOutOfStock(product);
}
