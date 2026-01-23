const express = require('express');
const router = express.Router();
const { authUser, registerUser, getAddresses, addAddress, deleteAddress, updateAddress, updateUserProfile, getUsers } = require('../controllers/userController');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/login', authUser);
router.route('/').post(registerUser).get(protect, admin, getUsers);

// Address Management
router.route('/profile/addresses').get(protect, getAddresses).post(protect, addAddress);
router.route('/profile/addresses/:id').delete(protect, deleteAddress).put(protect, updateAddress);
router.route('/profile').put(protect, updateUserProfile);

module.exports = router;
