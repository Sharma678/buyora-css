const express = require('express');
const router = express.Router();
const {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    createProductsBulk
} = require('../controllers/productController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/').get(getProducts).post(protect, admin, createProduct);
router.route('/bulk').post(protect, admin, createProductsBulk);
router.route('/:id').get(getProductById).put(protect, admin, updateProduct);

module.exports = router;
