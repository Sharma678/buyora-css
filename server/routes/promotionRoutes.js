const express = require('express');
const router = express.Router();
const {
    getPromotions,
    getActivePromotions,
    validateCoupon,
    createPromotion,
    updatePromotion,
    deletePromotion
} = require('../controllers/promotionController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
    .get(protect, admin, getPromotions)
    .post(protect, admin, createPromotion);

router.get('/active', getActivePromotions);
router.post('/validate', validateCoupon);

router.route('/:id')
    .put(protect, admin, updatePromotion)
    .delete(protect, admin, deletePromotion);

module.exports = router;
