const asyncHandler = require('express-async-handler');
const { db } = require('../config/firebase');

// @desc    Get all banners (Admin)
// @route   GET /api/banners/admin
// @access  Private/Admin
const getAdminBanners = asyncHandler(async (req, res) => {
    const snapshot = await db.collection('banners').orderBy('priority', 'desc').get();
    const banners = [];
    snapshot.forEach(doc => banners.push({ _id: doc.id, ...doc.data() }));
    res.json(banners);
});

// @desc    Get active banners by type (Public)
// @route   GET /api/banners
// @access  Public
const getBanners = asyncHandler(async (req, res) => {
    const type = req.query.type;
    let query = db.collection('banners').where('isActive', '==', true);

    if (type) {
        query = query.where('type', '==', type);
    }

    // Note: Complex queries with orderBy might require index in Firestore. 
    // We will do in-memory filter for dates and sort for safety on dev environment.
    const snapshot = await query.get();
    let banners = [];
    const now = new Date(); // Current time

    snapshot.forEach(doc => {
        const data = doc.data();
        // Date Check
        const start = data.startDate ? new Date(data.startDate) : null;
        const end = data.endDate ? new Date(data.endDate) : null;

        if (start && start > now) return; // Future
        if (end && end < now) return; // Expired

        banners.push({ _id: doc.id, ...data });
    });

    // Sort by priority desc
    banners.sort((a, b) => (b.priority || 0) - (a.priority || 0));

    res.json(banners);
});

// @desc    Create a banner
// @route   POST /api/banners
// @access  Private/Admin
const createBanner = asyncHandler(async (req, res) => {
    const {
        title, type, imageDesktop, imageMobile, redirectUrl, buttonText,
        startDate, endDate, isActive, priority
    } = req.body;

    const newBanner = {
        title,
        type: type || 'hero',
        imageDesktop: imageDesktop || '',
        imageMobile: imageMobile || '',
        redirectUrl: redirectUrl || '',
        buttonText: buttonText || '',
        startDate: startDate || null,
        endDate: endDate || null,
        isActive: isActive !== undefined ? isActive : true,
        priority: Number(priority) || 0,
        createdAt: new Date().toISOString()
    };

    const resRef = await db.collection('banners').add(newBanner);
    res.status(201).json({ _id: resRef.id, ...newBanner });
});

// @desc    Update a banner
// @route   PUT /api/banners/:id
// @access  Private/Admin
const updateBanner = asyncHandler(async (req, res) => {
    const {
        title, type, imageDesktop, imageMobile, redirectUrl, buttonText,
        startDate, endDate, isActive, priority
    } = req.body;

    const docRef = db.collection('banners').doc(req.params.id);
    const doc = await docRef.get();

    if (doc.exists) {
        const updates = {
            title, type, imageDesktop, imageMobile, redirectUrl, buttonText,
            startDate, endDate, isActive,
            priority: priority !== undefined ? Number(priority) : doc.data().priority,
            updatedAt: new Date().toISOString()
        };
        // Remove undefined keys
        Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);

        await docRef.update(updates);
        res.json({ _id: doc.id, ...doc.data(), ...updates });
    } else {
        res.status(404);
        throw new Error('Banner not found');
    }
});

// @desc    Delete a banner
// @route   DELETE /api/banners/:id
// @access  Private/Admin
const deleteBanner = asyncHandler(async (req, res) => {
    const docRef = db.collection('banners').doc(req.params.id);
    const doc = await docRef.get();
    if (doc.exists) {
        await docRef.delete();
        res.json({ message: 'Banner deleted' });
    } else {
        res.status(404);
        throw new Error('Banner not found');
    }
});

// @desc    Get single banner
// @route   GET /api/banners/:id
// @access  Private/Admin
const getBannerById = asyncHandler(async (req, res) => {
    const doc = await db.collection('banners').doc(req.params.id).get();
    if (doc.exists) {
        res.json({ _id: doc.id, ...doc.data() });
    } else {
        res.status(404);
        throw new Error('Banner not found');
    }
});

module.exports = {
    getBanners,
    getAdminBanners,
    createBanner,
    updateBanner,
    deleteBanner,
    getBannerById
};
