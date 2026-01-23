const express = require('express');
const router = express.Router();
const {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    createProductsBulk,
    deleteProduct,
    getAdminProducts,
    getProductSuggestions
} = require('../controllers/productController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/').get(getProducts).post(protect, admin, createProduct);
router.route('/suggestions').get(getProductSuggestions);
router.route('/all').get(protect, admin, getAdminProducts);
router.route('/bulk').post(protect, admin, createProductsBulk);
router.route('/:id').get(getProductById).put(protect, admin, updateProduct).delete(protect, admin, deleteProduct);

module.exports = router;
