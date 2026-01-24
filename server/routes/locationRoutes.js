const express = require('express');
const router = express.Router();
const {
    checkLocation,
    getLocations,
    getLocationById,
    createLocation,
    updateLocation,
    deleteLocation,
    bulkCreateLocations
} = require('../controllers/locationController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/bulk').post(protect, admin, bulkCreateLocations);
router.route('/').get(protect, admin, getLocations).post(protect, admin, createLocation);
router.route('/check/:pincode').get(checkLocation);
router.route('/:id')
    .get(protect, admin, getLocationById)
    .put(protect, admin, updateLocation)
    .delete(protect, admin, deleteLocation);

module.exports = router;
