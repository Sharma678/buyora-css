const asyncHandler = require('express-async-handler');
const { db } = require('../config/firebase');

// Collection reference
const locationsRef = db.collection('locations');

// @desc    Check if pincode is deliverable
// @route   GET /api/locations/check/:pincode
// @access  Public
const checkLocation = asyncHandler(async (req, res) => {
    const pincode = req.params.pincode;

    // Query exact pincode
    const snapshot = await locationsRef.where('pincode', '==', pincode).limit(1).get();

    if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        const location = doc.data();

        if (location.isDeliverable) {
            res.json({
                deliverable: true,
                city: location.city,
                state: location.state,
                codAvailable: location.codAvailable,
                deliveryCharge: location.deliveryCharge,
                estimatedDays: location.estimatedDays,
                couriers: location.couriers
            });
        } else {
            res.json({
                deliverable: false,
                message: 'Delivery currently unavailable for this location.'
            });
        }
    } else {
        // Default logic: Pincode not found = Not Deliverable
        res.status(404).json({
            deliverable: false,
            message: 'Pincode not serviceable.'
        });
    }
});

// @desc    Get all locations (Admin)
// @route   GET /api/locations
// @access  Private/Admin
// @desc    Get all locations (Admin)
// @route   GET /api/locations
// @access  Private/Admin
const getLocations = asyncHandler(async (req, res) => {
    const keyword = req.query.keyword || '';
    const page = Number(req.query.pageNumber) || 1;
    const pageSize = 20;

    let query = locationsRef;

    if (keyword) {
        // Search Mode: 
        // For partial matches (contains) on multiple fields (pincode, city, state), 
        // Firestore doesn't support this natively efficiently.
        // We will fetch all locations and filter in memory.
        // Note: For very large datasets (e.g. 50k+), this should be replaced with Algolia/ElasticSearch.

        const snapshot = await query.orderBy('createdAt', 'desc').get();
        let allLocations = [];
        snapshot.forEach(doc => {
            allLocations.push({ _id: doc.id, ...doc.data() });
        });

        const lowerKeyword = keyword.toLowerCase();
        const filteredLocations = allLocations.filter(loc =>
            (loc.pincode && loc.pincode.includes(lowerKeyword)) ||
            (loc.city && loc.city.toLowerCase().includes(lowerKeyword)) ||
            (loc.state && loc.state.toLowerCase().includes(lowerKeyword))
        );

        // Manual Pagination of results
        const count = filteredLocations.length;
        const paginatedLocations = filteredLocations.slice((page - 1) * pageSize, page * pageSize);

        res.json({ locations: paginatedLocations, page, pages: Math.ceil(count / pageSize), count });
    } else {
        // Default Mode: Efficient Database Pagination
        // Use aggregation count for total pages without fetching all docs

        let count = 0;
        try {
            const countSnapshot = await locationsRef.count().get();
            count = countSnapshot.data().count;
        } catch (error) {
            // Fallback for older admin SDKs or emulators not supporting count()
            // Just fetch all to count (expensive but safe fallback) or just set a high number
            const allSnap = await locationsRef.get();
            count = allSnap.size;
        }

        const snapshot = await query
            .orderBy('createdAt', 'desc')
            .limit(pageSize)
            .offset((page - 1) * pageSize)
            .get();

        const locations = [];
        snapshot.forEach(doc => {
            locations.push({ _id: doc.id, ...doc.data() });
        });

        res.json({ locations, page, pages: Math.ceil(count / pageSize), count });
    }
});

// @desc    Get location by ID
// @route   GET /api/locations/:id
// @access  Private/Admin
const getLocationById = asyncHandler(async (req, res) => {
    const doc = await locationsRef.doc(req.params.id).get();

    if (doc.exists) {
        res.json({ _id: doc.id, ...doc.data() });
    } else {
        res.status(404);
        throw new Error('Location not found');
    }
});

// @desc    Create a new location
// @route   POST /api/locations
// @access  Private/Admin
const createLocation = asyncHandler(async (req, res) => {
    const { pincode, city, state, country, isDeliverable, codAvailable, deliveryCharge, estimatedDays, couriers } = req.body;

    // Check duplicates
    const snapshot = await locationsRef.where('pincode', '==', pincode).get();
    if (!snapshot.empty) {
        res.status(400);
        throw new Error('Location/Pincode already exists');
    }

    const newLocation = {
        pincode,
        city,
        state,
        country: country || 'India',
        isDeliverable: isDeliverable !== undefined ? isDeliverable : true,
        codAvailable: codAvailable !== undefined ? codAvailable : true,
        deliveryCharge: Number(deliveryCharge) || 0,
        estimatedDays: Number(estimatedDays) || 5,
        couriers: couriers || [],
        createdAt: new Date().toISOString()
    };

    const docRef = await locationsRef.add(newLocation);
    res.status(201).json({ _id: docRef.id, ...newLocation });
});

// @desc    Update a location
// @route   PUT /api/locations/:id
// @access  Private/Admin
const updateLocation = asyncHandler(async (req, res) => {
    const docRef = locationsRef.doc(req.params.id);
    const doc = await docRef.get();

    if (doc.exists) {
        const now = new Date().toISOString();
        const updates = {
            ...req.body,
            updatedAt: now
        };
        // Clean undefined
        Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);

        await docRef.update(updates);
        const updatedDoc = await docRef.get();
        res.json({ _id: updatedDoc.id, ...updatedDoc.data() });
    } else {
        res.status(404);
        throw new Error('Location not found');
    }
});

// @desc    Delete a location
// @route   DELETE /api/locations/:id
// @access  Private/Admin
const deleteLocation = asyncHandler(async (req, res) => {
    const docRef = locationsRef.doc(req.params.id);
    const doc = await docRef.get();

    if (doc.exists) {
        await docRef.delete();
        res.json({ message: 'Location removed' });
    } else {
        res.status(404);
        throw new Error('Location not found');
    }
});

// @desc    Bulk create locations
// @route   POST /api/locations/bulk
// @access  Private/Admin
const bulkCreateLocations = asyncHandler(async (req, res) => {
    const locations = req.body; // Expecting array of objects

    if (!Array.isArray(locations) || locations.length === 0) {
        res.status(400);
        throw new Error('No locations data found');
    }

    let count = 0;

    // Firestore batch limit is 500.
    const chunks = [];
    for (let i = 0; i < locations.length; i += 400) {
        chunks.push(locations.slice(i, i + 400));
    }

    for (const chunk of chunks) {
        const batch = db.batch();

        for (const loc of chunk) {
            // Basic validation
            if (!loc.pincode || !loc.city || !loc.state) {
                continue; // Skip invalid
            }

            // Use pincode as ID for easy dedupe and update
            const docRef = locationsRef.doc(String(loc.pincode));

            const newLocation = {
                pincode: String(loc.pincode),
                city: loc.city,
                state: loc.state,
                country: loc.country || 'India',
                isDeliverable: loc.isDeliverable === false ? false : true, // Default to true if not specified
                codAvailable: loc.codAvailable === false ? false : true,
                deliveryCharge: Number(loc.deliveryCharge) || 0,
                estimatedDays: Number(loc.estimatedDays) || 5,
                couriers: Array.isArray(loc.couriers) ? loc.couriers : (loc.couriers ? String(loc.couriers).split(',') : []),
                createdAt: new Date().toISOString(), // This might overwrite original createdAt on update, but merge:true prevents overwriting entire doc? 
                // Actually set with merge handles fields.
                updatedAt: new Date().toISOString()
            };

            batch.set(docRef, newLocation, { merge: true });
        }

        await batch.commit();
        count += chunk.length;
    }

    res.status(201).json({ message: `Processed ${count} locations successfully` });
});

module.exports = {
    checkLocation,
    getLocations,
    getLocationById,
    createLocation,
    updateLocation,
    deleteLocation,
    bulkCreateLocations
};
