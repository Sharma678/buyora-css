const asyncHandler = require('express-async-handler');
const { db } = require('../config/firebase');
const logActivity = require('../utils/logger');

// Helper to convert snapshot to array
const snapshotToArray = (snapshot) => {
    const list = [];
    snapshot.forEach((doc) => {
        list.push({ _id: doc.id, ...doc.data() });
    });
    return list;
};

// @desc    Get all promotions (Admin)
// @route   GET /api/promotions
// @access  Private/Admin
const getPromotions = asyncHandler(async (req, res) => {
    const snapshot = await db.collection('promotions').orderBy('createdAt', 'desc').get();
    const promotions = snapshotToArray(snapshot);
    res.json(promotions);
});

// @desc    Get active auto-applied promotions (Public)
// @route   GET /api/promotions/active
// @access  Public
const getActivePromotions = asyncHandler(async (req, res) => {
    const now = new Date().toISOString();
    // Complex queries in Firestore are limited. We'll filter date in code or simple status check.
    // Fetch all active = true
    const snapshot = await db.collection('promotions').where('isActive', '==', true).get();
    let promos = snapshotToArray(snapshot);

    // Filter by date and ensure no code (auto-only)
    promos = promos.filter(p => {
        return !p.code && p.startDate <= now && p.endDate >= now;
    });

    res.json(promos);
});

// @desc    Validate a coupon code
// @route   POST /api/promotions/validate
// @access  Public
const validateCoupon = asyncHandler(async (req, res) => {
    const { code, cartTotal, cartItems } = req.body;
    if (!code) {
        res.status(400);
        throw new Error('Coupon code is required');
    }

    const snapshot = await db.collection('promotions').where('code', '==', code).get();
    if (snapshot.empty) {
        res.status(404);
        throw new Error('Invalid coupon code');
    }

    const promo = { _id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
    const now = new Date().toISOString();

    if (!promo.isActive) {
        res.status(400);
        throw new Error('Coupon is inactive');
    }
    if (promo.startDate > now) {
        res.status(400);
        throw new Error('Coupon is not yet valid');
    }
    if (promo.endDate < now) {
        res.status(400);
        throw new Error('Coupon has expired');
    }
    // Check usage limits
    if (promo.usageLimit && (promo.usedCount || 0) >= promo.usageLimit) {
        res.status(400);
        throw new Error('Coupon usage limit exceeded');
    }

    // Check minimum cart value
    if (promo.minCartValue && cartTotal < promo.minCartValue) {
        res.status(400);
        throw new Error(`Coupon requires a minimum purchase of ${promo.minCartValue}`);
    }

    // Return the promo details active for the frontend to calculate discount
    res.json(promo);
});

// @desc    Create a promotion
// @route   POST /api/promotions
// @access  Private/Admin
const createPromotion = asyncHandler(async (req, res) => {
    const {
        name,
        code,
        type,
        value,
        appliesTo,
        targetIds,
        startDate,
        endDate,
        isActive,
        minCartValue,
        usageLimit
    } = req.body;

    const newPromo = {
        name,
        code: code || null, // null means auto-applied usually
        type: type || 'percentage',
        value: Number(value) || 0,
        minCartValue: Number(minCartValue) || 0,
        usageLimit: Number(usageLimit) || 0,
        usedCount: 0,
        appliesTo: appliesTo || 'all',
        targetIds: targetIds || [],
        startDate: startDate || new Date().toISOString(),
        endDate: endDate || new Date(Date.now() + 86400000 * 30).toISOString(),
        isActive: isActive !== undefined ? isActive : true,
        createdAt: new Date().toISOString(),
        createdBy: req.user.uid
    };

    const docRef = await db.collection('promotions').add(newPromo);
    await logActivity(req.user.uid, 'CREATE_PROMOTION', { promoId: docRef.id, name });
    res.status(201).json({ _id: docRef.id, ...newPromo });
});

// @desc    Update a promotion
// @route   PUT /api/promotions/:id
// @access  Private/Admin
const updatePromotion = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    const promoRef = db.collection('promotions').doc(id);
    const doc = await promoRef.get();

    if (!doc.exists) {
        res.status(404);
        throw new Error('Promotion not found');
    }

    await promoRef.update(updates);
    await logActivity(req.user.uid, 'UPDATE_PROMOTION', { promoId: id, ...updates });

    // Return updated
    const updatedDoc = await promoRef.get();
    res.json({ _id: updatedDoc.id, ...updatedDoc.data() });
});

// @desc    Delete a promotion
// @route   DELETE /api/promotions/:id
// @access  Private/Admin
const deletePromotion = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const promoRef = db.collection('promotions').doc(id);
    const doc = await promoRef.get();

    if (!doc.exists) {
        res.status(404);
        throw new Error('Promotion not found');
    }

    await promoRef.delete();
    await logActivity(req.user.uid, 'DELETE_PROMOTION', { promoId: id, name: doc.data().name });
    res.json({ message: 'Promotion removed' });
});

module.exports = {
    getPromotions,
    getActivePromotions,
    validateCoupon,
    createPromotion,
    updatePromotion,
    deletePromotion
};
