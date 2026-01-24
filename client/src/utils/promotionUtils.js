/**
 * Calculate discounted price for a product based on active promotions.
 * Returns { finalPrice, discountAmount, appliedPromo }
 */
export const calculateProductPrice = (product, activePromotions) => {
    let bestPrice = product.price;
    let discountAmount = 0;
    let appliedPromo = null;

    if (!activePromotions || activePromotions.length === 0) {
        return { finalPrice: product.price, discountAmount: 0, appliedPromo: null };
    }

    // Sort to handle potential multiple matches? Usually pick best discount.
    // Filter applicable promotions
    const applicable = activePromotions.filter(promo => {
        // Must be active and valid date (already filtered by API hopefully, but check safe)
        if (!promo.isActive) return false;

        // Check scope
        if (promo.appliesTo === 'all') return true;
        if (promo.appliesTo === 'product' && promo.targetIds.includes(product._id)) return true;

        // Category check: product.category might be string ID or object
        const catId = typeof product.category === 'string' ? product.category : product.category?._id;
        if (promo.appliesTo === 'category' && promo.targetIds.includes(catId)) return true;

        return false;
    });

    // Find best discount
    applicable.forEach(promo => {
        let currentDiscount = 0;
        if (promo.type === 'percentage') {
            currentDiscount = product.price * (promo.value / 100);
        } else if (promo.type === 'fixed') {
            currentDiscount = promo.value;
        }

        // Ensure price doesn't go below 0
        if (product.price - currentDiscount < bestPrice) {
            bestPrice = Math.max(0, product.price - currentDiscount);
            discountAmount = currentDiscount;
            appliedPromo = promo;
        }
    });

    return {
        finalPrice: bestPrice,
        discountAmount,
        appliedPromo
    };
};
