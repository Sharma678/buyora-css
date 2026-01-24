/**
 * Calculate discounted price for a product based on active promotions.
 * Returns { finalPrice, discountAmount, appliedPromo }
 */
const calculateProductPrice = (product, activePromotions) => {
    let bestPrice = product.price;
    let discountAmount = 0;
    let appliedPromo = null;

    if (!activePromotions || activePromotions.length === 0) {
        return { finalPrice: product.price, discountAmount: 0, appliedPromo: null };
    }

    // Filter applicable promotions
    const applicable = activePromotions.filter(promo => {
        // Must be active and valid date
        const now = new Date().toISOString();
        if (!promo.isActive) return false;
        // Simple date check (assuming promo dates are also ISO strings)
        if (promo.startDate > now || promo.endDate < now) return false;

        // Check scope
        if (promo.appliesTo === 'all') return true;
        if (promo.appliesTo === 'product' && promo.targetIds.includes(product._id)) return true;

        // Category check: product.category might be string ID
        // Backend usually has category ID as string in product doc or object.
        // We assume product.category is the ID string here since we fetch product data directly.
        // If product data has populated category, handle that.
        const catId = (product.category && typeof product.category === 'object') ? product.category._id : product.category;

        if (promo.appliesTo === 'category' && promo.targetIds.includes(catId)) return true;

        // Brand check (if applicable, current requirement mentioned brands but utils didn't show it explicitly, adding for safety)
        if (promo.appliesTo === 'brand' && promo.targetIds.includes(product.brand)) return true;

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
        finalPrice: Number(bestPrice.toFixed(2)),
        discountAmount: Number(discountAmount.toFixed(2)),
        appliedPromo
    };
};

module.exports = { calculateProductPrice };
