const asyncHandler = require('express-async-handler');
const { db } = require('../config/firebase');

// @desc    Get all active homepage sections
// @route   GET /api/content/sections
// @access  Public
const getSections = asyncHandler(async (req, res) => {
    // Original: const snapshot = await db.collection('content').where('isActive', '==', true).orderBy('order', 'asc').get();
    // Workaround to avoid mandatory index requirement for simple queries:
    const snapshot = await db.collection('content').get();
    const sections = [];
    snapshot.forEach(doc => {
        const data = doc.data();
        if (data.isActive === true) {
            sections.push({ _id: doc.id, ...data });
        }
    });

    // Sort by order asc
    sections.sort((a, b) => (a.order || 0) - (b.order || 0));

    res.json(sections);
});

// @desc    Get all sections (Admin)
// @route   GET /api/content/admin/sections
// @access  Private/Admin
const getAdminSections = asyncHandler(async (req, res) => {
    const snapshot = await db.collection('content').orderBy('order', 'asc').get();
    const sections = [];
    snapshot.forEach(doc => sections.push({ _id: doc.id, ...doc.data() }));
    res.json(sections);
});

// @desc    Get content by slug
// @route   GET /api/content/slug/:slug
// @access  Public
const getContentBySlug = asyncHandler(async (req, res) => {
    const slug = req.params.slug;
    const snapshot = await db.collection('content').where('slug', '==', slug).where('isActive', '==', true).limit(1).get();

    if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        res.json({ _id: doc.id, ...doc.data() });
    } else {
        res.status(404);
        throw new Error('Page not found');
    }
});

// @desc    Create section
// @route   POST /api/content/sections
// @access  Private/Admin
const createSection = asyncHandler(async (req, res) => {
    const { type, title, content, order, isActive, slug } = req.body;

    const newSection = {
        type,
        title,
        content,
        order: order || 0,
        isActive: isActive !== undefined ? isActive : true,
        slug: slug || '',
        createdAt: new Date().toISOString()
    };

    const resRef = await db.collection('content').add(newSection);

    res.status(201).json({ _id: resRef.id, ...newSection });
});

// @desc    Update section
// @route   PUT /api/content/sections/:id
// @access  Private/Admin
const updateSection = asyncHandler(async (req, res) => {
    const docRef = db.collection('content').doc(req.params.id);
    const doc = await docRef.get();

    if (doc.exists) {
        const updates = {
            type: req.body.type || doc.data().type,
            title: req.body.title || doc.data().title,
            content: req.body.content || doc.data().content,
            order: req.body.order !== undefined ? req.body.order : doc.data().order,
            isActive: req.body.isActive !== undefined ? req.body.isActive : doc.data().isActive,
            slug: req.body.slug !== undefined ? req.body.slug : (doc.data().slug || '')
        };

        await docRef.update(updates);
        res.json({ _id: doc.id, ...doc.data(), ...updates });
    } else {
        res.status(404);
        throw new Error('Section not found');
    }
});

// @desc    Delete section
// @route   DELETE /api/content/sections/:id
// @access  Private/Admin
const deleteSection = asyncHandler(async (req, res) => {
    const docRef = db.collection('content').doc(req.params.id);
    const doc = await docRef.get();

    if (doc.exists) {
        await docRef.delete();
        res.json({ message: 'Section removed' });
    } else {
        res.status(404);
        throw new Error('Section not found');
    }
});

module.exports = {
    getSections,
    getAdminSections,
    createSection,
    updateSection,
    deleteSection,
    getContentBySlug
};
